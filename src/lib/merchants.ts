import { Db, ObjectId } from 'mongodb';
import { Merchant, CreateMerchantInput, UpdateMerchantInput } from '@/models/merchant';

// 延迟加载服务器端模块的函数
function getServerModules() {
  if (typeof window !== 'undefined') {
    throw new Error('这些函数只能在服务器端使用');
  }
  
  // 仅在服务器端导入这些模块
  // @ts-ignore - 这些模块只在服务器端使用
  const clientPromise = require('./mongodb').default;
  
  return { clientPromise };
}

// 获取数据库实例
export async function getDatabase(): Promise<Db> {
  try {
    const { clientPromise } = getServerModules();
    const client = await clientPromise;
    return client.db('merchant_evaluation');
  } catch (error) {
    console.error('getDatabase 只能在服务器端使用', error);
    throw new Error('getDatabase 只能在服务器端使用');
  }
}

// 获取商户集合
export async function getMerchantsCollection() {
  const db = await getDatabase();
  return db.collection<Merchant>('merchants');
}

// 获取所有商户
export async function getAllMerchants() {
  const collection = await getMerchantsCollection();
  return collection.find({}).sort({ createdAt: -1 }).toArray();
}

// 根据ID获取商户
export async function getMerchantById(id: string) {
  const collection = await getMerchantsCollection();
  return collection.findOne({ _id: new ObjectId(id) } as any);
}

// 创建新商户
export async function createMerchant(merchantData: CreateMerchantInput) {
  const collection = await getMerchantsCollection();
  
  const now = new Date();
  const newMerchant: Merchant = {
    ...merchantData,
    createdAt: now,
    updatedAt: now
  };
  
  const result = await collection.insertOne(newMerchant as any);
  return {
    ...newMerchant,
    _id: result.insertedId.toString()
  };
}

// 更新商户信息
export async function updateMerchant(id: string, updateData: UpdateMerchantInput) {
  const collection = await getMerchantsCollection();
  
  const updatedMerchant = {
    ...updateData,
    updatedAt: new Date()
  };
  
  await collection.updateOne(
    { _id: new ObjectId(id) } as any,
    { $set: updatedMerchant }
  );
  
  return getMerchantById(id);
}

// 删除商户
export async function deleteMerchant(id: string) {
  const collection = await getMerchantsCollection();
  return collection.deleteOne({ _id: new ObjectId(id) } as any);
}

// 根据状态筛选商户
export async function getMerchantsByStatus(status: 'active' | 'inactive' | 'pending') {
  const collection = await getMerchantsCollection();
  return collection.find({ status }).toArray();
}

// 搜索商户
export async function searchMerchants(query: string) {
  const collection = await getMerchantsCollection();
  return collection.find({
    $or: [
      { name: { $regex: query, $options: 'i' } },
      { category: { $regex: query, $options: 'i' } },
      { address: { $regex: query, $options: 'i' } },
      { contactPerson: { $regex: query, $options: 'i' } }
    ]
  }).toArray();
}