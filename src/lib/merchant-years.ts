import { Collection } from 'mongodb';
import { connectToDatabase } from './mongodb';
import { MerchantYear, UpsertMerchantYearInput, MerchantYearQuery, MerchantSemester } from '@/models/merchant-year';
import type { Merchant } from '@/models/merchant';

export function normalizeMerchantSemester(value?: unknown): MerchantSemester {
  const raw = String(value ?? '').trim().toLowerCase();
  return raw === 'autumn' || raw === 'fall' || raw === '秋' || raw === '秋季' ? 'autumn' : 'spring';
}

export async function getMerchantYearsCollection(): Promise<Collection<MerchantYear>> {
  const { db } = await connectToDatabase();
  return db.collection<MerchantYear>('merchant_years');
}

/** 生成铺位标识（若业务数据未提供 locationKey，则用规范化位置字符串兜底） */
export function buildLocationKey(location?: string, locationKey?: string): string | undefined {
  if (locationKey && locationKey.trim()) return locationKey.trim();
  if (!location || !location.trim()) return undefined;
  return `LOC:${location.trim().replace(/\s+/g, '')}`;
}

/** 从商户主体或商户数据构造年度快照写入字段 */
export function buildMerchantYearFieldsFromMerchant(
  merchant: Partial<Merchant> & Record<string, any>,
  extra: Partial<UpsertMerchantYearInput> = {}
): UpsertMerchantYearInput {
  const locationKey = buildLocationKey(merchant.location, (merchant as any).locationKey);
  return {
    year: extra.year!,
    semester: normalizeMerchantSemester(extra.semester),
    name: extra.name ?? merchant.name ?? '',
    shortName: extra.shortName ?? merchant.shortName,
    primaryCategory: extra.primaryCategory ?? merchant.primaryCategory ?? '',
    secondaryCategory: extra.secondaryCategory ?? merchant.secondaryCategory ?? '',
    foodInvolvement: extra.foodInvolvement ?? merchant.foodInvolvement ?? '',
    businessScope: extra.businessScope ?? merchant.businessScope ?? '',
    location: extra.location ?? merchant.location ?? '',
    locationKey: extra.locationKey ?? locationKey,
    locationId: extra.locationId ?? (merchant as any).locationId,
    businessHours: extra.businessHours ?? merchant.businessHours ?? '',
    area: extra.area ?? merchant.area,
    companyName: extra.companyName ?? merchant.companyName ?? '',
    license: extra.license ?? merchant.license ?? '',
    department: extra.department ?? merchant.department,
    phone: extra.phone ?? merchant.phone ?? '',
    notes: extra.notes ?? merchant.notes,
    annualStatus: extra.annualStatus ?? 'active',
    source: extra.source ?? 'manual',
  };
}

/**
 * 写入/更新某商户某年度的名册快照。
 * 已锁定(snapshotLocked)的年度默认不允许覆盖（除非 force=true）。
 */
export async function upsertMerchantYear(
  merchantNumber: string,
  input: UpsertMerchantYearInput,
  options: { force?: boolean } = {}
): Promise<MerchantYear | null> {
  const collection = await getMerchantYearsCollection();
  const semester = normalizeMerchantSemester(input.semester);
  const existing = await collection.findOne({ merchantNumber, year: input.year, semester });
  if (existing?.snapshotLocked && !options.force) {
    return existing;
  }

  const now = new Date();
  const snapshotData: Omit<MerchantYear, '_id' | 'createdAt'> = {
    merchantNumber,
    year: input.year,
    semester,
    name: input.name,
    shortName: input.shortName,
    primaryCategory: input.primaryCategory,
    secondaryCategory: input.secondaryCategory,
    foodInvolvement: input.foodInvolvement,
    businessScope: input.businessScope,
    location: input.location,
    locationKey: input.locationKey,
    locationId: input.locationId,
    businessHours: input.businessHours,
    area: input.area,
    companyName: input.companyName,
    license: input.license,
    department: input.department,
    phone: input.phone,
    notes: input.notes,
    annualStatus: input.annualStatus ?? existing?.annualStatus ?? 'active',
    source: input.source ?? existing?.source ?? 'manual',
    snapshotLocked: existing?.snapshotLocked ?? false,
    updatedAt: now,
  };

  const result = await collection.findOneAndUpdate(
    { merchantNumber, year: input.year, semester },
    {
      $set: snapshotData,
      $setOnInsert: { createdAt: now },
    },
    { upsert: true, returnDocument: 'after' }
  );
  return result as MerchantYear | null;
}

