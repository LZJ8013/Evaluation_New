import { connectToDatabase } from '../mongodb';
import { getBuiltinStandard, listBuiltinStandardYears } from './standards';
import type { ScoringStandard } from './types';

export const SCORING_STANDARDS_COLLECTION = 'scoring_standards';

interface StandardDocument extends ScoringStandard {
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * 获取指定年度的评分标准（算法文件）。
 * 优先读取 scoring_standards 集合（可在线维护），没有时回退到代码内置的年度算法文件。
 */
export async function getScoringStandard(year: number): Promise<ScoringStandard> {
  const { db } = await connectToDatabase();
  const doc = await db
    .collection<StandardDocument>(SCORING_STANDARDS_COLLECTION)
    .findOne({ year });
  if (doc) {
    const { _id, createdAt, updatedAt, ...standard } = doc as any;
    return standard as ScoringStandard;
  }
  const builtin = getBuiltinStandard(year);
  if (builtin) return builtin;
  throw new Error(`未找到 ${year} 年度的评分标准，请先配置该年度算法文件`);
}

/**
 * 列出所有可用年度（数据库 + 内置算法文件）
 */
export async function listStandardYears(): Promise<number[]> {
  const { db } = await connectToDatabase();
  const dbYears = await db
    .collection(SCORING_STANDARDS_COLLECTION)
    .distinct('year');
  const years = new Set<number>([
    ...listBuiltinStandardYears(),
    ...dbYears.filter((y: unknown): y is number => typeof y === 'number'),
  ]);
  return Array.from(years).sort((a, b) => b - a);
}

/**
 * 保存/更新某年度评分标准
 */
export function validateScoringStandardInput(standard: any): string | null {
  if (!standard || typeof standard !== 'object') return '评分标准内容不能为空';
  const year = Number(standard.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return '考核年度无效';
  if (!standard.name || !standard.version) return '缺少标准名称或版本号';
  if (!Array.isArray(standard.gradeThresholds) || standard.gradeThresholds.length === 0) {
    return '缺少等级阈值配置 gradeThresholds';
  }
  for (const t of standard.gradeThresholds) {
    if (!t?.grade || typeof t.minScore !== 'number') return '等级阈值格式错误';
  }
  if (!Array.isArray(standard.deductionRules)) return '缺少加减分规则 deductionRules';
  if (!standard.baselines || typeof standard.baselines !== 'object') return '缺少基准值配置 baselines';
  for (const key of ['enterpriseStrength', 'hardwareFacilities', 'operationStatus']) {
    if (!standard[key] || typeof standard[key] !== 'object') return `缺少评分配置 ${key}`;
  }
  if (Number(standard.totalBaseScore) !== 100) return '基础分满分 totalBaseScore 必须为 100';
  return null;
}

function stripStandardPersistenceFields(standard: ScoringStandard): ScoringStandard {
  const { _id, createdAt, updatedAt, ...rest } = standard as any;
  // 状态与锁定信息只能由系统流程维护，不允许通过编辑接口覆盖
  const { status, lockedAt, lockedByBatchId, lockedByBatchName, ...editable } = rest;
  return editable as ScoringStandard;
}

/**
 * 保存年度评分标准（仅草稿状态可编辑，已锁定后拒绝修改）
 */
export async function saveScoringStandard(
  standard: ScoringStandard,
  options: { force?: boolean } = {}
): Promise<ScoringStandard> {
  const validationError = validateScoringStandardInput(standard);
  if (validationError) throw new Error(validationError);

  const { db } = await connectToDatabase();
  const collection = db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION);
  const existing = await collection.findOne({ year: standard.year });
  if (existing?.status === 'locked' && !options.force) {
    throw new Error(
      `${standard.year} 年度评价规则已锁定（批次 ${existing.lockedByBatchId || ''} 开始评价后不可修改）`
    );
  }

  const now = new Date();
  const editable = stripStandardPersistenceFields(standard);
  const persisted = {
    ...editable,
    status: existing?.status ?? 'draft',
    ...(existing?.lockedAt ? { lockedAt: existing.lockedAt } : {}),
    ...(existing?.lockedByBatchId ? { lockedByBatchId: existing.lockedByBatchId } : {}),
    ...(existing?.lockedByBatchName ? { lockedByBatchName: existing.lockedByBatchName } : {}),
    updatedAt: now,
  };
  await collection.updateOne(
    { year: standard.year },
    { $set: persisted, $setOnInsert: { createdAt: now } },
    { upsert: true }
  );
  return { ...(persisted as ScoringStandard) };
}

/**
 * 批次开始评价时锁定该年度评分规则。
 * 若数据库还没有该年度标准，会回退写入内置算法文件（若也没有则报错，必须先配置）。
 */
export async function lockScoringStandard(
  year: number,
  batchInfo: { batchId?: string; batchName?: string }
): Promise<ScoringStandard> {
  const { db } = await connectToDatabase();
  const collection = db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION);
  const existing = await collection.findOne({ year });
  const now = new Date();

  if (!existing) {
    const builtin = getBuiltinStandard(year);
    if (!builtin) {
      throw new Error(`未配置 ${year} 年度评价规则，请先在系统设置中保存该年度规则后再开始评价`);
    }
    const locked: StandardDocument = {
      ...builtin,
      status: 'locked',
      lockedAt: now.toISOString(),
      lockedByBatchId: batchInfo.batchId,
      lockedByBatchName: batchInfo.batchName,
      createdAt: now,
      updatedAt: now,
    };
    await collection.updateOne({ year }, { $set: locked }, { upsert: true });
    return locked;
  }

  const update: Record<string, any> = { updatedAt: now };
  if (existing.status !== 'locked') {
    update.status = 'locked';
    update.lockedAt = now.toISOString();
    update.lockedByBatchId = batchInfo.batchId;
    update.lockedByBatchName = batchInfo.batchName;
  }
  await collection.updateOne({ year }, { $set: update });
  return { ...existing, ...update } as ScoringStandard;
}
