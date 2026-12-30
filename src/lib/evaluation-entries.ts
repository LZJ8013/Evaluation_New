import { Collection, ObjectId } from 'mongodb';
import { connectToDatabase } from './mongodb';
import {
  EvaluationEntry,
  CreateEvaluationEntryInput,
  UpdateEvaluationEntryInput,
  ReviewEvaluationEntryInput,
  EvaluationEntryQuery,
  EvaluationEntryStats
} from '@/models/evaluation-entry';
import { getMerchantsCollection } from './merchants';
import { resolveEvaluationPeriod } from './evaluation-year';
import { getMerchantYear, buildMerchantSnapshot } from './merchant-years';
import { assertBatchEditable } from './evaluation-archiving';

// 获取评价录入集合
export async function getEvaluationEntriesCollection(): Promise<Collection<EvaluationEntry>> {
  const { db } = await connectToDatabase();
  return db.collection<EvaluationEntry>('evaluation_entries');
}

// 生成评价录入编号
function generateEntryId(): string {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randomStr = Math.random().toString(36).substr(2, 4).toUpperCase();
  return `ENTRY-${dateStr}-${randomStr}`;
}

// ===== 评价录入管理 =====

// 创建评价录入
export async function createEvaluationEntry(data: CreateEvaluationEntryInput): Promise<EvaluationEntry> {
  // 批次结束归档后禁止新增评价数据
  await assertBatchEditable(data.batchId);
  const collection = await getEvaluationEntriesCollection();
  const merchantsCollection = await getMerchantsCollection();
  
  // 生成录入编号
  const entryId = generateEntryId();
  
  // 获取商户主体（验证商户是否存在）
  const merchant = await merchantsCollection.findOne({ merchantNumber: data.merchantNumber });
  if (!merchant) {
    throw new Error('商户不存在');
  }

  // 从批次解析考核年度+学期，保证录入数据归属到对应学期名册和评分标准
  const period = await resolveEvaluationPeriod(data.batchId);
  if (!period) {
    throw new Error(`无法从批次 ${data.batchId} 解析考核年度，请检查批次是否存在`);
  }
  const { year, semester } = period;

  // 校验商户在该年度+学期名册中，并取该学期快照（历史信息不会随主体修改而变化）
  const merchantYear = await getMerchantYear(data.merchantNumber, year, semester);
  if (!merchantYear) {
    throw new Error(`商户 ${data.merchantNumber} 不在 ${year} 年${semester === 'autumn' ? '秋' : '春'}季名册中，请先导入或创建该学期商户信息`);
  }
  const merchantSnapshot = buildMerchantSnapshot(merchantYear);
  
  // 检查是否已存在相同批次和商户的记录
  const existingEntry = await collection.findOne({
    batchId: data.batchId,
    merchantNumber: data.merchantNumber
  });
  
  if (existingEntry) {
    throw new Error('该商户在此批次中已有评价录入记录');
  }
  
  const entry: EvaluationEntry = {
    entryId,
    batchId: data.batchId,
    year,
    semester,
    merchantNumber: data.merchantNumber,
    merchantSnapshot,
    merchantShortName: data.merchantShortName || (merchantYear.shortName || merchantYear.name || ''),
    ...(data.secondaryCategory !== undefined
      ? { secondaryCategory: data.secondaryCategory }
      : merchantYear.secondaryCategory
        ? { secondaryCategory: merchantYear.secondaryCategory }
        : {}),
    ...(data.businessYears !== undefined ? { businessYears: data.businessYears } : {}),
    ...(data.brandName !== undefined ? { brandName: data.brandName } : {}),
    ...(data.brandScore !== undefined ? { brandScore: data.brandScore } : {}),
    ...(data.brandRatingScore !== undefined ? { brandRatingScore: data.brandRatingScore } : {}),
    ...(data.totalPaidInCapital !== undefined ? { totalPaidInCapital: data.totalPaidInCapital } : {}),
    ...(data.paidInCapital !== undefined ? { paidInCapital: data.paidInCapital } : {}),
    ...(data.adminPenaltyCount !== undefined ? { adminPenaltyCount: data.adminPenaltyCount } : {}),
    ...(data.businessOrderScore !== undefined ? { businessOrderScore: data.businessOrderScore } : {}),
    ...(data.responsibleAccident !== undefined ? { responsibleAccident: data.responsibleAccident } : {}),
    ...(data.foodInvolvement !== undefined ? { foodInvolvement: data.foodInvolvement } : {}),
    ...(data.baselineCapitalTotal !== undefined ? { baselineCapitalTotal: data.baselineCapitalTotal } : {}),
    ...(data.baselineCapitalProject !== undefined ? { baselineCapitalProject: data.baselineCapitalProject } : {}),
    ...(data.baselineArea !== undefined ? { baselineArea: data.baselineArea } : {}),
    ...(data.baselineCategoryVariety !== undefined
      ? { baselineCategoryVariety: data.baselineCategoryVariety }
      : {}),
    ...(data.baselineEfficiency !== undefined ? { baselineEfficiency: data.baselineEfficiency } : {}),
    ...(data.baselineSocial !== undefined ? { baselineSocial: data.baselineSocial } : {}),
    ...(data.baselineSocialMax !== undefined ? { baselineSocialMax: data.baselineSocialMax } : {}),
    ...(data.baselinePriceMin !== undefined ? { baselinePriceMin: data.baselinePriceMin } : {}),
    ...(data.professionalTraining !== undefined ? { professionalTraining: data.professionalTraining } : {}),
    ...(data.categoryVarietyCount !== undefined ? { categoryVarietyCount: data.categoryVarietyCount } : {}),
    ...(data.timelinessCount !== undefined ? { timelinessCount: data.timelinessCount } : {}),
    ...(data.fireSafetySeriousCount !== undefined ? { fireSafetySeriousCount: data.fireSafetySeriousCount } : {}),
    ...(data.fireSafetyGeneralCount !== undefined ? { fireSafetyGeneralCount: data.fireSafetyGeneralCount } : {}),
    ...(data.businessOrderSeriousCount !== undefined ? { businessOrderSeriousCount: data.businessOrderSeriousCount } : {}),
    ...(data.businessOrderGeneralCount !== undefined ? { businessOrderGeneralCount: data.businessOrderGeneralCount } : {}),
    totalRegisteredCapital: data.totalRegisteredCapital,
    projectRegisteredCapital: data.projectRegisteredCapital,
    campusBusinessStartDate: data.campusBusinessStartDate,
    businessType: data.businessType,
    socialInsuranceCount: data.socialInsuranceCount,
    missingDocuments: data.missingDocuments,
    isChainStore: data.isChainStore,
    missingProfessionalStaff: data.missingProfessionalStaff,
    indoorArea: data.indoorArea,
    outdoorArea: data.outdoorArea,
    totalArea: data.totalArea,
    totalInvestment: data.totalInvestment,
    unitAreaInvestment: data.unitAreaInvestment,
    depreciationRate: data.depreciationRate,
    hasHomeService: data.hasHomeService,
    hasLogisticsService: data.hasLogisticsService,
    hasSharedEquipment: data.hasSharedEquipment,
    publicPriceVarieties: data.publicPriceVarieties,
    priceEvaluation: data.priceEvaluation,
    priceEvaluationMethod: data.priceEvaluationMethod,
    priceWeightedAverage: data.priceWeightedAverage,
    priceComparisonRatio: data.priceComparisonRatio,
    noPriceTagCount: data.noPriceTagCount,
    decorationCost: data.decorationCost,
    equipmentCost: data.equipmentCost,
    renovationDate: data.renovationDate,
    has24HourService: data.has24HourService,
    averageRevenue3Years: data.averageRevenue3Years,
    businessArea: data.businessArea,
    areaEfficiency: data.areaEfficiency,
    publicSatisfactionScore: data.publicSatisfactionScore,
    publicReviewScore: data.publicReviewScore,
    checkScore: data.checkScore,
    departmentEvaluationScore: data.departmentEvaluationScore,
    complaintsCount: data.complaintsCount,
    resolvedCount: data.resolvedCount,
    seriousViolations: data.seriousViolations,
    generalViolations: data.generalViolations,
    foodSafetyScore: data.foodSafetyScore,
    hasUnlicensedOperation: data.hasUnlicensedOperation,
    hasRepeatedViolations: data.hasRepeatedViolations,
    hasRefusedInspection: data.hasRefusedInspection,
    hasFoodSafetyIncident: data.hasFoodSafetyIncident,
    remarks: data.remarks,
    status: 'draft',
    entryInfo: {
      entryPerson: data.entryPerson,
      entryDate: new Date()
    },
    createdAt: new Date(),
    updatedAt: new Date()
  };
  
  const result = await collection.insertOne(entry);
  return { ...entry, _id: result.insertedId };
}

