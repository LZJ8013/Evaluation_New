import { Collection, MongoClient, Db, ObjectId } from 'mongodb';
import { connectToDatabase } from './mongodb';
import {
  EvaluationBatch,
  EvaluationBatchStats,
  EvaluationBatchWithStats,
  MainEvaluation,
  UpgradeDowngradeRecord,
  CreateMainEvaluationInput,
  UpdateMainEvaluationInput,
  CreateUpgradeDowngradeInput,
  UpdateUpgradeDowngradeInput,
  CreateEvaluationBatchInput,
  UpdateEvaluationBatchInput
} from '@/models/evaluation';
import { lockScoringStandard } from './scoring/repository';
import { assertBatchEditable } from './evaluation-archiving';

// 获取评价批次集合
export async function getEvaluationBatchesCollection(): Promise<Collection<EvaluationBatch>> {
  const { db } = await connectToDatabase();
  return db.collection<EvaluationBatch>('evaluation_batches');
}

// 获取主评价数据集合
export async function getMainEvaluationsCollection(): Promise<Collection<MainEvaluation>> {
  const { db } = await connectToDatabase();
  return db.collection<MainEvaluation>('main_evaluations');
}

// 获取升降级记录集合
export async function getUpgradeDowngradeCollection(): Promise<Collection<UpgradeDowngradeRecord>> {
  const { db } = await connectToDatabase();
  return db.collection<UpgradeDowngradeRecord>('upgrade_downgrade_records');
}

// ===== 评价批次管理 =====

/** 规范化批次学期（兼容历史 fall / 中文写法） */
export function normalizeBatchSemester(value?: unknown): 'spring' | 'autumn' {
  const raw = String(value ?? '').trim().toLowerCase();
  if (raw === 'autumn' || raw === 'fall' || raw === '秋' || raw === '秋季') return 'autumn';
  return 'spring';
}

/** 学期中文标签 */
export function batchSemesterLabel(value?: unknown): string {
  return normalizeBatchSemester(value) === 'autumn' ? '秋季' : '春季';
}

// 创建评价批次
export async function createEvaluationBatch(input: CreateEvaluationBatchInput): Promise<EvaluationBatch> {
  const collection = await getEvaluationBatchesCollection();
  const semester = normalizeBatchSemester(input.semester);
  const normalizedInput: CreateEvaluationBatchInput = { ...input, semester };

  // 同一考核年度 + 学期只允许存在一个正式评价批次（测试批次不受此限制）
  if (!normalizedInput.isTest) {
    const periodExisting = await getEvaluationBatchByPeriod(normalizedInput.year, semester);
    if (periodExisting) {
      throw new Error(
        `${normalizedInput.year} 年${batchSemesterLabel(semester)}学期评价批次已存在（${periodExisting.name}，批次编号 ${periodExisting.batchId}）`
      );
    }
  }

  // 检查批次ID是否已存在
  const existing = await collection.findOne({ batchId: normalizedInput.batchId });
  if (existing) {
    throw new Error(`评价批次 ${normalizedInput.batchId} 已存在`);
  }
  
  const status = normalizedInput.status || 'draft';
  // 同一时间只允许存在一个“进行中”的正式批次，历史批次全部结束封存
  if (status === 'active' && !normalizedInput.isTest) {
    const activeExisting = await collection.findOne({
      status: 'active',
      isTest: { $ne: true },
    } as any);
    if (activeExisting) {
      throw new Error(
        `当前已有进行中的批次「${activeExisting.name}」，请先结束该批次后再开始本批次`
      );
    }
  }
  // 开始评价（active）时锁定该年度+学期评分规则；未配置规则则不允许开始
  // 测试批次锁定自己的测试规则（未配置时自动继承正式规则），不影响正式规则
  if (status === 'active') {
    await lockScoringStandard(normalizedInput.year, semester, {
      batchId: normalizedInput.batchId,
      batchName: normalizedInput.name,
      variant: normalizedInput.isTest ? 'test' : 'formal',
    });
  }

  const now = new Date();
  const batch: EvaluationBatch = {
    ...normalizedInput,
    isTest: !!normalizedInput.isTest,
    status,
    createdAt: now,
    updatedAt: now
  };
  
  const result = await collection.insertOne(batch);
  return { ...batch, _id: result.insertedId };
}

