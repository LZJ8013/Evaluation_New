import { NextRequest, NextResponse } from 'next/server';
import { getMerchantYearlyScores } from '@/lib/evaluation-scores';
import { getScoringStandard } from '@/lib/scoring/repository';
import { calculateMerchantScore } from '@/lib/scoring/calculate';
import { calculateAndSaveEntryScore } from '@/lib/scoring/save-entry-score';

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
      const standard = await getScoringStandard(
        year,
        body.semester,
        body.variant ?? (body.isTest ? 'test' : 'formal')
      );
      const result = calculateMerchantScore(body.entry, standard, body.specialScore || null);
      return NextResponse.json({ success: true, data: result });
    }

    // ===== 正式算分并保存 =====
    // 算分与落库逻辑与批次批量算分共用 save-entry-score，保证两处口径一致
    const saved = await calculateAndSaveEntryScore({
      entryId: body.entryId ? String(body.entryId) : undefined,
      merchantNumber: body.merchantNumber,
      batchId: body.batchId ? String(body.batchId) : undefined,
      year: body.year,
      semester: body.semester,
    });

    return NextResponse.json({
      success: true,
      data: {
        result: saved.result,
        scoreId: saved.scoreId,
        entryId: saved.entryId,
        year: saved.year,
        semester: saved.semester,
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
