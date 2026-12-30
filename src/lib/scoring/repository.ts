import { connectToDatabase } from '../mongodb';
import { getBuiltinStandard, listBuiltinStandardYears, listBuiltinStandardKeys } from './standards';
import type { ScoringStandard, Semester, StandardAuditEntry } from './types';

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

/**
 * 规则归属：formal 正式评价规则 / test 测试批次专用规则。
 * 同一个年度+学期可以同时存在两套规则，测试批次不会与正式批次混用。
 */
export type StandardVariant = 'formal' | 'test';

export function normalizeVariant(value?: unknown): StandardVariant {
  return String(value ?? '').trim().toLowerCase() === 'test' ? 'test' : 'formal';
}

function variantLabel(variant: StandardVariant): string {
  return variant === 'test' ? '测试批次专用规则' : '正式评价规则';
}

export function semesterLabel(semester?: unknown): string {
  return normalizeSemester(semester) === 'autumn' ? '秋季' : '春季';
}

function periodLabel(year: number, semester?: unknown, variant?: StandardVariant): string {
  return `${year} 年${semesterLabel(semester)}学期${variant === 'test' ? '（测试）' : ''}`;
}

function cleanDoc(doc: any): ScoringStandard {
  const { _id, createdAt, updatedAt, ...standard } = doc;
  return standard as ScoringStandard;
}

interface BatchStateRow {
  year: number;
  semester: string;
  isTest?: boolean;
  status?: string;
  archivedAt?: unknown;
  name?: string;
}

/** 查询各班次当前状态：用于判断规则是否应视为“已结束封存” */
async function loadBatchStates(): Promise<BatchStateRow[]> {
  const { db } = await connectToDatabase();
  return (await db
    .collection('evaluation_batches')
    .find({}, { projection: { year: 1, semester: 1, isTest: 1, status: 1, archivedAt: 1, name: 1 } })
    .toArray()) as any[];
}

function matchesBatch(
  batch: BatchStateRow,
  year: number,
  semester: Semester,
  variant: StandardVariant
): boolean {
  return (
    Number(batch.year) === year &&
    normalizeSemester(batch.semester) === semester &&
    (variant === 'test' ? batch.isTest === true : batch.isTest !== true)
  );
}

function isFinishedBatch(batch: BatchStateRow): boolean {
  return !!batch.archivedAt || batch.status === 'completed';
}

/**
 * 该学期（正式/测试）是否已经有结束归档的批次：有则规则应锁定只读。
 * 兼容尚未落库的历史规则（如 2026 秋季正式规则曾是草稿）。
 */
async function hasFinishedBatch(
  year: number,
  semester: Semester,
  variant: StandardVariant,
  preset?: BatchStateRow[]
): Promise<boolean> {
  const batches = preset ?? (await loadBatchStates());
  return batches.some((b) => matchesBatch(b, year, semester, variant) && isFinishedBatch(b));
}

/**
 * 获取指定年度 + 学期（+ 规则归属）的评分标准。
 * - 正式规则：优先精确匹配，没有时回退同年度旧版年度规则（兼容 2025 历史数据），再回退内置算法文件
 * - 测试规则：优先测试专用规则；未单独配置时继承同批次正式规则（返回 inherited=true）
 */