// 获取所有评价批次（按最新年度优先，同年度秋季在前）
export async function getEvaluationBatches(): Promise<EvaluationBatch[]> {
  const collection = await getEvaluationBatchesCollection();
  // 字符串排序中 autumn < spring，因此 semester 升序即可让秋季排在春季之前
  return await collection.find({}).sort({ year: -1, semester: 1 }).toArray();
}

// 获取带统计摘要的所有评价批次
export async function getEvaluationBatchesWithStats(): Promise<EvaluationBatchWithStats[]> {
  const batches = await getEvaluationBatches();
  return Promise.all(
    batches.map(async (batch) => {
      try {
        return {
          ...batch,
          stats: await getEvaluationBatchStats(batch),
        };
      } catch (error) {
        // 单个批次统计失败不应导致整个批次列表报错
        console.error(`获取批次 ${batch.batchId} 统计失败:`, error);
        return { ...batch };
      }
    })
  );
}

// 根据ID获取评价批次（兼容批次 _id 与批次编号 batchId）
export async function getEvaluationBatchById(id: string): Promise<EvaluationBatch | null> {
  const collection = await getEvaluationBatchesCollection();
  if (ObjectId.isValid(id)) {
    const byObjectId = await collection.findOne({ _id: new ObjectId(id) });
    if (byObjectId) return byObjectId;
  }
  return await collection.findOne({ batchId: id });
}

// 根据批次ID获取评价批次
export async function getEvaluationBatchByBatchId(batchId: string): Promise<EvaluationBatch | null> {
  const collection = await getEvaluationBatchesCollection();
  return await collection.findOne({ batchId });
}

// 根据考核年度 + 学期获取评价批次（同一周期唯一）
export async function getEvaluationBatchByPeriod(
  year: number,
  semesterInput: 'spring' | 'autumn',
  excludeId?: string
): Promise<EvaluationBatch | null> {
  const collection = await getEvaluationBatchesCollection();
  const semester = normalizeBatchSemester(semesterInput);
  const filter: Record<string, any> = { year, semester, isTest: { $ne: true } };
  if (excludeId && ObjectId.isValid(excludeId)) {
    filter._id = { $ne: new ObjectId(excludeId) };
  }
  const exact = await collection.findOne(filter);
  if (exact) return exact;
  // 兼容早期没有 semester 字段的春季批次
  if (semester === 'spring') {
    return await collection.findOne({
      year,
      semester: { $exists: false },
      isTest: { $ne: true },
      ...(filter._id ? { _id: filter._id } : {}),
    } as any);
  }
  return null;
}

// 更新评价批次
export async function updateEvaluationBatch(id: string, input: UpdateEvaluationBatchInput): Promise<void> {
  const collection = await getEvaluationBatchesCollection();
  const existing = await getEvaluationBatchById(id);
  if (!existing) {
    throw new Error('评价批次不存在');
  }

  const { endDate, ...rest } = input;
  const setData: Record<string, any> = { updatedAt: new Date() };
  for (const [key, value] of Object.entries(rest)) {
    if (value !== undefined) setData[key] = value;
  }

  const update: Record<string, any> = { $set: setData };
  if (endDate === null) {
    // 显式清空结束日期
    update.$unset = { endDate: '' };
  } else if (endDate !== undefined) {
    setData.endDate = endDate;
  }
  
  const result = await collection.updateOne(
    { _id: existing._id },
    update
  );
  
  if (result.matchedCount === 0) {
    throw new Error('评价批次不存在');
  }
}

