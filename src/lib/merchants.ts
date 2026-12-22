import 'server-only';
import { connectToDatabase } from '@/lib/mongodb';
import { ObjectId, Db } from 'mongodb';
import { CreateMerchantInput, Merchant, UpdateMerchantInput } from '@/models/merchant';
import {
  buildLocationKey,
  buildMerchantYearFieldsFromMerchant,
  getMerchantYear,
  getMerchantYears,
  getMerchantYearsCollection,
  mergeMerchantYearView,
  normalizeMerchantSemester,
  upsertMerchantYear,
} from '@/lib/merchant-years';
import { syncMerchantLocation } from '@/lib/locations';

// 当前默认评估年度：优先取进行中/草稿批次的最新年度；没有未结束批次时回退当前自然年
export async function getDefaultEvaluationYear(): Promise<number> {
  try {
    const { db } = await connectToDatabase();
    const latest = await db
      .collection('evaluation_batches')
      .find({ status: { $in: ['active', 'draft'] } }, { projection: { year: 1 } })
      .sort({ year: -1 })
      .limit(1)
      .next();
    if (latest && typeof (latest as any).year === 'number') {
      return (latest as any).year;
    }
  } catch (error) {
    console.error('获取默认评估年度失败:', error);
  }
  return new Date().getFullYear();
}

// 检查是否在客户端环境
if (typeof window !== 'undefined') {
  // 商户模块被客户端导入，这是不允许的
  throw new Error('Merchants module should not be imported on client side');
}

// 获取商户集合
export async function getMerchantsCollection() {
  const { db } = await connectToDatabase();
  return db.collection<Merchant>('merchants');
}

/**
 * 获取所有商户列表
 * @returns {Promise<Merchant[]>} 返回所有商户的数组，按创建时间倒序排列
 * @throws {Error} 当数据库操作失败时抛出错误
 */
export async function getAllMerchants(year?: number, semester?: string): Promise<Merchant[]> {
  try {
    if (year !== undefined) {
      const yearly = await getMerchantsByYear(year, semester);
      return yearly as unknown as Merchant[];
    }
    const { db } = await connectToDatabase();
    const collection = db.collection<Merchant>('merchants');
    
    // 获取所有商户（含历史已关闭商户，永不物理删除），按创建时间倒序排列
    const merchants = await collection.find({}).sort({ createdAt: -1 }).toArray();
    
    return merchants;
  } catch (error) {
    // 获取商户列表时发生错误
    throw new Error('Failed to fetch merchants');
  }
}

/** 按年度+学期名册获取商户（该学期在册/停业商户，历史快照不会混入其他学期） */
export async function getMerchantsByYear(year: number, semesterInput?: string): Promise<Record<string, any>[]> {
  const semester = normalizeMerchantSemester(semesterInput);
  const snapshots = await getMerchantYears({ year, semester });
  if (snapshots.length === 0) return [];

  const { db } = await connectToDatabase();
  const masters = await db
    .collection<Merchant>('merchants')
    .find({ merchantNumber: { $in: snapshots.map(s => s.merchantNumber) } })
    .toArray();
  const masterMap = new Map(masters.map(m => [m.merchantNumber, m]));
  return snapshots
    .map(snapshot => mergeMerchantYearView(snapshot, masterMap.get(snapshot.merchantNumber)))
    .sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
}

/** 获取某商户的年度历史快照 */
export async function getMerchantYearHistoryViews(merchantNumber: string): Promise<Record<string, any>[]> {
  const snapshots = await getMerchantYears({ merchantNumber });
  return snapshots.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return (a.semester || 'spring') === 'spring' ? -1 : 1;
  });
}

// 根据ID获取商户
/**
 * 根据ID获取单个商户信息
 * @param {string} id - 商户的ObjectId字符串
 * @returns {Promise<Merchant | null>} 返回商户对象，如果不存在则返回null
 * @throws {Error} 当ID格式无效或数据库操作失败时抛出错误
 */
export async function getMerchantById(id: string) {
  const collection = await getMerchantsCollection();
  return collection.findOne({ _id: new ObjectId(id) });
}

// 生成商户编号
/**
 * 生成唯一的商户编号
 * 格式：M + 年份后两位 + 月份 + 4位序号（如：M240100001）
 * @returns {Promise<string>} 返回生成的商户编号
 * @throws {Error} 当数据库操作失败时抛出错误
 */