export async function getScoringStandard(
  year: number,
  semesterInput?: unknown,
  variantInput?: unknown
): Promise<ScoringStandard> {
  const semester = normalizeSemester(semesterInput);
  const variant = normalizeVariant(variantInput);
  const { db } = await connectToDatabase();
  const collection = db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION);

  // 历史数据没有 variant 字段，视为正式规则
  const formalMatch = { year, semester, $or: [{ variant: 'formal' }, { variant: { $exists: false } }] } as any;
  const exact = variant === 'formal'
    ? await collection.findOne(formalMatch)
    : await collection.findOne({ year, semester, variant });

  let result: ScoringStandard | null = null;
  if (exact) {
    result = { ...cleanDoc(exact), semester, variant };
  } else if (variant === 'formal') {
    // 兼容旧版按年存储、没有 semester 字段的标准（如迁移前的 2025 规则）
    const legacy = await collection.findOne({ year, semester: { $exists: false } } as any);
    if (legacy) result = { ...cleanDoc(legacy), semester, variant };
  } else {
    // 测试规则未配置：继承正式规则，便于测试批次直接跑通
    const formal = await collection.findOne(formalMatch);
    if (formal) {
      result = { ...cleanDoc(formal), semester, variant, inherited: true };
    } else {
      const legacy = await collection.findOne({ year, semester: { $exists: false } } as any);
      if (legacy) result = { ...cleanDoc(legacy), semester, variant, inherited: true };
    }
  }

  if (!result) {
    const builtin = getBuiltinStandard(year, semester);
    if (!builtin) {
      throw new Error(`未找到 ${periodLabel(year, semester, variant)} 的评分标准，请先配置该学期算法文件`);
    }
    result = { ...builtin, semester, variant, ...(variant === 'test' ? { inherited: true } : {}) };
  }

  // 该学期批次已结束归档时，规则一律视为锁定，避免历史学期继续被编辑
  // 例外：最高管理员通过解锁流程后（存在 unlockedAt），允许临时调整
  if (result.status !== 'locked' && !result.unlockedAt && (await hasFinishedBatch(year, semester, variant))) {
    result = { ...result, status: 'locked' };
  }
  return result;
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
  variant: StandardVariant;
  version: string;
  name: string;
  effectiveFrom: string;
  status?: 'draft' | 'locked';
  lockedAt?: string;
  lockedByBatchId?: string;
  lockedByBatchName?: string;
  unlockedAt?: string;
  unlockedBy?: string;
  calculatorVersion?: string;
  /** 测试规则尚未单独保存，当前继承正式规则 */
  inherited?: boolean;
  /** 关联的测试批次名称（仅测试规则） */
  batchName?: string;
}

/** 列出所有年度+学期规则摘要（数据库 + 内置算法文件 + 测试批次） */
export async function listStandardPeriods(): Promise<StandardPeriodSummary[]> {
  const { db } = await connectToDatabase();
  const docs = await db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION).find({}).toArray();
  const batchStates = await loadBatchStates();
  const map = new Map<string, StandardPeriodSummary>();
  const keyOf = (year: number, semester: Semester, variant: StandardVariant) => `${year}-${semester}-${variant}`;

  /** 该学期批次是否全部结束（用于把历史规则显示为只读） */
  const finished = (year: number, semester: Semester, variant: StandardVariant) =>
    batchStates.some((b) => matchesBatch(b, year, semester, variant) && isFinishedBatch(b));
  /** 该学期是否存在未结束的批次（用于测试规则继承时判断能否编辑） */
  const running = (year: number, semester: Semester, variant: StandardVariant) =>
    batchStates.some((b) => matchesBatch(b, year, semester, variant) && !isFinishedBatch(b));

  for (const key of listBuiltinStandardKeys()) {
    const builtin = getBuiltinStandard(key.year, key.semester);
    if (!builtin) continue;
    map.set(keyOf(key.year, key.semester, 'formal'), {
      year: key.year,
      semester: key.semester,
      variant: 'formal',
      version: builtin.version,
      name: builtin.name,
      effectiveFrom: builtin.effectiveFrom,
      status: finished(key.year, key.semester, 'formal') ? 'locked' : 'draft',
      calculatorVersion: builtin.calculatorVersion || 'v2025',
    });
  }

  for (const doc of docs) {
    const semester = doc.semester ? normalizeSemester(doc.semester) : 'spring';
    const variant = normalizeVariant(doc.variant);
    const standard = cleanDoc(doc);
    const derivedLocked =
      standard.status === 'locked' ||
      (!standard.unlockedAt && finished(standard.year, semester, variant));
    map.set(keyOf(standard.year, semester, variant), {
      year: standard.year,
      semester,
      variant,
      version: standard.version,
      name: standard.name,
      effectiveFrom: standard.effectiveFrom,
      status: derivedLocked ? 'locked' : 'draft',
      lockedAt: standard.lockedAt,
      lockedByBatchId: standard.lockedByBatchId,
      lockedByBatchName: standard.lockedByBatchName,
      unlockedAt: standard.unlockedAt,
      unlockedBy: standard.unlockedBy,
      calculatorVersion: standard.calculatorVersion || 'v2025',
    });
  }

  // 存在测试批次的学期，即使还没单独保存测试规则，也列出来（继承正式规则）
  const testBatches = batchStates.filter((b) => b.isTest === true);
  for (const batch of testBatches) {
    const testYear = Number(batch.year);
    const semester = normalizeSemester(batch.semester);
    const key = keyOf(testYear, semester, 'test');
    const entry = map.get(key);
    if (entry) {
      entry.batchName = batch.name;
      entry.inherited = false;
      // 测试批次仍在进行/待开始时，测试规则可编辑
      if (!finished(testYear, semester, 'test')) entry.status = 'draft';
      else entry.status = 'locked';
      continue;
    }
    const formal = map.get(keyOf(testYear, semester, 'formal'));
    map.set(key, {
      year: testYear,
      semester,
      variant: 'test',
      version: formal?.version || '',
      name: formal?.name || `${testYear} 年${semesterLabel(semester)}学期（测试）`,
      effectiveFrom: formal?.effectiveFrom || '',
      status: running(testYear, semester, 'test') ? 'draft' : 'locked',
      calculatorVersion: formal?.calculatorVersion || 'v2025',
      inherited: true,
      batchName: batch.name,
    });
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    if (a.semester !== b.semester) return a.semester === 'spring' ? -1 : 1;
    return a.variant === 'formal' ? -1 : 1;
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
  const {
    status, lockedAt, lockedByBatchId, lockedByBatchName,
    unlockedAt, unlockedBy, auditLog, inherited,
    ...editable
  } = rest;
  return editable as ScoringStandard;
}

