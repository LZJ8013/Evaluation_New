import { ObjectId } from 'mongodb';
import { connectToDatabase } from '@/lib/mongodb';
import { getEvaluationEntryById, getEvaluationEntriesCollection } from '@/lib/evaluation-entries';
import { resolveEvaluationYear } from '@/lib/evaluation-year';
import { getScoringStandard } from '@/lib/scoring/repository';
import { calculateMerchantScore } from '@/lib/scoring/calculate';
import { saveMerchantYearlyScore } from '@/lib/evaluation-scores';
import { getMerchantsCollection } from '@/lib/merchants';
import { resolveBatchForEdit, assertBatchEditable } from '@/lib/evaluation-archiving';
import { normalizeSemester } from '@/lib/scoring/repository';
import type { ScoreCalculationResult } from '@/lib/scoring/types';

export interface CalculateAndSaveOptions {
  entryId?: string;
  merchantNumber?: string;
  batchId?: string;
  year?: number;
  semester?: string;
  /** 已加载的录入记录（批量算分时直接传入，避免重复查询） */
  entry?: any;
  /**
   * 测试批次的分数与正式批次同年度同学期共享一条记录，
   * 传 true 时按 batchId 单独存放，避免覆盖正式批次的分值
   */
  isolateByBatch?: boolean;
}

export interface CalculateAndSaveResult {
  result: ScoreCalculationResult;
  entryId: string;
  year: number;
  semester: string;
  scoreId?: any;
}

/**
 * 计算单个商户的评价分数并落库（evaluation_scores + evaluation_entries）
 * 单个算分接口与批次批量算分共用同一套逻辑，避免两处口径不一致
 */
export async function calculateAndSaveEntryScore(
  options: CalculateAndSaveOptions
): Promise<CalculateAndSaveResult> {
  const { db } = await connectToDatabase();

  // 1. 定位评价录入
  let entry: any = options.entry || null;
  if (!entry && options.entryId) {
    entry = await getEvaluationEntryById(String(options.entryId));
  }
  if (!entry && options.merchantNumber) {
    const entries = await getEvaluationEntriesCollection();
    const filter: Record<string, any> = { merchantNumber: options.merchantNumber };
    if (options.batchId) {
      filter.$or = [{ batchId: options.batchId }, { batchId: String(options.batchId) }];
    }
    entry = await entries.find(filter).sort({ createdAt: -1 }).limit(1).next();
  }
  if (!entry) {
    throw new Error('未找到对应的评价录入记录');
  }

  // 批次结束归档后禁止重新算分修改
  await assertBatchEditable(entry.batchId, options.batchId);

  // 2. 确定考核年度（请求指定 > 录入记录 > 批次解析）
  const year =
    (options.year ? Number(options.year) : null) ||
    entry.year ||
    (await resolveEvaluationYear(entry.batchId)) ||
    (await resolveEvaluationYear(options.batchId));
  if (!year || !Number.isFinite(year)) {
    throw new Error('无法确定考核年度');
  }

  // 3. 读取该年度+学期的评分标准
  const batchDoc =
    (entry.batchId ? await resolveBatchForEdit(entry.batchId) : null) ||
    (options.batchId ? await resolveBatchForEdit(options.batchId) : null);
  const semester = normalizeSemester(options.semester ?? batchDoc?.semester ?? entry.semester ?? 'spring');
  // 测试批次使用测试专用规则，正式批次使用正式规则，两套规则互不影响
  const standard = await getScoringStandard(year, semester, batchDoc?.isTest ? 'test' : 'formal');

  // 4. 读取该年度+学期的专项加减分记录（取最新一条，兼容批次 ObjectId 与批次编号两种关联）
  const special = await db
    .collection('evaluation_specialScore')
    .find({
      merchantNumber: entry.merchantNumber,
      year,
      semester,
      $or: [
        ...(entry.batchId ? [{ batchId: entry.batchId }] : []),
        ...(options.batchId ? [{ batchId: options.batchId }] : []),
        ...(batchDoc?.batchId ? [{ batchId: batchDoc.batchId }] : []),
      ],
    })
    .sort({ updatedAt: -1, createdAt: -1 })
    .limit(1)
    .next();

  // 5. 计算结果
  const result = calculateMerchantScore(entry, standard, special as any);

  // 6. 保存商户年度分值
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
    isolateByBatch: options.isolateByBatch,
  });

  // 7. 同步更新评价录入
  const entries = await getEvaluationEntriesCollection();
  await entries.updateOne(
    { _id: entry._id instanceof ObjectId ? entry._id : new ObjectId(entry._id) },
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

  return {
    result,
    entryId: entryIdStr,
    year,
    semester,
    scoreId: scoreDoc?._id,
  };
}
