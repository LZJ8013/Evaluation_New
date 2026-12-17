import { MongoClient } from 'mongodb';

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

// 懒加载连接：只在真正处理请求时读取环境变量并建立连接，
// 避免构建阶段（未配置 MONGODB_URI）导入本模块即报错
export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('请在环境变量中设置MONGODB_URI');
  }

  if (!global._mongoClientPromise) {
    global._mongoClientPromise = new MongoClient(uri).connect();
  }

  try {
    const client = await global._mongoClientPromise;
    const dbName = process.env.MONGODB_DB || 'campus_evaluation';
    return { client, db: client.db(dbName) };
  } catch (error) {
    // 连接失败时重置，便于下次请求重试
    global._mongoClientPromise = undefined;
    console.error('Database connection error:', error);
    throw error;
  }
}