async function generateMerchantNumber() {
  const collection = await getMerchantsCollection();
  
  // 获取当前年月
  const now = new Date();
  const year = now.getFullYear().toString().slice(2); // 取年份后两位
  const month = (now.getMonth() + 1).toString().padStart(2, '0'); // 月份补零
  const prefix = `M${year}${month}`;
  
  // 查找当前年月的最大编号
  const latestMerchant = await collection
    .find({ merchantNumber: new RegExp(`^${prefix}`) })
    .sort({ merchantNumber: -1 })
    .limit(1)
    .toArray();
  
  let sequenceNumber = 1;
  if (latestMerchant.length > 0) {
    // 提取序列号部分并加1
    const latestNumber = latestMerchant[0].merchantNumber;
    const latestSequence = parseInt(latestNumber.slice(prefix.length));
    sequenceNumber = latestSequence + 1;
  }
  
  // 生成新编号，序列号部分固定4位
  return `${prefix}${sequenceNumber.toString().padStart(4, '0')}`;
}

// 创建商户
/**
 * 创建新商户
 * @param {CreateMerchantInput} data - 商户创建数据
 * @returns {Promise<Merchant>} 返回创建的商户对象
 * @throws {Error} 当数据验证失败或数据库操作失败时抛出错误
 */
export async function createMerchant(
  data: CreateMerchantInput,
  options: { year?: number; semester?: string; source?: string } = {}
) {
  const collection = await getMerchantsCollection();
  
  // 生成商户编号
  const merchantNumber = data.merchantNumber || await generateMerchantNumber();
  const year = options.year ?? await getDefaultEvaluationYear();
  const semester = normalizeMerchantSemester(options.semester);
  
  // 创建商户主体记录（只增不删）
  const now = new Date();
  const newMerchant: Merchant = {
    ...data,
    merchantNumber,
    status: data.status || 'active',
    lifecycleStatus: 'active',
    openedYear: data.openedYear ?? year,
    locationKey: buildLocationKey(data.location, data.locationKey),
    createdAt: now,
    updatedAt: now,
    evaluations: [],
    _id: new ObjectId()
  };
  
  // 插入主体
  await collection.insertOne(newMerchant);

  // 关联点位库并建立在点入驻关系
  try {
    const synced = await syncMerchantLocation(newMerchant, {
      year,
      semester,
      source: options.source ?? 'manual',
    });
    if (synced.location) {
      newMerchant.locationKey = synced.location.locationKey;
      newMerchant.locationId = synced.location.locationId;
    }
  } catch (error) {
    console.error('同步商户点位关系失败:', error);
  }

  // 写入该年度的商户快照（年度名册）
  await upsertMerchantYear(
    merchantNumber,
    buildMerchantYearFieldsFromMerchant(newMerchant, {
      year,
      semester,
      source: options.source ?? 'manual',
      annualStatus: data.status === 'inactive' ? 'closed' : 'active',
    })
  );
  return newMerchant;
}

// 更新商户
/**
 * 更新商户信息
 * @param {string} id - 商户的ObjectId字符串
 * @param {UpdateMerchantInput} data - 要更新的商户数据
 * @returns {Promise<Merchant>} 返回更新后的商户对象
 * @throws {Error} 当商户不存在或数据库操作失败时抛出错误
 */