/**
 * 保存某年度+学期（+规则归属）的评分标准（仅草稿状态可编辑；已锁定后必须由最高管理员解锁）
 */
export async function saveScoringStandard(standard: ScoringStandard): Promise<ScoringStandard> {
  const semester = normalizeSemester(standard.semester);
  const variant = normalizeVariant(standard.variant);
  const normalized = { ...standard, semester, variant };
  const validationError = validateScoringStandardInput(normalized);
  if (validationError) throw new Error(validationError);

  const { db } = await connectToDatabase();
  const collection = db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION);
  // 历史正式规则没有 variant 字段，先按兼容条件命中，保存时顺带补齐 variant
  const match = variant === 'formal'
    ? ({ year: normalized.year, semester, $or: [{ variant: 'formal' }, { variant: { $exists: false } }] } as any)
    : { year: normalized.year, semester, variant };
  const existing = await collection.findOne(match);
  if (existing?.status === 'locked') {
    throw new Error(
      `${periodLabel(normalized.year, semester, variant)}${variantLabel(variant)}已锁定${
        existing.lockedByBatchId ? `（批次 ${existing.lockedByBatchId} 开始评价后不可修改）` : ''
      }，如需调整请由最高管理员先解锁`
    );
  }
  // 该学期批次已结束归档（且未经过管理员解锁）时，历史规则不允许再修改
  if (!existing?.unlockedAt && (await hasFinishedBatch(normalized.year, semester, variant))) {
    throw new Error(
      `${periodLabel(normalized.year, semester, variant)}${variantLabel(variant)}对应的批次已结束归档，规则已锁定，不能修改`
    );
  }

  const now = new Date();
  const editable = stripStandardPersistenceFields(normalized);
  const persisted = {
    ...editable,
    year: normalized.year,
    semester,
    variant,
    calculatorVersion: normalized.calculatorVersion || 'v2025',
    status: existing?.status ?? 'draft',
    ...(existing?.lockedAt ? { lockedAt: existing.lockedAt } : {}),
    ...(existing?.lockedByBatchId ? { lockedByBatchId: existing.lockedByBatchId } : {}),
    ...(existing?.lockedByBatchName ? { lockedByBatchName: existing.lockedByBatchName } : {}),
    ...(existing?.unlockedAt ? { unlockedAt: existing.unlockedAt } : {}),
    ...(existing?.unlockedBy ? { unlockedBy: existing.unlockedBy } : {}),
    updatedAt: now,
  };
  if (existing?._id) {
    await collection.updateOne({ _id: existing._id }, { $set: persisted });
  } else {
    await collection.insertOne({ ...persisted, createdAt: now } as StandardDocument);
  }
  return { ...(persisted as ScoringStandard) };
}

