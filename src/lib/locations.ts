import 'server-only';
import { Collection, ObjectId } from 'mongodb';
import { connectToDatabase } from '@/lib/mongodb';
import {
  CreateLocationInput,
  LocationPoint,
  LocationQuery,
  UpdateLocationInput,
} from '@/models/location';
import { MerchantOccupancy, UpsertOccupancyInput } from '@/models/merchant-occupancy';
import { normalizeMerchantSemester } from '@/lib/merchant-years';
import type { Merchant } from '@/models/merchant';

export async function getLocationsCollection(): Promise<Collection<LocationPoint>> {
  const { db } = await connectToDatabase();
  return db.collection<LocationPoint>('locations');
}

export async function getOccupanciesCollection(): Promise<Collection<MerchantOccupancy>> {
  const { db } = await connectToDatabase();
  return db.collection<MerchantOccupancy>('merchant_occupancies');
}

/** 清理位置文本，用于生成稳定点位键 */
function cleanLocationText(location?: string): string {
  return String(location || '').trim().replace(/\s+/g, '');
}

/**
 * 同一地址下存在多个摊位/房间时，用业态或品牌作为细分后缀，
 * 避免把西区市场、蓝旗营2号楼一层等地址下的多个点位合并成一个。
 */
export function getPointSuffix(location: string, merchantName = '', secondaryCategory = ''): string | undefined {
  const loc = cleanLocationText(location);
  const name = String(merchantName || '');
  const cat = String(secondaryCategory || '');

  if (loc.includes('西区市场')) {
    if (name.includes('口腔')) return '口腔诊所';
    if (name.includes('美发') || name.includes('美容')) return '美发';
    if (name.includes('洗衣店')) return '洗衣店';
    if (name.includes('洗衣摊位') || name.includes('后厅洗衣')) return '洗衣摊位';
    if (name.includes('修鞋')) return '修鞋';
    if (name.includes('钟表')) return '钟表维修';
    if (name.includes('电器')) return '电器维修';
    if (name.includes('数码维修（二）') || name.includes('数码维修二') || name.includes('电子设备维修（二）')) return '数码维修二';
    if (name.includes('数码维修（一）') || name.includes('数码维修一') || name.includes('电子设备维修（一）')) return '数码维修一';
    if (name.includes('裁缝') || name.includes('修衣')) return '裁缝';
    if (name.includes('配钥匙') || name.includes('修锁')) return '配钥匙';
    return cat || undefined;
  }

  if (loc.includes('蓝旗营小区底商2号楼一层')) {
    if (name.includes('诗碧曼')) return '诗碧曼美容';
    if (name.includes('蔷薇林') || name.includes('再青椿')) return '蔷薇林美容';
    if (name.includes('尤尼克斯') || name.includes('体育')) return '尤尼克斯体育用品';
    if (name.includes('花店') || name.includes('爱情海') || name.includes('鲜花')) return '爱情海花店';
    if (name.includes('酒')) return '酒美汇酒水';
    if (name.includes('洗衣店-二') || name.includes('二店')) return '智慧皮具洗衣二';
    if (name.includes('洗衣') || name.includes('翰皇') || name.includes('翰洗衣') || name.includes('汉诺') || name.includes('智慧皮具')) {
      return '智慧皮具洗衣一';
    }
    if (name.includes('燕紫') || name.includes('养生') || name.includes('按摩')) return '燕紫康养';
    return cat || undefined;
  }

  if (loc.includes('蓝旗营小区底商1号楼2层')) {
    if (name.includes('迎彩') || name.includes('小美院')) return '迎彩艺术培训';
    if (name.includes('春畦') || name.includes('钢琴')) return '春畦艺术培训';
    if (name.includes('证券')) return '首创证券';
    return cat || undefined;
  }

  if (loc.includes('照澜院商业街原澜园超市')) {
    if (name.includes('麦当劳')) return '麦当劳';
    if (name.includes('霸王茶姬') || name.includes('茶')) return '霸王茶姬';
    return cat || undefined;
  }

  if (loc.includes('西北社区西侧平房')) {
    if (name.includes('赛百味')) return '赛百味';
    if (name.includes('理发') || name.includes('美发') || name.includes('晨飞阳')) return '晨飞阳理发';
    if (name.includes('好邻居') || name.includes('便利店')) return '好邻居便利店';
    return cat || undefined;
  }

  if (loc.includes('荷清苑') && loc.includes('二层')) {
    if (name.includes('理发') || name.includes('美发')) return '理发店';
    if (name.includes('艾灸') || name.includes('养生') || name.includes('保健')) return '保健养生馆';
    return cat || undefined;
  }

  return undefined;
}