// 删除评价批次
export async function deleteEvaluationBatch(id: string): Promise<void> {
  const collection = await getEvaluationBatchesCollection();
  
  // 检查是否有关联的评价数据
  const batch = await getEvaluationBatchById(id);
  if (!batch) {
    throw new Error('评价批次不存在');
  }
  
  const mainEvaluations = await getMainEvaluationsCollection();
  const upgradeDowngrade = await getUpgradeDowngradeCollection();
  
  if (batch.status === 'completed' || batch.archivedAt) {
    throw new Error('该批次已结束归档，不可删除');
  }

  const { db } = await connectToDatabase();
  const aliases = [batch.batchId, String(batch._id)].filter(Boolean) as string[];

  const archiveCount = await db.collection('evaluation_archives').countDocuments({
    $or: [{ batchId: { $in: aliases } }, { batchObjectId: { $in: aliases } }],
  });
  if (archiveCount > 0) {
    throw new Error('该批次已有归档记录，不可删除');
  }

  const [entryCount, scoreCount, specialCount, mainCount, upgradeCount] = await Promise.all([
    db.collection('evaluation_entries').countDocuments({ batchId: { $in: aliases } }),
    db.collection('evaluation_scores').countDocuments({
      $or: [
        { batchId: { $in: aliases } },
        { year: batch.year, semester: normalizeBatchSemester(batch.semester) },
      ],
    }),
    db.collection('evaluation_specialScore').countDocuments({ batchId: { $in: aliases } }),
    mainEvaluations.countDocuments({ batchId: { $in: aliases } }),
    upgradeDowngrade.countDocuments({ batchId: { $in: aliases } }),
  ]);

  if (entryCount > 0 || scoreCount > 0 || specialCount > 0 || mainCount > 0 || upgradeCount > 0) {
    throw new Error('该批次下还有评价数据，无法删除');
  }
  
  await collection.deleteOne({ _id: batch._id });
}