/**
 * 批次开始评价时锁定对应年度+学期的评分规则。
 * 若数据库没有该学期标准，会回退写入内置算法文件；若也没有则报错要求先配置。
 */
export async function lockScoringStandard(
  year: number,
  semesterInput: unknown,
  batchInfo: {
    batchId?: string;
    batchName?: string;
    operator?: string;
    reason?: string;
    variant?: unknown;
  }
): Promise<ScoringStandard> {
  const semester = normalizeSemester(semesterInput);
  const variant = normalizeVariant(batchInfo.variant);
  const { db } = await connectToDatabase();
  const collection = db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION);
  const match = variant === 'formal'
    ? ({ year, semester, $or: [{ variant: 'formal' }, { variant: { $exists: false } }] } as any)
    : { year, semester, variant };
  let existing = await collection.findOne(match);
  if (!existing && variant === 'formal') {
    // 兼容旧版按年存储的规则（如 2025 历史规则）
    const legacy = await collection.findOne({ year, semester: { $exists: false } } as any);
    if (legacy) {
      existing = { ...legacy, semester, variant } as any;
      await collection.updateOne({ _id: legacy._id }, { $set: { semester, variant } });
    }
  }
  const now = new Date();
  const auditEntry: StandardAuditEntry = {
    at: now.toISOString(),
    action: 'lock',
    operator: batchInfo.operator || '系统（批次开始评价）',
    reason: batchInfo.reason,
    batchId: batchInfo.batchId,
    batchName: batchInfo.batchName,
  };

  if (!existing) {
    // 测试规则未配置时，从正式规则/内置算法复制一份，测试批次独立锁定，不影响正式规则
    const base = await getScoringStandard(year, semester, variant);
    const { inherited, _id, createdAt, updatedAt, ...baseStandard } = base as any;
    const locked: StandardDocument = {
      ...baseStandard,
      year,
      semester,
      variant,
      calculatorVersion: baseStandard.calculatorVersion || 'v2025',
      status: 'locked',
      lockedAt: auditEntry.at,
      lockedByBatchId: batchInfo.batchId,
      lockedByBatchName: batchInfo.batchName,
      auditLog: [auditEntry],
      createdAt: now,
      updatedAt: now,
    };
    await collection.updateOne(
      { year, semester, variant },
      { $set: locked as any },
      { upsert: true }
    );
    return locked;
  }

  const update: Record<string, any> = { updatedAt: now, semester, variant };
  if (existing.status !== 'locked') {
    update.status = 'locked';
    update.lockedAt = auditEntry.at;
    update.lockedByBatchId = batchInfo.batchId;
    update.lockedByBatchName = batchInfo.batchName;
    update.$push = { auditLog: auditEntry };
  }
  const { $push, ...setFields } = update;
  await collection.updateOne(
    { _id: existing._id },
    { $set: setFields, ...($push ? { $push } : {}) }
  );
  return { ...cleanDoc(existing), ...setFields } as ScoringStandard;
}

/**
 * 解锁已锁定的评价规则（仅最高管理员，需填写原因）。
 * 解锁后规则回到草稿状态可调整，调整完可再次锁定。
 */
export async function unlockScoringStandard(
  year: number,
  semesterInput: unknown,
  options: { reason: string; operator: string; variant?: unknown }
): Promise<ScoringStandard> {
  const semester = normalizeSemester(semesterInput);
  const variant = normalizeVariant(options.variant);
  const reason = String(options.reason || '').trim();
  if (reason.length < 5) {
    throw new Error('解锁原因至少填写 5 个字，便于日后追溯');
  }
  const { db } = await connectToDatabase();
  const collection = db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION);
  const match = variant === 'formal'
    ? ({ year, semester, $or: [{ variant: 'formal' }, { variant: { $exists: false } }] } as any)
    : { year, semester, variant };
  const existing = await collection.findOne(match);
  if (!existing) {
    throw new Error(`未找到 ${periodLabel(year, semester, variant)}${variantLabel(variant)}记录，无法解锁`);
  }
  if (existing.status !== 'locked') {
    throw new Error(`${periodLabel(year, semester, variant)}${variantLabel(variant)}当前未锁定，无需解锁`);
  }
  const now = new Date();
  const auditEntry: StandardAuditEntry = {
    at: now.toISOString(),
    action: 'unlock',
    operator: options.operator,
    reason,
    batchId: existing.lockedByBatchId,
    batchName: existing.lockedByBatchName,
  };
  await collection.updateOne(
    { _id: existing._id },
    {
      $set: {
        status: 'draft',
        unlockedAt: auditEntry.at,
        unlockedBy: options.operator,
        updatedAt: now,
      },
      $push: { auditLog: auditEntry } as any,
    }
  );
  // 审计日志单独落一份，便于单独查询/导出，不受规则文档覆盖影响
  await db.collection('scoring_standard_audit').insertOne({
    ...auditEntry,
    year,
    semester,
    variant,
    createdAt: now,
  });
  return {
    ...cleanDoc(existing),
    status: 'draft',
    unlockedAt: auditEntry.at,
    unlockedBy: options.operator,
  } as ScoringStandard;
}

