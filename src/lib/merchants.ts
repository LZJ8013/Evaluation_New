import 'server-only';
import { connectToDatabase } from '@/lib/mongodb';
import { ObjectId, Db } from 'mongodb';
import { CreateMerchantInput, Merchant, UpdateMerchantInput } from '@/models/merchant';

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
export async function getAllMerchants(): Promise<Merchant[]> {
  try {
    const { db } = await connectToDatabase();
    const collection = db.collection<Merchant>('merchants');
    
    // 获取所有商户，按创建时间倒序排列
    const merchants = await collection.find({}).sort({ createdAt: -1 }).toArray();
    
    return merchants;
  } catch (error) {
    // 获取商户列表时发生错误
    throw new Error('Failed to fetch merchants');
  }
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
export async function createMerchant(data: CreateMerchantInput) {
  const collection = await getMerchantsCollection();
  
  // 生成商户编号
  const merchantNumber = await generateMerchantNumber();
  
  // 创建商户记录
  const now = new Date();
  const newMerchant: Merchant = {
    ...data,
    merchantNumber: data.merchantNumber || merchantNumber, // 如果没有提供merchantNumber，使用生成的编号
    createdAt: now,
    updatedAt: now,
    evaluations: [],
    _id: new ObjectId()
  };
  
  // 插入数据库
  await collection.insertOne(newMerchant);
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
export async function updateMerchant(id: string, data: UpdateMerchantInput) {
  const collection = await getMerchantsCollection();
  
  // 更新商户记录
  const updatedAt = new Date();
  // 过滤掉空值字段 (允许 foodInvolvement 为空字符串)
const filteredData: UpdateMerchantInput = {};
for (const [key, value] of Object.entries(data)) {
  if (key === 'foodInvolvement') {
    // 如果 foodInvolvement 是 undefined 或 null，则设为空字符串，否则取其值
    filteredData.foodInvolvement = value === undefined || value === null ? '' : String(value);
  } else if (value !== undefined && value !== '') {
    (filteredData as any)[key] = value;
  }
}


console.log(`[updateMerchant] Original data for ID ${id}:`, JSON.stringify(data, null, 2));
console.log(`[updateMerchant] Filtered data for ID ${id}:`, JSON.stringify(filteredData, null, 2));
const result = await collection.updateOne(
  { _id: new ObjectId(id) },
  {
    $set: {
      ...filteredData,
      updatedAt
    }
  }
);
  
  if (result.modifiedCount === 0) {
    throw new Error('商户不存在或未更新');
  }
  
  return getMerchantById(id);
}

// 删除商户
/**
 * 删除商户
 * @param {string} id - 商户的ObjectId字符串
 * @returns {Promise<boolean>} 删除成功返回true，失败返回false
 * @throws {Error} 当数据库操作失败时抛出错误
 */
export async function deleteMerchant(id: string) {
  const collection = await getMerchantsCollection();
  const result = await collection.deleteOne({ _id: new ObjectId(id) });
  
  if (result.deletedCount === 0) {
    throw new Error('商户不存在或删除失败');
  }
  
  return { success: true, message: '商户已成功删除' };
}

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