// 更新评价录入
export async function updateEvaluationEntry(
  id: string, 
  input: UpdateEvaluationEntryInput
): Promise<EvaluationEntry | null> {
  const collection = await getEvaluationEntriesCollection();
  
  const updateData: any = {
    ...input,
    updatedAt: new Date()
  };
  
  if (input.lastModifiedBy) {
    updateData['entryInfo.lastModifiedBy'] = input.lastModifiedBy;
    updateData['entryInfo.lastModifiedAt'] = new Date();
  }
  
  try {
    // 尝试使用 ObjectId 更新
    const result = await collection.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: updateData },
      { returnDocument: 'after' }
    );
    if (result) return result;
  } catch (error) {
    // ObjectId 转换失败，继续使用 entryId 更新
  }
  
  // 使用 entryId 字段更新
  const result = await collection.findOneAndUpdate(
    { entryId: id },
    { $set: updateData },
    { returnDocument: 'after' }
  );
  
  return result;
}

// 审核评价录入
export async function reviewEvaluationEntry(
  id: string,
  input: ReviewEvaluationEntryInput
): Promise<EvaluationEntry | null> {
  const collection = await getEvaluationEntriesCollection();
  
  const updateData = {
    status: input.reviewResult === 'approved' ? 'approved' as const : 'rejected' as const,
    reviewInfo: {
      reviewer: input.reviewer,
      reviewedAt: new Date(),
      reviewNotes: input.reviewNotes,
      reviewResult: input.reviewResult
    },
    updatedAt: new Date()
  };
  
  try {
    // 尝试使用 ObjectId 更新
    const result = await collection.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: updateData },
      { returnDocument: 'after' }
    );
    if (result) return result;
  } catch (error) {
    // ObjectId 转换失败，继续使用 entryId 更新
  }
  
  // 使用 entryId 字段更新
  const result = await collection.findOneAndUpdate(
    { entryId: id },
    { $set: updateData },
    { returnDocument: 'after' }
  );
  
  return result;
}