/** 生成点位键（同一地址的不同摊位会带 #业态后缀） */
export function buildPointKey(
  location?: string,
  locationKey?: string,
  merchantName?: string,
  secondaryCategory?: string
): string | undefined {
  const loc = cleanLocationText(location);
  if (!loc) return locationKey?.trim() || undefined;
  const suffix = getPointSuffix(loc, merchantName, secondaryCategory);
  const base = `LOC:${loc}`;
  return suffix ? `${base}#${suffix}` : base;
}

function guessBuilding(location: string): string | undefined {
  const loc = cleanLocationText(location);
  const match = loc.match(/^(.+?(?:楼|馆|大厦|市场|社区|长廊|园区))/);
  return match ? match[1] : undefined;
}

function buildLocationName(location: string, suffix?: string): string {
  const loc = String(location || '').trim();
  return suffix ? `${loc}·${suffix}` : loc;
}

async function generateLocationId(): Promise<string> {
  const collection = await getLocationsCollection();
  const latest = await collection
    .find({ locationId: { $regex: /^P\d+$/ } })
    .sort({ locationId: -1 })
    .limit(1)
    .toArray();
  let next = 1;
  if (latest.length > 0) {
    next = parseInt(latest[0].locationId.slice(1), 10) + 1;
  }
  return `P${String(next).padStart(4, '0')}`;
}

/** 根据商户信息确保点位库中存在对应点位（不存在则创建） */
export async function ensureLocationForMerchant(
  merchant: Partial<Merchant> & Record<string, any>,
  options: { year?: number } = {}
): Promise<LocationPoint> {
  const collection = await getLocationsCollection();
  const location = String(merchant.location || '').trim();
  const pointKey = buildPointKey(location, merchant.locationKey, merchant.name, merchant.secondaryCategory);
  if (!pointKey) {
    throw new Error('商户缺少位置信息，无法关联点位');
  }

  const existing = await collection.findOne({ locationKey: pointKey });
  const now = new Date();
  const suffix = getPointSuffix(location, merchant.name, merchant.secondaryCategory);
  const openedYear = merchant.openedYear ?? options.year ?? new Date().getFullYear();
  const isActive = merchant.lifecycleStatus !== 'closed' && merchant.lifecycleStatus !== 'archived' && merchant.status !== 'inactive';

  if (existing) {
    const updates: Record<string, any> = { updatedAt: now };
    if (!existing.address && location) updates.address = location;
    if (!existing.name && location) updates.name = buildLocationName(location, suffix);
    if (merchant.area !== undefined && existing.area === undefined) updates.area = merchant.area;
    if (merchant.department && !existing.department) updates.department = merchant.department;
    if (!existing.building) {
      const building = guessBuilding(location);
      if (building) updates.building = building;
    }
    if (existing.openedYear === undefined) updates.openedYear = openedYear;
    if (isActive && existing.status === 'inactive') {
      updates.status = 'active';
      updates.closedYear = undefined;
    }
    await collection.updateOne({ _id: existing._id }, { $set: updates });
    return { ...existing, ...updates } as LocationPoint;
  }

  const doc: LocationPoint = {
    locationId: await generateLocationId(),
    locationKey: pointKey,
    name: buildLocationName(location, suffix),
    address: location,
    building: guessBuilding(location),
    area: merchant.area,
    department: merchant.department,
    status: isActive ? 'active' : 'inactive',
    openedYear,
    ...(isActive ? {} : { closedYear: merchant.closedYear ?? options.year }),
    currentMerchantNumbers: [],
    createdAt: now,
    updatedAt: now,
  };
  const result = await collection.insertOne(doc);
  return { ...doc, _id: result.insertedId };
}

/** 结束商户当前所有在点关系 */
export async function closeMerchantOccupancies(
  merchantNumber: string,
  options: { year?: number; semester?: string; notes?: string } = {}
): Promise<void> {
  const occupancies = await getOccupanciesCollection();
  const year = options.year ?? new Date().getFullYear();
  const semester = normalizeMerchantSemester(options.semester);
  const activeList = await occupancies.find({ merchantNumber, status: 'active' }).toArray();
  const now = new Date();

  for (const occ of activeList) {
    await occupancies.updateOne(
      { _id: occ._id },
      {
        $set: {
          status: 'ended',
          endYear: year,
          endSemester: semester,
          ...(options.notes ? { notes: options.notes } : {}),
          updatedAt: now,
        },
      }
    );
    await refreshLocationCurrentMerchants(occ.locationId);
  }
}

