import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getEvaluationEntryById, getEvaluationEntriesCollection } from '@/lib/evaluation-entries';
import { resolveEvaluationYear } from '@/lib/evaluation-year';
import { getScoringStandard } from '@/lib/scoring/repository';
import { calculateMerchantScore } from '@/lib/scoring/calculate';
import { getMerchantYearlyScores, saveMerchantYearlyScore } from '@/lib/evaluation-scores';
import { getMerchantsCollection } from '@/lib/merchants';
import { assertBatchEditable, resolveBatchForEdit } from '@/lib/evaluation-archiving';
import { normalizeSemester } from '@/lib/scoring/repository';

/**
 * GET /api/evaluations/scores
 * 查询商户年度分值：?year=2025&merchantNumber=xxx&batchId=xxx
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const yearParam = searchParams.get('year');
    const scores = await getMerchantYearlyScores({
      year: yearParam ? parseInt(yearParam, 10) : undefined,
      semester: searchParams.get('semester') || undefined,
      merchantNumber: searchParams.get('merchantNumber') || undefined,
      batchId: searchParams.get('batchId') || undefined,
    });
    return NextResponse.json({ success: true, data: scores });
  } catch (error) {
    console.error('获取商户年度分值失败:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '获取商户年度分值失败' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/evaluations/scores
 * 1) 预览计算：{ preview: true, year, entry, specialScore } -> 只计算不落库
 * 2) 正式算分并保存：{ entryId | merchantNumber+batchId, year? }
 *    - 使用该年度的评分标准
 *    - 写入 evaluation_scores（merchantNumber + year 唯一）
 *    - 同步更新 evaluation_entries 的总分/等级/状态
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // ===== 预览模式（用于验证/调试公式，不写数据库）=====
    if (body.preview) {
      const year = Number(body.year);
      if (!Number.isFinite(year)) {
        return NextResponse.json({ success: false, error: '缺少考核年度 year' }, { status: 400 });
      }
      if (!body.entry || typeof body.entry !== 'object') {
        return NextResponse.json({ success: false, error: '缺少评价录入数据 entry' }, { status: 400 });
      }
      const standard = await getScoringStandard(year, body.semester);
      const result = calculateMerchantScore(body.entry, standard, body.specialScore || null);
      return NextResponse.json({ success: true, data: result });
    }

    // ===== 正式算分并保存 =====
    const { db } = await connectToDatabase();

    // 1. 定位评价录入
    let entry: any = null;
    if (body.entryId) {
      entry = await getEvaluationEntryById(String(body.entryId));
    } else if (body.merchantNumber) {
      const entries = await getEvaluationEntriesCollection();
      const filter: Record<string, any> = { merchantNumber: body.merchantNumber };
      if (body.batchId) {
        filter.$or = [{ batchId: body.batchId }, { batchId: String(body.batchId) }];
      }
      entry = await entries.find(filter).sort({ createdAt: -1 }).limit(1).next();
    }

    if (!entry) {
      return NextResponse.json({ success: false, error: '未找到对应的评价录入记录' }, { status: 404 });
    }

    // 批次结束归档后禁止重新算分修改
    await assertBatchEditable(entry.batchId, body.batchId);

    // 2. 确定考核年度（请求指定 > 录入记录 > 批次解析）
    const year =
      (body.year ? Number(body.year) : null) ||
      entry.year ||
      (await resolveEvaluationYear(entry.batchId)) ||
      (await resolveEvaluationYear(body.batchId));
    if (!year || !Number.isFinite(year)) {
      return NextResponse.json({ success: false, error: '无法确定考核年度' }, { status: 400 });
    }

    // 3. 解析批次学期，读取该年度+学期的评分标准
    const batchDoc =
      (await resolveBatchForEdit(entry.batchId)) ||
      (await resolveBatchForEdit(body.batchId)) ||
      (body.batchId ? await resolveBatchForEdit(String(body.batchId)) : null);
    const semester = normalizeSemester(body.semester ?? batchDoc?.semester ?? 'spring');
    const standard = await getScoringStandard(year, semester);

    // 4. 读取该年度+学期的专项加减分记录（取最新一条，兼容批次 ObjectId 与批次编号两种关联）
    const special = await db
      .collection('evaluation_specialScore')
      .find({
        merchantNumber: entry.merchantNumber,
        year,
        semester,
        $or: [
          ...(entry.batchId ? [{ batchId: entry.batchId }] : []),
          ...(body.batchId ? [{ batchId: body.batchId }] : []),
          ...(batchDoc?.batchId ? [{ batchId: batchDoc.batchId }] : []),
        ],
      })
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(1)
      .next();

    // 5. 计算结果
    const result = calculateMerchantScore(entry, standard, special as any);

    // 6. 保存商户年度分值（merchantNumber + year 唯一）
    const merchantsCollection = await getMerchantsCollection();
    const merchant = await merchantsCollection.findOne({ merchantNumber: entry.merchantNumber });
    const entryIdStr = entry.entryId || String(entry._id);
    const scoreDoc = await saveMerchantYearlyScore({
      merchantNumber: entry.merchantNumber,
      merchantName: merchant?.name || entry.merchantShortName,
      year,
      semester,
      batchId: entry.batchId,
      entryId: entryIdStr,
      result,
    });

    // 7. 同步更新评价录入（商户快照在批次结束归档时统一冻结）
    const entries = await getEvaluationEntriesCollection();
    await entries.updateOne(
      { _id: entry._id },
      {
        $set: {
          year,
          totalScore: result.totalScore,
          grade: result.finalGrade,
          status: 'completed',
          scoreCalculationDetails: {
            year,
            semester,
            standardVersion: result.standardVersion,
            standardName: result.standardName,
            baseScore: result.baseScore,
            dimensions: result.dimensions,
            special: result.special,
            totalScore: result.totalScore,
            baseGrade: result.baseGrade,
            finalGrade: result.finalGrade,
            gradeLabel: result.gradeLabel,
          },
          completedAt: result.calculatedAt,
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json({
      success: true,
      data: {
        result,
        scoreId: scoreDoc?._id,
        entryId: entryIdStr,
        year,
        semester,
        saved: true,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '评价算分保存失败';
    console.error('评价算分保存失败:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: /归档/.test(message) ? 400 : 500 }
    );
  }
}
