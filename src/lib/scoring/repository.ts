import { connectToDatabase } from '../mongodb';
import { getBuiltinStandard, listBuiltinStandardYears, listBuiltinStandardKeys } from './standards';
import type { ScoringStandard, Semester } from './types';

export const SCORING_STANDARDS_COLLECTION = 'scoring_standards';

interface StandardDocument extends ScoringStandard {
  createdAt?: Date;
  updatedAt?: Date;
}

export function normalizeSemester(value?: unknown): Semester {
  const raw = String(value ?? '').trim().toLowerCase();
  if (raw === 'autumn' || raw === 'fall' || raw === '秋' || raw === '秋季') return 'autumn';
  return 'spring';
}

export function semesterLabel(semester?: unknown): string {
  return normalizeSemester(semester) === 'autumn' ? '秋季' : '春季';
}

function periodLabel(year: number, semester?: unknown): string {
  return `${year} 年${semesterLabel(semester)}学期`;
}

function cleanDoc(doc: any): ScoringStandard {
  const { _id, createdAt, updatedAt, ...standard } = doc;
  return standard as ScoringStandard;
}

/**
 * 获取指定年度 + 学期的评分标准。
 * 优先精确匹配（year + semester）；没有时回退同年度旧版年度规则（兼容 2025 历史数据），再回退内置算法文件。
 */
export async function getScoringStandard(year: number, semesterInput?: unknown): Promise<ScoringStandard> {
  const semester = normalizeSemester(semesterInput);
  const { db } = await connectToDatabase();
  const collection = db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION);

  const exact = await collection.findOne({ year, semester });
  if (exact) return { ...cleanDoc(exact), semester };

  // 兼容旧版按年存储、没有 semester 字段的标准（如迁移前的 2025 规则）
  const legacy = await collection.findOne({ year, semester: { $exists: false } } as any);
  if (legacy) return { ...cleanDoc(legacy), semester };

  const builtin = getBuiltinStandard(year, semester);
  if (builtin) return { ...builtin, semester };
  throw new Error(`未找到 ${periodLabel(year, semester)} 的评分标准，请先配置该学期算法文件`);
}

/**
 * 列出所有可用年度（数据库 + 内置算法文件）
 */
export async function listStandardYears(): Promise<number[]> {
  const { db } = await connectToDatabase();
  const dbYears = await db.collection(SCORING_STANDARDS_COLLECTION).distinct('year');
  const years = new Set<number>([
    ...listBuiltinStandardYears(),
    ...dbYears.filter((y: unknown): y is number => typeof y === 'number'),
  ]);
  return Array.from(years).sort((a, b) => b - a);
}

export interface StandardPeriodSummary {
  year: number;
  semester: Semester;
  version: string;
  name: string;
  effectiveFrom: string;
  status?: 'draft' | 'locked';
  lockedAt?: string;
  lockedByBatchId?: string;
  lockedByBatchName?: string;
  calculatorVersion?: string;
}

/** 列出所有年度+学期规则摘要（数据库 + 内置算法文件） */
export async function listStandardPeriods(): Promise<StandardPeriodSummary[]> {
  const { db } = await connectToDatabase();
  const docs = await db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION).find({}).toArray();
  const map = new Map<string, StandardPeriodSummary>();

  for (const key of listBuiltinStandardKeys()) {
    const builtin = getBuiltinStandard(key.year, key.semester);
    if (!builtin) continue;
    map.set(`${key.year}-${key.semester}`, {
      year: key.year,
      semester: key.semester,
      version: builtin.version,
      name: builtin.name,
      effectiveFrom: builtin.effectiveFrom,
      status: 'draft',
      calculatorVersion: builtin.calculatorVersion || 'v2025',
    });
  }

  for (const doc of docs) {
    const semester = doc.semester ? normalizeSemester(doc.semester) : 'spring';
    const standard = cleanDoc(doc);
    map.set(`${standard.year}-${semester}`, {
      year: standard.year,
      semester,
      version: standard.version,
      name: standard.name,
      effectiveFrom: standard.effectiveFrom,
      status: standard.status || 'draft',
      lockedAt: standard.lockedAt,
      lockedByBatchId: standard.lockedByBatchId,
      lockedByBatchName: standard.lockedByBatchName,
      calculatorVersion: standard.calculatorVersion || 'v2025',
    });
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    return a.semester === 'spring' ? -1 : 1;
  });
}