/** 刷新点位当前在点商户与点位状态 */
export async function refreshLocationCurrentMerchants(locationId: string): Promise<void> {
  const locations = await getLocationsCollection();
  const occupancies = await getOccupanciesCollection();
  const active = await occupancies
    .find({ locationId, status: 'active' }, { projection: { merchantNumber: 1 } })
    .toArray();
  const currentMerchantNumbers = Array.from(new Set(active.map(o => o.merchantNumber).filter(Boolean)));
  const location = await locations.findOne({ locationId });
  if (!location) return;

  const updates: Record<string, any> = {
    currentMerchantNumbers,
    status: currentMerchantNumbers.length > 0 ? 'active' : 'inactive',
    updatedAt: new Date(),
  };
  if (currentMerchantNumbers.length > 0) {
    updates.closedYear = undefined;
  }
  await locations.updateOne({ _id: location._id }, { $set: updates });
}

/**
 * 同步商户与点位/入驻关系：
 * - 商户位置变化时结束旧点位入驻关系并在新点位建立关系
 * - 商户关闭时结束入驻关系
 * - 自动维护点位当前在点商户
 */
export async function syncMerchantLocation(
  merchant: Partial<Merchant> & Record<string, any>,
  options: { year?: number; semester?: string; source?: string } = {}
): Promise<{ location: LocationPoint; occupancy?: MerchantOccupancy }> {
  const merchantNumber = String(merchant.merchantNumber || '');
  if (!merchantNumber) return { location: undefined as any };

  const locations = await getLocationsCollection();
  const occupancies = await getOccupanciesCollection();
  const year = options.year ?? merchant.openedYear ?? new Date().getFullYear();
  const semester = normalizeMerchantSemester(options.semester);
  const isClosed =
    merchant.lifecycleStatus === 'closed' ||
    merchant.lifecycleStatus === 'archived' ||
    merchant.status === 'inactive';

  if (!merchant.location) {
    await closeMerchantOccupancies(merchantNumber, { year, semester, notes: '商户位置为空' });
    return { location: undefined as any };
  }

  const location = await ensureLocationForMerchant(merchant, { year });
  const now = new Date();

  // 更新商户主体的点位关联
  const merchantCol = (await connectToDatabase()).db.collection('merchants');
  await merchantCol.updateOne(
    { merchantNumber },
    { $set: { locationKey: location.locationKey, locationId: location.locationId, updatedAt: now } }
  );

  // 若商户位置变化，结束旧点位的在点关系
  const activeAtOther = await occupancies
    .find({ merchantNumber, status: 'active', locationId: { $ne: location.locationId } })
    .toArray();
  for (const occ of activeAtOther) {
    await occupancies.updateOne(
      { _id: occ._id },
      { $set: { status: 'ended', endYear: year, endSemester: semester, notes: '商户位置变更', updatedAt: now } }
    );
    await refreshLocationCurrentMerchants(occ.locationId);
  }

  let occupancy = await occupancies.findOne({
    merchantNumber,
    locationId: location.locationId,
    status: 'active',
  });

  if (isClosed) {
    if (occupancy) {
      await occupancies.updateOne(
        { _id: occupancy._id },
        {
          $set: {
            status: 'ended',
            endYear: merchant.closedYear ?? year,
            endSemester: semester,
            merchantName: merchant.name ?? occupancy.merchantName,
            companyName: merchant.companyName ?? occupancy.companyName,
            updatedAt: now,
          },
        }
      );
      await refreshLocationCurrentMerchants(location.locationId);
      occupancy = null as any;
    }
    return { location, occupancy: occupancy || undefined };
  }

  if (!occupancy) {
    const existingSamePeriod = await occupancies.findOne({
      merchantNumber,
      locationId: location.locationId,
      startYear: year,
      startSemester: semester,
    });
    if (existingSamePeriod) {
      await occupancies.updateOne(
        { _id: existingSamePeriod._id },
        {
          $set: {
            status: 'active',
            endYear: undefined,
            endSemester: undefined,
            merchantName: merchant.name ?? existingSamePeriod.merchantName,
            companyName: merchant.companyName ?? existingSamePeriod.companyName,
            updatedAt: now,
          },
        }
      );
      occupancy = { ...existingSamePeriod, status: 'active' };
    } else {
      const doc: MerchantOccupancy = {
        merchantNumber,
        locationId: location.locationId,
        locationKey: location.locationKey,
        startYear: year,
        startSemester: semester,
        status: 'active',
        merchantName: merchant.name || '',
        companyName: merchant.companyName,
        source: options.source ?? 'manual',
        createdAt: now,
        updatedAt: now,
      };
      const result = await occupancies.insertOne(doc);
      occupancy = { ...doc, _id: result.insertedId };
    }
  } else {
    await occupancies.updateOne(
      { _id: occupancy._id },
      {
        $set: {
          merchantName: merchant.name ?? occupancy.merchantName,
          companyName: merchant.companyName ?? occupancy.companyName,
          locationKey: location.locationKey,
          updatedAt: now,
        },
      }
    );
  }

  await refreshLocationCurrentMerchants(location.locationId);
  return { location, occupancy: occupancy || undefined };
}