export async function getMerchantYear(
  merchantNumber: string,
  year: number,
  semesterInput?: unknown
): Promise<MerchantYear | null> {
  const collection = await getMerchantYearsCollection();
  const semester = normalizeMerchantSemester(semesterInput);
  const exact = await collection.findOne({ merchantNumber, year, semester });
  if (exact) return exact;
  // 兼容旧数据（无 semester 字段）
  return collection.findOne({ merchantNumber, year, semester: { $exists: false } } as any);
}

export async function getMerchantYears(query: MerchantYearQuery): Promise<MerchantYear[]> {
  const collection = await getMerchantYearsCollection();
  const filter: Record<string, any> = {};
  if (query.year !== undefined) filter.year = query.year;
  if (query.semester !== undefined) filter.semester = normalizeMerchantSemester(query.semester);
  if (query.merchantNumber) filter.merchantNumber = query.merchantNumber;
  if (query.locationKey) filter.locationKey = query.locationKey;
  if (query.annualStatus) filter.annualStatus = query.annualStatus;
  return collection.find(filter).sort({ year: -1, createdAt: -1 }).toArray();
}

export async function getMerchantYearHistory(merchantNumber: string): Promise<MerchantYear[]> {
  const collection = await getMerchantYearsCollection();
  return collection.find({ merchantNumber }).sort({ year: 1, semester: 1 }).toArray();
}

/** 将年度快照合并为页面使用的商户视图（保持原有 Merchant 字段名不变） */
export function mergeMerchantYearView(
  snapshot: MerchantYear,
  master?: Partial<Merchant> | null
): Record<string, any> {
  return {
    _id: master?._id,
    merchantNumber: snapshot.merchantNumber,
    name: snapshot.name,
    shortName: snapshot.shortName,
    primaryCategory: snapshot.primaryCategory,
    secondaryCategory: snapshot.secondaryCategory,
    foodInvolvement: snapshot.foodInvolvement,
    businessScope: snapshot.businessScope,
    location: snapshot.location,
    locationKey: snapshot.locationKey,
    locationId: snapshot.locationId ?? (master as any)?.locationId,
    businessHours: snapshot.businessHours,
    area: snapshot.area,
    companyName: snapshot.companyName,
    license: snapshot.license,
    department: snapshot.department,
    phone: snapshot.phone,
    notes: snapshot.notes,
    canonicalName: (master as any)?.canonicalName,
    aliases: (master as any)?.aliases,
    // 学期视图字段
    year: snapshot.year,
    semester: snapshot.semester || 'spring',
    annualStatus: snapshot.annualStatus,
    snapshotLocked: snapshot.snapshotLocked,
    lifecycleStatus: master?.lifecycleStatus,
    openedYear: master?.openedYear,
    closedYear: master?.closedYear,
    status:
      snapshot.annualStatus === 'active'
        ? 'active'
        : snapshot.annualStatus === 'pending'
          ? 'pending'
          : 'inactive',
    createdAt: master?.createdAt ?? snapshot.createdAt,
    updatedAt: snapshot.updatedAt,
  };
}

/** 从年度快照中提取需要冻结进评价录入的商户信息 */
export function buildMerchantSnapshot(snapshot: Partial<MerchantYear> & Record<string, any>) {
  return {
    merchantNumber: snapshot.merchantNumber,
    year: snapshot.year,
    semester: snapshot.semester || 'spring',
    name: snapshot.name,
    shortName: snapshot.shortName,
    primaryCategory: snapshot.primaryCategory,
    secondaryCategory: snapshot.secondaryCategory,
    foodInvolvement: snapshot.foodInvolvement,
    businessScope: snapshot.businessScope,
    location: snapshot.location,
    locationKey: snapshot.locationKey,
    locationId: snapshot.locationId,
    businessHours: snapshot.businessHours,
    area: snapshot.area,
    companyName: snapshot.companyName,
    license: snapshot.license,
    department: snapshot.department,
    phone: snapshot.phone,
  };
}
