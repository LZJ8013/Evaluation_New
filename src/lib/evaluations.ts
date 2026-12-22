import { Collection, MongoClient, Db, ObjectId } from 'mongodb';
import { connectToDatabase } from './mongodb';
import {
  EvaluationBatch,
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

// 创建评价批次
export async function createEvaluationBatch(input: CreateEvaluationBatchInput): Promise<EvaluationBatch> {
  const collection = await getEvaluationBatchesCollection();
  
  // 检查批次ID是否已存在
  const existing = await collection.findOne({ batchId: input.batchId });
  if (existing) {
    throw new Error(`评价批次 ${input.batchId} 已存在`);
  }
  
  const status = input.status || 'draft';
  // 开始评价（active）时锁定该年度评分规则；未配置规则则不允许开始
  if (status === 'active') {
    await lockScoringStandard(input.year, input.semester, { batchId: input.batchId, batchName: input.name });
  }

  const now = new Date();
  const batch: EvaluationBatch = {
    ...input,
    status,
    createdAt: now,
    updatedAt: now
  };
  
  const result = await collection.insertOne(batch);
  return { ...batch, _id: result.insertedId };
}

// 获取所有评价批次
export async function getEvaluationBatches(): Promise<EvaluationBatch[]> {
  const collection = await getEvaluationBatchesCollection();
  return await collection.find({}).sort({ year: -1, semester: -1 }).toArray();
}

// 根据ID获取评价批次
export async function getEvaluationBatchById(id: string): Promise<EvaluationBatch | null> {
  const collection = await getEvaluationBatchesCollection();
  return await collection.findOne({ _id: new ObjectId(id) });
}

// 根据批次ID获取评价批次
export async function getEvaluationBatchByBatchId(batchId: string): Promise<EvaluationBatch | null> {
  const collection = await getEvaluationBatchesCollection();
  return await collection.findOne({ batchId });
}

// 更新评价批次
export async function updateEvaluationBatch(id: string, input: UpdateEvaluationBatchInput): Promise<void> {
  const collection = await getEvaluationBatchesCollection();
  
  const updateData = {
    ...input,
    updatedAt: new Date()
  };
  
  const result = await collection.updateOne(
    { _id: new ObjectId(id) },
    { $set: updateData }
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
  const archiveCount = await db.collection('evaluation_archives').countDocuments({ batchId: batch.batchId });
  if (archiveCount > 0) {
    throw new Error('该批次已有归档记录，不可删除');
  }

  const hasMainEvaluations = await mainEvaluations.countDocuments({ batchId: batch.batchId });
  const hasUpgradeDowngrade = await upgradeDowngrade.countDocuments({ batchId: batch.batchId });
  
  if (hasMainEvaluations > 0 || hasUpgradeDowngrade > 0) {
    throw new Error('该批次下还有评价数据，无法删除');
  }
  
  await collection.deleteOne({ _id: new ObjectId(id) });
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

// 生成评价批次ID
export function generateBatchId(year: number, semester: 'spring' | 'autumn'): string {
  return `${year}-${semester}`;
}