/** 创建点位 */
export async function createLocation(input: CreateLocationInput): Promise<LocationPoint> {
  const collection = await getLocationsCollection();
  const locationKey = input.locationKey?.trim() || `LOC:${cleanLocationText(input.address)}`;
  const existing = await collection.findOne({ locationKey });
  if (existing) {
    throw new Error(`点位已存在：${existing.name}（${existing.locationId}）`);
  }
  const now = new Date();
  const doc: LocationPoint = {
    locationId: await generateLocationId(),
    locationKey,
    name: input.name,
    address: input.address,
    building: input.building ?? guessBuilding(input.address),
    floor: input.floor,
    room: input.room,
    area: input.area,
    department: input.department,
    pointType: input.pointType,
    status: input.status ?? 'active',
    openedYear: input.openedYear,
    closedYear: input.closedYear,
    currentMerchantNumbers: [],
    notes: input.notes,
    createdAt: now,
    updatedAt: now,
  };
  const result = await collection.insertOne(doc);
  return { ...doc, _id: result.insertedId };
}

async function resolveLocation(idOrKey: string): Promise<LocationPoint | null> {
  const collection = await getLocationsCollection();
  if (ObjectId.isValid(idOrKey)) {
    const byId = await collection.findOne({ _id: new ObjectId(idOrKey) });
    if (byId) return byId;
  }
  return (
    (await collection.findOne({ locationId: idOrKey })) ||
    (await collection.findOne({ locationKey: idOrKey }))
  );
}

/** 更新点位 */
export async function updateLocation(idOrKey: string, input: UpdateLocationInput): Promise<LocationPoint | null> {
  const collection = await getLocationsCollection();
  const existing = await resolveLocation(idOrKey);
  if (!existing) throw new Error('点位不存在');
  const updates: Record<string, any> = { updatedAt: new Date() };
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) updates[key] = value;
  }
  await collection.updateOne({ _id: existing._id }, { $set: updates });
  return await resolveLocation(String(existing._id));
}

/** 关闭点位（软关闭，保留历史） */
export async function closeLocation(idOrKey: string, options: { year?: number } = {}): Promise<LocationPoint | null> {
  const existing = await resolveLocation(idOrKey);
  if (!existing) throw new Error('点位不存在');
  const activeCount = await (await getOccupanciesCollection()).countDocuments({
    locationId: existing.locationId,
    status: 'active',
  });
  if (activeCount > 0) {
    throw new Error('该点位仍有在点商户，不能关闭');
  }
  return await updateLocation(idOrKey, {
    status: 'inactive',
    closedYear: options.year ?? new Date().getFullYear(),
  });
}