// 获取批次统计摘要（按该学期商户名册 + 评价录入 + 评分结果聚合）
export async function getEvaluationBatchStats(batch: EvaluationBatch): Promise<EvaluationBatchStats> {
  const { db } = await connectToDatabase();
  const semester = normalizeBatchSemester(batch.semester);
  const batchObjectId = batch._id ? String(batch._id) : undefined;
  const aliases = [batch.batchId, batchObjectId].filter(Boolean) as string[];

  const merchantYearsCol = db.collection('merchant_years');
  const entriesCol = db.collection('evaluation_entries');
  const scoresCol = db.collection('evaluation_scores');
  const standardsCol = db.collection('scoring_standards');
  const archivesCol = db.collection('evaluation_archives');

  // 五项独立查询一次性并发，避免家庭网络（Tailscale）下多次往返累积延迟
  const archiveCountPromise =
    batch.archiveCount !== undefined
      ? Promise.resolve(batch.archiveCount)
      : archivesCol.countDocuments({
          $or: [
            { batchId: { $in: aliases } },
            { batchObjectId: { $in: aliases } },
          ],
        });

  // 规则查询区分正式/测试：测试批次未单独配置规则时继承正式规则
  const standardPromise = (async () => {
    if (batch.isTest) {
      const testDoc = await standardsCol.findOne({ year: batch.year, semester, variant: 'test' });
      if (testDoc) return testDoc as any;
      const formalDoc = await standardsCol.findOne({
        year: batch.year,
        semester,
        $or: [{ variant: 'formal' }, { variant: { $exists: false } }],
      } as any);
      return formalDoc ? ({ ...formalDoc, __inherited: true } as any) : null;
    }
    return (await standardsCol.findOne({
      year: batch.year,
      semester,
      $or: [{ variant: 'formal' }, { variant: { $exists: false } }],
    } as any)) as any;
  })();

  const [exactMerchantCount, exactEntries, exactScores, exactStandard, resolvedArchiveCount] = await Promise.all([
    // 该学期商户名册总数（兼容早期无 semester 字段的春季快照）
    merchantYearsCol.countDocuments({ year: batch.year, semester }),
    // 评价录入：先按批次精确匹配，避免测试批次继承正式批次数据
    entriesCol
      .find(
        { batchId: { $in: aliases } },
        { projection: { merchantNumber: 1, status: 1, totalScore: 1, grade: 1, isZeroScore: 1, zeroScoreReason: 1 } }
      )
      .toArray(),
    // 评分结果：先按批次精确匹配
    scoresCol.find({ batchId: { $in: aliases } }).toArray(),
    standardPromise,
    archiveCountPromise,
  ]);

  // 录入与评分均按批次精确统计（历史数据均已带 batchId，避免测试批次继承正式批次数据）
  const entries = exactEntries;

  let totalMerchants = exactMerchantCount;
  if (totalMerchants === 0 && semester === 'spring') {
    totalMerchants = await merchantYearsCol.countDocuments({
      year: batch.year,
      semester: { $exists: false },
    } as any);
  }

  const zeroScoreSet = new Set<string>();
  const evaluatedSet = new Set<string>();
  const completedSet = new Set<string>();
  for (const entry of entries) {
    if (!entry.merchantNumber) continue;
    // 历史导入的 0 分占位（未评分）不计入“已评价”，避免拉低均分和等级分布
    if ((entry as any).isZeroScore || (entry.totalScore === 0 && (entry as any).zeroScoreReason)) {
      zeroScoreSet.add(entry.merchantNumber);
      continue;
    }
    evaluatedSet.add(entry.merchantNumber);
    if (entry.status === 'completed' || typeof entry.totalScore === 'number') {
      completedSet.add(entry.merchantNumber);
    }
  }

  // 评分结果按批次精确统计
  const scores = exactScores;
  const scoreByMerchant = new Map<string, any>();
  scores.forEach((score) => {
    if (!score.merchantNumber) return;
    if (score.isZeroScore) {
      zeroScoreSet.add(score.merchantNumber);
      return;
    }
    scoreByMerchant.set(score.merchantNumber, score);
  });

  const gradeDistribution: Record<string, number> = {};
  let scoreSum = 0;
  let scoreCount = 0;
  scoreByMerchant.forEach((score) => {
    if (typeof score.totalScore === 'number') {
      scoreSum += score.totalScore;
      scoreCount++;
    }
    const grade = score.finalGrade || score.baseGrade;
    if (grade) gradeDistribution[grade] = (gradeDistribution[grade] || 0) + 1;
  });

  let averageScore = scoreCount > 0 ? scoreSum / scoreCount : 0;
  if (scoreCount === 0 && completedSet.size > 0) {
    const completedScores = entries.filter(
      (entry) =>
        entry.merchantNumber &&
        completedSet.has(entry.merchantNumber) &&
        typeof entry.totalScore === 'number' &&
        !(entry as any).isZeroScore
    );
    const sum = completedScores.reduce((acc, entry) => acc + (entry.totalScore || 0), 0);
    averageScore = completedScores.length > 0 ? sum / completedScores.length : 0;
    completedScores.forEach((entry) => {
      if (entry.grade) gradeDistribution[entry.grade] = (gradeDistribution[entry.grade] || 0) + 1;
    });
  }

  const evaluatedMerchants = evaluatedSet.size;
  const completedMerchants = new Set<string>([...completedSet, ...scoreByMerchant.keys()]).size;
  const draftMerchants = Math.max(evaluatedMerchants - completedMerchants, 0);
  const unevaluatedMerchants = Math.max(totalMerchants - evaluatedMerchants, 0);
  const completionRate = totalMerchants > 0 ? (evaluatedMerchants / totalMerchants) * 100 : 0;

  // 该学期评分规则状态（已随上面并发查询取回，仅保留春季旧数据兜底）
  let standard: any = exactStandard;
  if (!standard && semester === 'spring') {
    standard = await standardsCol.findOne({ year: batch.year, semester: { $exists: false } } as any);
  }

  const archiveCount = resolvedArchiveCount;

  return {
    totalMerchants,
    evaluatedMerchants,
    completedMerchants,
    draftMerchants,
    unevaluatedMerchants,
    scoredMerchants: scoreByMerchant.size,
    zeroScoreMerchants: zeroScoreSet.size,
    averageScore,
    completionRate,
    gradeDistribution,
    ruleStatus: standard?.__inherited ? 'draft' : standard?.status === 'locked' ? 'locked' : 'draft',
    ruleVersion: standard?.version,
    ruleName: standard?.name,
    archiveCount,
    rosterReady: totalMerchants > 0,
  };
}