export async function updateMerchant(
  id: string,
  data: UpdateMerchantInput,
  options: { year?: number; semester?: string } = {}
) {
  const collection = await getMerchantsCollection();
  const existing = await getMerchantById(id);
  if (!existing) {
    throw new Error('商户不存在');
  }
  
  // 更新商户主体记录
  const updatedAt = new Date();
  // 只允许更新主体档案字段，过滤掉空值与未知字段（如 year）
  const allowedUpdateFields: Array<keyof UpdateMerchantInput> = [
    'merchantNumber', 'primaryCategory', 'secondaryCategory', 'foodInvolvement',
    'businessScope', 'name', 'shortName', 'location', 'locationKey', 'businessHours',
    'area', 'companyName', 'license', 'department', 'phone', 'rating', 'evaluationDate',
    'status', 'lifecycleStatus', 'openedYear', 'closedYear', 'closedReason', 'locationId',
    'canonicalName', 'aliases', 'notes',
  ];
  const filteredData: UpdateMerchantInput = {};
  for (const key of allowedUpdateFields) {
    const value = (data as any)[key];
    if (key === 'foodInvolvement') {
      // 如果 foodInvolvement 是 undefined 或 null，则设为空字符串，否则取其值
      filteredData.foodInvolvement = value === undefined || value === null ? '' : String(value);
    } else if (value !== undefined && value !== '') {
      (filteredData as any)[key] = value;
    }
  }
  if (filteredData.location && !filteredData.locationKey) {
    filteredData.locationKey = buildLocationKey(filteredData.location);
  }
  if (filteredData.status === 'inactive') {
    filteredData.lifecycleStatus = 'closed';
  } else if (filteredData.status === 'active' && existing.lifecycleStatus !== 'archived') {
    filteredData.lifecycleStatus = 'active';
  }

  const result = await collection.updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        ...filteredData,
        updatedAt
      }
    }
  );
  
  if (result.matchedCount === 0) {
    throw new Error('商户不存在或未更新');
  }
  
  const updated = await getMerchantById(id);
  if (!updated) throw new Error('商户不存在或未更新');

  // 同步更新指定年度+学期（默认为当前评估年度春季）的商户快照；已锁定的历史学期不会被覆盖
  const year = options.year ?? await getDefaultEvaluationYear();
  const semester = normalizeMerchantSemester(options.semester);

  // 位置/状态变化时同步点位库与入驻关系
  try {
    const synced = await syncMerchantLocation(updated, {
      year,
      semester,
      source: 'manual-update',
    });
    if (synced.location) {
      updated.locationKey = synced.location.locationKey;
      updated.locationId = synced.location.locationId;
    }
  } catch (error) {
    console.error('同步商户点位关系失败:', error);
  }

  const yearSnapshot = await getMerchantYear(updated.merchantNumber, year, semester);
  if (yearSnapshot) {
    const fields = buildMerchantYearFieldsFromMerchant(updated, {
      year,
      semester,
      source: 'manual-update',
      annualStatus:
        updated.status === 'inactive'
          ? 'closed'
          : yearSnapshot.annualStatus === 'pending'
            ? 'pending'
            : 'active',
    });
    await upsertMerchantYear(updated.merchantNumber, fields);
  }

  return updated;
}

// 关闭商户（软删除：主体与历史年度记录永久保留，不物理删除）
/**
 * 关闭商户：标记生命周期为 closed，并结束当前/指定年度的在册状态
 * @param {string} id - 商户的ObjectId字符串
 * @param {{ year?: number; reason?: string }} options - 关闭年度与原因
 */
export async function deleteMerchant(id: string, options: { year?: number; semester?: string; reason?: string } = {}) {
  const collection = await getMerchantsCollection();
  const existing = await getMerchantById(id);
  if (!existing) {
    throw new Error('商户不存在');
  }

  const closedYear = options.year ?? await getDefaultEvaluationYear();
  const updatedAt = new Date();
  const result = await collection.updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        lifecycleStatus: 'closed',
        status: 'inactive',
        closedYear,
        ...(options.reason ? { closedReason: options.reason } : {}),
        updatedAt,
      },
    }
  );

  if (result.matchedCount === 0) {
    throw new Error('商户不存在');
  }

  // 结束该学期在册状态（已锁定的历史学期快照保持不变）
  const semester = normalizeMerchantSemester(options.semester);
  const yearSnapshot = await getMerchantYear(existing.merchantNumber, closedYear, semester);
  if (yearSnapshot && !yearSnapshot.snapshotLocked) {
    const yearsCol = await getMerchantYearsCollection();
    await yearsCol.updateOne(
      { _id: yearSnapshot._id },
      { $set: { annualStatus: 'closed', updatedAt: new Date() } }
    );
  }

  // 结束点位入驻关系并刷新点位状态
  try {
    await syncMerchantLocation(
      {
        ...existing,
        status: 'inactive',
        lifecycleStatus: 'closed',
        closedYear,
        ...(options.reason ? { closedReason: options.reason } : {}),
      },
      { year: closedYear, semester, source: 'manual-close' }
    );
  } catch (error) {
    console.error('关闭商户点位关系失败:', error);
  }

  return {
    success: true,
    message: `商户已关闭（${closedYear} 年度），历史年度记录已保留`,
    closedYear,
  };
}

// 明确的语义别名
export const closeMerchant = deleteMerchant;

// 根据状态获取商户
export async function getMerchantsByStatus(status: 'active' | 'inactive' | 'pending') {
  const collection = await getMerchantsCollection();
  return collection.find({ status }).sort({ createdAt: -1 }).toArray();
}

// 搜索商户
export async function searchMerchants(query: string) {
  const collection = await getMerchantsCollection();
  
  // 构建搜索条件
  const searchRegex = new RegExp(query, 'i');
  const searchQuery = {
    $or: [
      { name: searchRegex },
      { merchantNumber: searchRegex },
      { companyName: searchRegex },
      { contactPerson: searchRegex },
      { phone: searchRegex },
      { email: searchRegex },
      { address: searchRegex }
    ]
  };
  
  return collection.find(searchQuery).sort({ createdAt: -1 }).toArray();
}