export function validateScoringStandardInput(standard: any): string | null {
  if (!standard || typeof standard !== 'object') return '评分标准内容不能为空';
  const year = Number(standard.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return '考核年度无效';
  const semesterRaw = standard.semester;
  if (semesterRaw !== undefined && !['spring', 'autumn'].includes(String(semesterRaw))) {
    return '学期 semester 必须是 spring 或 autumn';
  }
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
  const { status, lockedAt, lockedByBatchId, lockedByBatchName, ...editable } = rest;
  return editable as ScoringStandard;
}

/**
 * 保存某年度+学期的评分标准（仅草稿状态可编辑，已锁定后拒绝修改）
 */
export async function saveScoringStandard(
  standard: ScoringStandard,
  options: { force?: boolean } = {}
): Promise<ScoringStandard> {
  const semester = normalizeSemester(standard.semester);
  const normalized = { ...standard, semester };
  const validationError = validateScoringStandardInput(normalized);
  if (validationError) throw new Error(validationError);

  const { db } = await connectToDatabase();
  const collection = db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION);
  const existing = await collection.findOne({ year: normalized.year, semester });
  if (existing?.status === 'locked' && !options.force) {
    throw new Error(
      `${periodLabel(normalized.year, semester)}评价规则已锁定（批次 ${existing.lockedByBatchId || ''} 开始评价后不可修改）`
    );
  }

  const now = new Date();
  const editable = stripStandardPersistenceFields(normalized);
  const persisted = {
    ...editable,
    year: normalized.year,
    semester,
    calculatorVersion: normalized.calculatorVersion || 'v2025',
    status: existing?.status ?? 'draft',
    ...(existing?.lockedAt ? { lockedAt: existing.lockedAt } : {}),
    ...(existing?.lockedByBatchId ? { lockedByBatchId: existing.lockedByBatchId } : {}),
    ...(existing?.lockedByBatchName ? { lockedByBatchName: existing.lockedByBatchName } : {}),
    updatedAt: now,
  };
  await collection.updateOne(
    { year: normalized.year, semester },
    { $set: persisted, $setOnInsert: { createdAt: now } },
    { upsert: true }
  );
  return { ...(persisted as ScoringStandard) };
}

/**
 * 批次开始评价时锁定对应年度+学期的评分规则。
 * 若数据库没有该学期标准，会回退写入内置算法文件；若也没有则报错要求先配置。
 */
export async function lockScoringStandard(
  year: number,
  semesterInput: unknown,
  batchInfo: { batchId?: string; batchName?: string }
): Promise<ScoringStandard> {
  const semester = normalizeSemester(semesterInput);
  const { db } = await connectToDatabase();
  const collection = db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION);
  let existing = await collection.findOne({ year, semester });
  if (!existing) {
    // 兼容旧版按年存储的规则（如 2025 历史规则）
    const legacy = await collection.findOne({ year, semester: { $exists: false } } as any);
    if (legacy) {
      existing = { ...legacy, semester } as any;
      await collection.updateOne({ _id: legacy._id }, { $set: { semester } });
    }
  }
  const now = new Date();

  if (!existing) {
    const builtin = getBuiltinStandard(year, semester);
    if (!builtin) {
      throw new Error(`未配置 ${periodLabel(year, semester)}评价规则，请先在系统设置中保存该学期规则后再开始评价`);
    }
    const locked: StandardDocument = {
      ...builtin,
      year,
      semester,
      calculatorVersion: builtin.calculatorVersion || 'v2025',
      status: 'locked',
      lockedAt: now.toISOString(),
      lockedByBatchId: batchInfo.batchId,
      lockedByBatchName: batchInfo.batchName,
      createdAt: now,
      updatedAt: now,
    };
    const { _id, ...setDoc } = locked as any;
    await collection.updateOne({ year, semester }, { $set: setDoc }, { upsert: true });
    return locked;
  }

  const update: Record<string, any> = { updatedAt: now, semester };
  if (existing.status !== 'locked') {
    update.status = 'locked';
    update.lockedAt = now.toISOString();
    update.lockedByBatchId = batchInfo.batchId;
    update.lockedByBatchName = batchInfo.batchName;
  }
  await collection.updateOne({ year, semester }, { $set: update });
  return { ...cleanDoc(existing), ...update } as ScoringStandard;
}
