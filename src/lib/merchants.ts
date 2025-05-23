import { Db, ObjectId } from 'mongodb';
import { Merchant, CreateMerchantInput, UpdateMerchantInput } from '@/models/merchant';
import clientPromise from './mongodb';

// 获取数据库实例
export async function getDatabase(): Promise<Db> {
  try {
    if (typeof window !== 'undefined') {
      throw new Error('getDatabase 只能在服务器端使用');
    }
    const client = await clientPromise;
    return client.db(process.env.MONGODB_DB || 'merchant_evaluation');
  } catch (error) {
    console.error('获取数据库连接失败:', error);
    throw new Error(`数据库连接失败: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// 获取商户集合
export async function getMerchantsCollection() {
  const db = await getDatabase();
  return db.collection<Merchant>('merchants');
}

// 获取所有商户
export async function getAllMerchants() {
  try {
    console.log('尝试获取商户集合...');
    const collection = await getMerchantsCollection();
    console.log('成功获取商户集合。');
    console.log('尝试查询所有商户...');
    const merchants = await collection.find({}).sort({ createdAt: -1 }).toArray();
    console.log(`成功获取 ${merchants.length} 个商户。`);
    return merchants;
  } catch (error) {
    console.error('getAllMerchants 内部错误:', error);
    throw error; // 重新抛出错误以便上层捕获
  }
}

// 根据ID获取商户
export async function getMerchantById(id: string) {
  const collection = await getMerchantsCollection();
  return collection.findOne({ _id: new ObjectId(id) } as any);
}

// 生成商户专用编号
async function generateMerchantId() {
  const collection = await getMerchantsCollection();
  const currentDate = new Date();
  const year = currentDate.getFullYear().toString().slice(2); // 获取年份后两位
  const month = (currentDate.getMonth() + 1).toString().padStart(2, '0'); // 获取月份，补齐两位
  
  // 获取当前最大编号
  const latestMerchant = await collection.find({
    merchantId: { $regex: `^M${year}${month}` }
  }).sort({ merchantId: -1 }).limit(1).toArray();
  
  let sequence = 1;
  if (latestMerchant.length > 0 && latestMerchant[0].merchantId) {
    // 从最新的商户编号中提取序列号并加1
    const lastSequence = parseInt(latestMerchant[0].merchantId.slice(5), 10);
    if (!isNaN(lastSequence)) {
      sequence = lastSequence + 1;
    }
  }
  
  // 生成新的商户编号：M + 年份(2位) + 月份(2位) + 序列号(3位)
  return `M${year}${month}${sequence.toString().padStart(3, '0')}`;
}

// 创建新商户
export async function createMerchant(merchantData: CreateMerchantInput) {
  const collection = await getMerchantsCollection();
  
  // 如果没有提供商户编号，则自动生成
  if (!merchantData.merchantId) {
    merchantData.merchantId = await generateMerchantId();
  }
  
  const now = new Date();
  const newMerchant: Merchant = {
    ...merchantData,
    merchantId: merchantData.merchantId, // 确保商户编号被包含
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