// ===== 主评价数据管理 =====

// 创建主评价数据
export async function createMainEvaluation(input: CreateMainEvaluationInput): Promise<MainEvaluation> {
  await assertBatchEditable(input.batchId);
  const collection = await getMainEvaluationsCollection();
  
  // 检查是否已存在该批次下该商户的评价
  const existing = await collection.findOne({
    batchId: input.batchId,
    merchantNumber: input.merchantNumber
  });
  
  if (existing) {
    throw new Error(`商户 ${input.merchantName} 在该批次下已有评价数据`);
  }
  
  const now = new Date();
  const evaluation: MainEvaluation = {
    ...input,
    createdAt: now,
    updatedAt: now
  };
  
  const result = await collection.insertOne(evaluation);
  return { ...evaluation, _id: result.insertedId };
}

// 获取主评价数据列表
export async function getMainEvaluations(batchId?: string): Promise<MainEvaluation[]> {
  const collection = await getMainEvaluationsCollection();
  const filter = batchId ? { batchId } : {};
  return await collection.find(filter).sort({ merchantName: 1 }).toArray();
}

// 根据ID获取主评价数据
export async function getMainEvaluationById(id: string): Promise<MainEvaluation | null> {
  const collection = await getMainEvaluationsCollection();
  return await collection.findOne({ _id: new ObjectId(id) });
}

// 根据批次和商户获取主评价数据
export async function getMainEvaluationByBatchAndMerchant(
  batchId: string,
  merchantNumber: string
): Promise<MainEvaluation | null> {
  const collection = await getMainEvaluationsCollection();
  return await collection.findOne({ batchId, merchantNumber });
}

// 更新主评价数据
export async function updateMainEvaluation(id: string, input: UpdateMainEvaluationInput): Promise<void> {
  const existing = await getMainEvaluationById(id);
  if (existing) await assertBatchEditable(existing.batchId);
  const collection = await getMainEvaluationsCollection();
  
  const updateData = {
    ...input,
    updatedAt: new Date()
  };
  
  const result = await collection.updateOne(
    { _id: new ObjectId(id) },
    { $set: updateData }
  );
  
  if (result.matchedCount === 0) {
    throw new Error('评价数据不存在');
  }
}

// 删除主评价数据
export async function deleteMainEvaluation(id: string): Promise<void> {
  const existing = await getMainEvaluationById(id);
  if (existing) await assertBatchEditable(existing.batchId);
  const collection = await getMainEvaluationsCollection();
  
  const result = await collection.deleteOne({ _id: new ObjectId(id) });
  
  if (result.deletedCount === 0) {
    throw new Error('评价数据不存在');
  }
}

// ===== 升降级记录管理 =====

// 创建升降级记录
export async function createUpgradeDowngradeRecord(input: CreateUpgradeDowngradeInput): Promise<UpgradeDowngradeRecord> {
  const collection = await getUpgradeDowngradeCollection();
  
  const now = new Date();
  const record: UpgradeDowngradeRecord = {
    ...input,
    status: 'pending',
    createdAt: now,
    updatedAt: now
  };
  
  const result = await collection.insertOne(record);
  return { ...record, _id: result.insertedId };
}

// 获取升降级记录列表
export async function getUpgradeDowngradeRecords(
  batchId?: string,
  merchantNumber?: string,
  status?: 'pending' | 'approved' | 'rejected'
): Promise<UpgradeDowngradeRecord[]> {
  const collection = await getUpgradeDowngradeCollection();
  
  const filter: any = {};
  if (batchId) filter.batchId = batchId;
  if (merchantNumber) filter.merchantNumber = merchantNumber;
  if (status) filter.status = status;
  
  return await collection.find(filter).sort({ recordedAt: -1 }).toArray();
}