/** 查询点位列表（附带当前在点商户与历史记录数） */
export async function getLocations(query: LocationQuery = {}): Promise<Record<string, any>[]> {
  const locations = await getLocationsCollection();
  const occupancies = await getOccupanciesCollection();
  const filter: Record<string, any> = {};
  if (query.status) filter.status = query.status;
  if (query.building) filter.building = query.building;
  if (query.keyword) {
    const regex = new RegExp(String(query.keyword), 'i');
    filter.$or = [{ name: regex }, { address: regex }, { locationId: regex }, { locationKey: regex }];
  }

  const list = await locations.find(filter).sort({ locationId: 1 }).toArray();
  const locationIds = list.map(l => l.locationId);
  const occList = locationIds.length
    ? await occupancies.find({ locationId: { $in: locationIds } }).sort({ startYear: -1, startSemester: 1 }).toArray()
    : [];

  // 用商户主体的规范名称补充显示名（历史入驻名称仍保留在 merchantName 中）
  const { db } = await connectToDatabase();
  const merchantNumbers = Array.from(new Set(occList.map(o => o.merchantNumber).filter(Boolean)));
  const masterList = merchantNumbers.length
    ? await db
        .collection('merchants')
        .find({ merchantNumber: { $in: merchantNumbers } }, { projection: { merchantNumber: 1, name: 1, canonicalName: 1 } })
        .toArray()
    : [];
  const masterNameMap = new Map(masterList.map(m => [m.merchantNumber, m.canonicalName || m.name]));
  const enrichedOccList = occList.map(occ => ({
    ...occ,
    displayName: masterNameMap.get(occ.merchantNumber) || occ.merchantName,
  }));

  const occByLocation = new Map<string, (MerchantOccupancy & { displayName?: string })[]>();
  enrichedOccList.forEach(occ => {
    if (!occByLocation.has(occ.locationId)) occByLocation.set(occ.locationId, []);
    occByLocation.get(occ.locationId)!.push(occ);
  });

  return list.map(location => {
    const history = occByLocation.get(location.locationId) || [];
    return {
      ...location,
      currentMerchants: history.filter(o => o.status === 'active'),
      occupancyHistory: query.withHistory ? history : undefined,
      occupancyCount: history.length,
    };
  });
}

/** 查询单个点位及其入驻历史 */
export async function getLocationDetail(idOrKey: string): Promise<Record<string, any> | null> {
  const location = await resolveLocation(idOrKey);
  if (!location) return null;
  const occupancies = await getOccupanciesCollection();
  const rawHistory = await occupancies
    .find({ locationId: location.locationId })
    .sort({ startYear: -1, startSemester: 1 })
    .toArray();

  const { db } = await connectToDatabase();
  const merchantNumbers = Array.from(new Set(rawHistory.map(o => o.merchantNumber).filter(Boolean)));
  const masterList = merchantNumbers.length
    ? await db
        .collection('merchants')
        .find({ merchantNumber: { $in: merchantNumbers } }, { projection: { merchantNumber: 1, name: 1, canonicalName: 1 } })
        .toArray()
    : [];
  const masterNameMap = new Map(masterList.map(m => [m.merchantNumber, m.canonicalName || m.name]));
  const history = rawHistory.map(occ => ({
    ...occ,
    displayName: masterNameMap.get(occ.merchantNumber) || occ.merchantName,
  }));

  return {
    ...location,
    currentMerchants: history.filter(o => o.status === 'active'),
    occupancyHistory: history,
  };
}

/** 查询某商户的点位入驻历史 */
export async function getMerchantLocationHistory(merchantNumber: string): Promise<MerchantOccupancy[]> {
  const occupancies = await getOccupanciesCollection();
  return occupancies.find({ merchantNumber }).sort({ startYear: 1, startSemester: 1 }).toArray();
}

/** 为指定商户/点位/期间写入入驻关系（供数据导入使用） */
export async function upsertOccupancy(input: UpsertOccupancyInput): Promise<MerchantOccupancy> {
  const occupancies = await getOccupanciesCollection();
  const semester = normalizeMerchantSemester(input.semester);
  const now = new Date();
  const existing = await occupancies.findOne({
    merchantNumber: input.merchantNumber,
    locationId: input.locationId,
    startYear: input.year,
    startSemester: semester,
  });
  if (existing) {
    await occupancies.updateOne(
      { _id: existing._id },
      {
        $set: {
          locationKey: input.locationKey,
          merchantName: input.merchantName,
          companyName: input.companyName,
          status: input.ended ? 'ended' : 'active',
          ...(input.ended ? { endYear: input.year, endSemester: semester } : {}),
          ...(input.source ? { source: input.source } : {}),
          ...(input.notes ? { notes: input.notes } : {}),
          updatedAt: now,
        },
      }
    );
    return { ...existing, status: input.ended ? 'ended' : 'active' };
  }
  const doc: MerchantOccupancy = {
    merchantNumber: input.merchantNumber,
    locationId: input.locationId,
    locationKey: input.locationKey,
    startYear: input.year,
    startSemester: semester,
    ...(input.ended ? { endYear: input.year, endSemester: semester } : {}),
    status: input.ended ? 'ended' : 'active',
    merchantName: input.merchantName,
    companyName: input.companyName,
    source: input.source ?? 'manual',
    notes: input.notes,
    createdAt: now,
    updatedAt: now,
  };
  const result = await occupancies.insertOne(doc);
  return { ...doc, _id: result.insertedId };
}