function periodSeq(year: number, semester: Semester): number {
  return year * 2 + (semester === 'autumn' ? 1 : 0);
}

export interface CopyStandardResult {
  copied: boolean;
  sourceLabel?: string;
  reason?: string;
}

/**
 * 新学期规则默认沿用：把目标学期之前最近一个学期的正式规则复制成新学期草稿。
 * 目标学期已有规则时不覆盖；复制后仍需在规则页按新学期要求调整并保存。
 */
export async function copyLatestStandardToPeriod(
  year: number,
  semesterInput: unknown
): Promise<CopyStandardResult> {
  const semester = normalizeSemester(semesterInput);
  const { db } = await connectToDatabase();
  const collection = db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION);
  const formalMatch = { year, semester, $or: [{ variant: 'formal' }, { variant: { $exists: false } }] } as any;
  if (await collection.findOne(formalMatch)) {
    return { copied: false, reason: '该学期已有规则，未覆盖' };
  }

  const docs = await collection
    .find({ $or: [{ variant: 'formal' }, { variant: { $exists: false } }] } as any)
    .toArray();
  const targetSeq = periodSeq(year, semester);
  const candidates = docs
    .map((doc) => {
      const docSemester = normalizeSemester(doc.semester);
      return { doc, semester: docSemester, seq: periodSeq(Number(doc.year), docSemester) };
    })
    .filter((item) => item.seq < targetSeq)
    .sort((a, b) => b.seq - a.seq);
  if (candidates.length === 0) {
    return { copied: false, reason: '没有可沿用的上一学期规则' };
  }

  const { doc: source, semester: sourceSemester } = candidates[0];
  const {
    _id, createdAt, updatedAt, status, lockedAt, lockedByBatchId, lockedByBatchName,
    unlockedAt, unlockedBy, auditLog, inherited, ...editable
  } = cleanDoc(source) as any;

  const now = new Date();
  const sameSemester = sourceSemester === semester;
  const effectiveSuffix = sameSemester && /^\d{4}-\d{2}-\d{2}$/.test(String(editable.effectiveFrom || ''))
    ? String(editable.effectiveFrom).slice(5)
    : semester === 'autumn' ? '09-01' : '02-01';
  const sourceName = String(editable.name || '');
  let copiedName = sourceName.includes(String(source.year))
    ? sourceName.replace(String(source.year), String(year))
    : `${year} 年${semesterLabel(semester)}学期校园商贸服务项目考核评定标准`;
  if (!sameSemester) {
    // 跨学期沿用：名称中的“春季/秋季”同步换成目标学期
    copiedName = copiedName
      .replace(sourceSemester === 'autumn' ? '秋季' : '春季', semesterLabel(semester));
  }
  const copied: StandardDocument = {
    ...editable,
    year,
    semester,
    variant: 'formal',
    name: copiedName,
    version: `${year}-${semester}.1`,
    effectiveFrom: `${year}-${effectiveSuffix}`,
    status: 'draft',
    calculatorVersion: editable.calculatorVersion || 'v2025',
    createdAt: now,
    updatedAt: now,
  };
  await collection.insertOne(copied);
  return {
    copied: true,
    sourceLabel: `${source.year} 年${semesterLabel(sourceSemester)}学期`,
  };
}