// 提交评价录入
export async function submitEvaluationEntry(id: string): Promise<EvaluationEntry | null> {
  const collection = await getEvaluationEntriesCollection();
  
  try {
    // 尝试使用 ObjectId 更新
    const result = await collection.findOneAndUpdate(
      { _id: new ObjectId(id), status: 'draft' },
      { 
        $set: { 
          status: 'submitted',
          updatedAt: new Date()
        }
      },
      { returnDocument: 'after' }
    );
    if (result) return result;
  } catch (error) {
    // ObjectId 转换失败，继续使用 entryId 更新
  }
  
  // 使用 entryId 字段更新
  const result = await collection.findOneAndUpdate(
    { entryId: id, status: 'draft' },
    { 
      $set: { 
        status: 'submitted',
        updatedAt: new Date()
      }
    },
    { returnDocument: 'after' }
  );
  
  return result;
}

// 删除评价录入
export async function deleteEvaluationEntry(id: string): Promise<boolean> {
  const collection = await getEvaluationEntriesCollection();
  
  try {
    // 尝试使用 ObjectId 删除
    const result = await collection.deleteOne({ _id: new ObjectId(id) });
    return result.deletedCount > 0;
  } catch (error) {
    // 如果 ObjectId 转换失败，尝试使用 entryId 字段删除
    const result = await collection.deleteOne({ entryId: id });
    return result.deletedCount > 0;
  }
}

// ===== 查询功能 =====

// 根据ID获取评价录入
export async function getEvaluationEntryById(id: string): Promise<EvaluationEntry | null> {
  const collection = await getEvaluationEntriesCollection();
  
  try {
    // 尝试使用 ObjectId 查找
    const result = await collection.findOne({ _id: new ObjectId(id) });
    if (result) return result;
  } catch (error) {
    // ObjectId 转换失败，继续使用 entryId 查找
  }
  
  // 使用 entryId 字段查找
  return await collection.findOne({ entryId: id });
}

// 根据ObjectId获取评价录入
export async function getEvaluationEntryByObjectId(id: string): Promise<EvaluationEntry | null> {
  const collection = await getEvaluationEntriesCollection();
  return await collection.findOne({ _id: new ObjectId(id) });
}