// 根据ID获取升降级记录
export async function getUpgradeDowngradeRecordById(id: string): Promise<UpgradeDowngradeRecord | null> {
  const collection = await getUpgradeDowngradeCollection();
  return await collection.findOne({ _id: new ObjectId(id) });
}

// 更新升降级记录
export async function updateUpgradeDowngradeRecord(id: string, input: UpdateUpgradeDowngradeInput): Promise<void> {
  const collection = await getUpgradeDowngradeCollection();
  
  const updateData = {
    ...input,
    updatedAt: new Date()
  };
  
  const result = await collection.updateOne(
    { _id: new ObjectId(id) },
    { $set: updateData }
  );
  
  if (result.matchedCount === 0) {
    throw new Error('升降级记录不存在');
  }
}

// 删除升降级记录
export async function deleteUpgradeDowngradeRecord(id: string): Promise<void> {
  const collection = await getUpgradeDowngradeCollection();
  
  const result = await collection.deleteOne({ _id: new ObjectId(id) });
  
  if (result.deletedCount === 0) {
    throw new Error('升降级记录不存在');
  }
}

// ===== 统计和查询功能 =====

// 获取批次统计信息
export async function getBatchStatistics(batchId: string) {
  const mainEvaluations = await getMainEvaluationsCollection();
  const upgradeDowngrade = await getUpgradeDowngradeCollection();
  
  const [mainCount, upgradeDowngradeCount, gradeStats] = await Promise.all([
    mainEvaluations.countDocuments({ batchId }),
    upgradeDowngrade.countDocuments({ batchId }),
    mainEvaluations.aggregate([
      { $match: { batchId } },
      { $group: { _id: '$grade', count: { $sum: 1 } } }
    ]).toArray()
  ]);
  
  const gradeDistribution = gradeStats.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {} as Record<string, number>);
  
  return {
    mainEvaluationCount: mainCount,
    upgradeDowngradeCount: upgradeDowngradeCount,
    gradeDistribution
  };
}

// 生成评价批次ID（按年度+学期稳定唯一，如 BATCH_2026_AUTUMN）
export function generateBatchId(year: number, semester: 'spring' | 'autumn'): string {
  return `BATCH_${year}_${normalizeBatchSemester(semester) === 'autumn' ? 'AUTUMN' : 'SPRING'}`;
}

/**
 * 结束一个批次后，自动开始按时间顺序紧邻的下一个草稿批次；
 * 没有待开始批次时返回空对象，由调用方提示新建下学期批次
 */
export async function activateNextDraftBatch(
  completed: EvaluationBatch
): Promise<{ activated?: string; error?: string }> {
  const collection = await getEvaluationBatchesCollection();
  const candidates = await collection
    .find({ status: 'draft', isTest: { $ne: true }, _id: { $ne: completed._id } } as any)
    .toArray();
  if (candidates.length === 0) return {};

  const base = completed.startDate ? new Date(completed.startDate).getTime() : 0;
  const sorted = [...candidates].sort((a, b) => {
    const ta = a.startDate ? new Date(a.startDate).getTime() : 0;
    const tb = b.startDate ? new Date(b.startDate).getTime() : 0;
    return ta - tb;
  });
  const next = sorted.find((batch) => (batch.startDate ? new Date(batch.startDate).getTime() : 0) > base) || sorted[0];

  try {
    await lockScoringStandard(next.year, normalizeBatchSemester(next.semester), {
      batchId: next.batchId,
      batchName: next.name,
    });
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : '下一个批次无法开始（评分规则未配置）',
    };
  }

  await collection.updateOne({ _id: next._id }, { $set: { status: 'active', updatedAt: new Date() } });
  return { activated: next.name };
}