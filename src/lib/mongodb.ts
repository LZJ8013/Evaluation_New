import { MongoClient } from 'mongodb';

declare global {
  var _mongoClientPromise: Promise<MongoClient>;
}

let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === 'development') {
  // 在开发环境中，使用全局变量以避免热重载时重复连接
  if (!global._mongoClientPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error('请在环境变量中设置MONGODB_URI');
    }
    
    const client = new MongoClient(uri);
    global._mongoClientPromise = client.connect();
  }
  clientPromise = global._mongoClientPromise;
} else {
  // 在生产环境中，直接创建连接
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('请在环境变量中设置MONGODB_URI');
  }
  
  const client = new MongoClient(uri);
  clientPromise = client.connect();
}

// 连接到数据库的函数
export async function connectToDatabase() {
  try {
    const client = await clientPromise;
    if (!client) {
      throw new Error('MongoDB client is undefined');
    }
    const dbName = process.env.MONGODB_DB || 'campus_evaluation';
    const db = client.db(dbName);
    if (!db) {
      throw new Error('Database connection failed');
    }
    return { client, db };
  } catch (error) {
    console.error('Database connection error:', error);
    throw error;
  }
}

export default clientPromise;