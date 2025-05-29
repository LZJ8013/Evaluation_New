import { ObjectId } from 'mongodb';
import { getCollection } from './deductions'; // Corrected import path
import {
  FormulaItem,
  GradeThreshold,
  FormulaVersion,
  CreateFormulaItemInput,
  UpdateFormulaItemInput,
  CreateGradeThresholdInput,
  UpdateGradeThresholdInput,
  CreateFormulaVersionInput,
  UpdateFormulaVersionInput,
  FormulaCategory
} from '@/models/formula';

// 获取公式项目集合
async function getFormulaItemsCollection() {
  return await getCollection<FormulaItem>('params_formulaItems');
}

// 获取等级阈值集合
async function getGradeThresholdsCollection() {
  return await getCollection<GradeThreshold>('params_gradeThresholds');
}

// 获取公式版本集合
async function getFormulaVersionsCollection() {
  return await getCollection<FormulaVersion>('params_formulaVersions');
}

// ===== 公式项目相关功能 =====

// 获取所有公式项目
export async function getAllFormulaItems(activeOnly: boolean = false): Promise<FormulaItem[]> {
  const collection = await getFormulaItemsCollection();
  
  const filter = activeOnly ? { isActive: true } : {};
  return await collection.find(filter).sort({ category: 1, order: 1 }).toArray();
}

// 根据类别获取公式项目
export async function getFormulaItemsByCategory(category: FormulaCategory, activeOnly: boolean = false): Promise<FormulaItem[]> {
  const collection = await getFormulaItemsCollection();
  
  const filter: any = { category };
  if (activeOnly) filter.isActive = true;
  
  return await collection.find(filter).sort({ order: 1 }).toArray();
}

// 根据ID获取公式项目
export async function getFormulaItemById(id: string): Promise<FormulaItem | null> {
  const collection = await getFormulaItemsCollection();
  return await collection.findOne({ _id: new ObjectId(id) });
}

// 创建公式项目
export async function createFormulaItem(input: CreateFormulaItemInput): Promise<FormulaItem> {
  const collection = await getFormulaItemsCollection();
  
  // 检查代码是否已存在
  const existing = await collection.findOne({ code: input.code });
  if (existing) {
    throw new Error(`代码 ${input.code} 已存在`);
  }
  
  const now = new Date();
  const item: FormulaItem = {
    ...input,
    isActive: input.isActive ?? true, // Explicitly set isActive with a default
    createdAt: now,
    updatedAt: now
  };
  
  const result = await collection.insertOne(item);
  return { ...item, _id: result.insertedId };
}

// 更新公式项目
export async function updateFormulaItem(id: string, input: UpdateFormulaItemInput): Promise<FormulaItem | null> {
  const collection = await getFormulaItemsCollection();
  
  const updateData = {
    ...input,
    updatedAt: new Date()
  };
  
  const result = await collection.updateOne(
    { _id: new ObjectId(id) },
    { $set: updateData }
  );
  
  if (result.matchedCount === 0) {
    return null;
  }
  
  return await collection.findOne({ _id: new ObjectId(id) });
}

// 删除公式项目
export async function deleteFormulaItem(id: string): Promise<boolean> {
  const collection = await getFormulaItemsCollection();
  
  const result = await collection.deleteOne({ _id: new ObjectId(id) });
  
  return result.deletedCount === 1;
}

// ===== 等级阈值相关功能 =====

// 获取所有等级阈值
export async function getAllGradeThresholds(): Promise<GradeThreshold[]> {
  const collection = await getGradeThresholdsCollection();
  return await collection.find().sort({ minScore: -1 }).toArray();
}

// 根据等级获取阈值
export async function getGradeThresholdByGrade(grade: 'A' | 'B' | 'C' | 'D'): Promise<GradeThreshold | null> {
  const collection = await getGradeThresholdsCollection();
  return await collection.findOne({ grade });
}

// 根据分数获取等级
export async function getGradeByScore(score: number): Promise<string> {
  const thresholds = await getAllGradeThresholds();
  
  for (const threshold of thresholds) {
    if (score >= threshold.minScore && score <= threshold.maxScore) {
      return threshold.grade;
    }
  }
  
  return 'D'; // 默认最低等级
}

// 创建等级阈值
export async function createGradeThreshold(input: CreateGradeThresholdInput): Promise<GradeThreshold> {
  const collection = await getGradeThresholdsCollection();
  
  // 检查等级是否已存在
  const existing = await collection.findOne({ grade: input.grade });
  if (existing) {
    throw new Error(`等级 ${input.grade} 已存在`);
  }
  
  const now = new Date();
  const threshold: GradeThreshold = {
    ...input,
    isActive: input.isActive ?? true, // Explicitly set isActive with a default
    createdAt: now,
    updatedAt: now
  };
  
  const result = await collection.insertOne(threshold);
  return { ...threshold, _id: result.insertedId };
}