// 查询评价录入列表
export async function getEvaluationEntries(query: EvaluationEntryQuery = {}): Promise<{
  entries: EvaluationEntry[];
  total: number;
  page: number;
  limit: number;
}> {
  const collection = await getEvaluationEntriesCollection();
  
  const filter: any = {};
  
  if (query.batchIds && query.batchIds.length > 0) {
    filter.batchId = { $in: query.batchIds };
  } else if (query.batchId) {
    filter.batchId = query.batchId;
  }

  if (query.year !== undefined) {
    filter.year = query.year;
  }

  if (query.semester) {
    const raw = String(query.semester).trim().toLowerCase();
    filter.semester = raw === 'autumn' || raw === 'fall' ? 'autumn' : 'spring';
  }
  
  if (query.merchantNumber) {
    filter.merchantNumber = query.merchantNumber;
  }
  
  if (query.status) {
    filter.status = query.status;
  }
  
  if (query.entryPerson) {
    filter['entryInfo.entryPerson'] = query.entryPerson;
  }
  
  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) {
      filter.createdAt.$gte = query.startDate;
    }
    if (query.endDate) {
      filter.createdAt.$lte = query.endDate;
    }
  }
  
  const page = query.page || 1;
  const limit = query.limit || 20;
  const skip = (page - 1) * limit;
  
  const [entries, total] = await Promise.all([
    collection.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    collection.countDocuments(filter)
  ]);
  
  return {
    entries,
    total,
    page,
    limit
  };
}

// 根据商户编号获取评价录入
export async function getEvaluationEntriesByMerchant(merchantNumber: string): Promise<EvaluationEntry[]> {
  const collection = await getEvaluationEntriesCollection();
  return await collection.find({ merchantNumber }).sort({ createdAt: -1 }).toArray();
}

// 根据批次获取评价录入
export async function getEvaluationEntriesByBatch(batchId: string): Promise<EvaluationEntry[]> {
  const collection = await getEvaluationEntriesCollection();
  return await collection.find({ batchId }).sort({ createdAt: -1 }).toArray();
}

// ===== 统计功能 =====

// 获取评价录入统计信息
export async function getEvaluationEntryStats(): Promise<EvaluationEntryStats> {
  const collection = await getEvaluationEntriesCollection();
  
  // 总数统计
  const total = await collection.countDocuments();
  
  // 按状态统计
  const statusStats = await collection.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]).toArray();
  
  const byStatus = {
    draft: 0,
    submitted: 0,
    reviewed: 0,
    approved: 0,
    rejected: 0
  };
  
  statusStats.forEach(stat => {
    if (stat._id in byStatus) {
      byStatus[stat._id as keyof typeof byStatus] = stat.count;
    }
  });
  
  // 按批次统计
  const batchStats = await collection.aggregate([
    {
      $group: {
        _id: '$batchId',
        count: { $sum: 1 }
      }
    },
    {
      $sort: { count: -1 }
    },
    {
      $limit: 10
    }
  ]).toArray();
  
  const byBatch = batchStats.map(stat => ({
    batchId: stat._id,
    batchName: stat._id, // 这里可以后续关联批次表获取名称
    count: stat.count
  }));
  
  // 最近录入统计（最近7天）
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  
  const recentStats = await collection.aggregate([
    {
      $match: {
        createdAt: { $gte: sevenDaysAgo }
      }
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: '%Y-%m-%d',
            date: '$createdAt'
          }
        },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { _id: 1 }
    }
  ]).toArray();
  
  const recentEntries = recentStats.map(stat => ({
    date: stat._id,
    count: stat.count
  }));
  
  return {
    total,
    byStatus,
    byBatch,
    recentEntries
  };
}

// 检查商户是否已有评价录入
export async function checkMerchantHasEntry(merchantNumber: string, batchId: string): Promise<boolean> {
  const collection = await getEvaluationEntriesCollection();
  const count = await collection.countDocuments({ merchantNumber, batchId });
  return count > 0;
}

// 批量导入评价录入
export async function batchCreateEvaluationEntries(
  entries: CreateEvaluationEntryInput[]
): Promise<{ success: number; failed: number; errors: string[] }> {
  const collection = await getEvaluationEntriesCollection();
  const merchantsCollection = await getMerchantsCollection();
  
  let success = 0;
  let failed = 0;
  const errors: string[] = [];
  
  for (const input of entries) {
    try {
      // 验证商户是否存在
      const merchant = await merchantsCollection.findOne({ merchantNumber: input.merchantNumber });
      if (!merchant) {
        throw new Error(`商户编号 ${input.merchantNumber} 不存在`);
      }
      
      // 检查是否已存在
      const existing = await collection.findOne({ 
        batchId: input.batchId, 
        merchantNumber: input.merchantNumber 
      });
      if (existing) {
        throw new Error(`批次 ${input.batchId} 中商户 ${input.merchantNumber} 的评价录入已存在`);
      }
      
      await createEvaluationEntry(input);
      success++;
    } catch (error) {
      failed++;
      errors.push(`商户 ${input.merchantNumber}: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }
  
  return { success, failed, errors };
}