// 更新等级阈值
export async function updateGradeThreshold(id: string, input: UpdateGradeThresholdInput): Promise<GradeThreshold | null> {
  const collection = await getGradeThresholdsCollection();
  
  const updateData = {
    ...input,
    updatedAt: new Date()
  };
  
  const result = await collection.updateOne(
    { _id: new ObjectId(id) },
    { $set: updateData }
  );
  
  if (result.matchedCount === 0) {
    return null;
  }
  
  return await collection.findOne({ _id: new ObjectId(id) });
}

// 删除等级阈值
export async function deleteGradeThreshold(id: string): Promise<boolean> {
  const collection = await getGradeThresholdsCollection();
  
  const result = await collection.deleteOne({ _id: new ObjectId(id) });
  
  return result.deletedCount === 1;
}

// ===== 公式版本相关功能 =====

// 获取所有公式版本
export async function getAllFormulaVersions(): Promise<FormulaVersion[]> {
  const collection = await getFormulaVersionsCollection();
  return await collection.find().sort({ effectiveDate: -1 }).toArray();
}

// 获取当前使用的公式版本
export async function getActiveFormulaVersion(): Promise<FormulaVersion | null> {
  const collection = await getFormulaVersionsCollection();
  return await collection.findOne({ isActive: true });
}

// 根据ID获取公式版本
export async function getFormulaVersionById(id: string): Promise<FormulaVersion | null> {
  const collection = await getFormulaVersionsCollection();
  return await collection.findOne({ _id: new ObjectId(id) });
}

// 创建公式版本
export async function createFormulaVersion(input: CreateFormulaVersionInput): Promise<FormulaVersion> {
  const collection = await getFormulaVersionsCollection();
  
  // 检查版本号是否已存在
  const existing = await collection.findOne({ version: input.version });
  if (existing) {
    throw new Error(`版本号 ${input.version} 已存在`);
  }
  
  // 如果设置为活跃版本，需要将其他版本设置为非活跃
  if (input.isActive) {
    await collection.updateMany(
      { isActive: true },
      { $set: { isActive: false, updatedAt: new Date() } }
    );
  }
  
  const now = new Date();
  const version: FormulaVersion = {
    ...input,
    isActive: input.isActive ?? true, // Explicitly set isActive with a default
    createdAt: now,
    updatedAt: now
  };
  
  const result = await collection.insertOne(version);
  return { ...version, _id: result.insertedId };
}

// 更新公式版本
export async function updateFormulaVersion(id: string, input: UpdateFormulaVersionInput): Promise<void> {
  const collection = await getFormulaVersionsCollection();
  
  // 如果设置为活跃版本，需要将其他版本设置为非活跃
  if (input.isActive) {
    await collection.updateMany(
      { _id: { $ne: new ObjectId(id) }, isActive: true },
      { $set: { isActive: false, updatedAt: new Date() } }
    );
  }
  
  const updateData = {
    ...input,
    updatedAt: new Date()
  };
  
  const result = await collection.updateOne(
    { _id: new ObjectId(id) },
    { $set: updateData }
  );
  
  if (result.matchedCount === 0) {
    throw new Error('公式版本不存在');
  }
}

// 删除公式版本
export async function deleteFormulaVersion(id: string): Promise<void> {
  const collection = await getFormulaVersionsCollection();
  
  // 检查是否为活跃版本
  const version = await getFormulaVersionById(id);
  if (version?.isActive) {
    throw new Error('无法删除当前使用的公式版本');
  }
  
  const result = await collection.deleteOne({ _id: new ObjectId(id) });
  
  if (result.deletedCount === 0) {
    throw new Error('公式版本不存在');
  }
}

// 设置活跃版本
export async function setActiveFormulaVersion(id: string): Promise<void> {
  const collection = await getFormulaVersionsCollection();
  
  // 将其他版本设置为非活跃
  await collection.updateMany(
    { isActive: true },
    { $set: { isActive: false, updatedAt: new Date() } }
  );
  
  // 设置指定版本为活跃
  const result = await collection.updateOne(
    { _id: new ObjectId(id) },
    { $set: { isActive: true, updatedAt: new Date() } }
  );
  
  if (result.matchedCount === 0) {
    throw new Error('公式版本不存在');
  }
}