import dns from 'node:dns';
import { MongoClient } from 'mongodb';

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

// 可选：通过环境变量指定 DNS 服务器，避免部分网络环境下 MongoDB SRV 解析超时
// 例如 MONGODB_DNS_SERVERS=223.5.5.5,119.29.29.29
const dnsServers = process.env.MONGODB_DNS_SERVERS
  ?.split(',')
  .map(s => s.trim())
  .filter(Boolean);
if (dnsServers && dnsServers.length > 0) {
  try {
    dns.setServers(dnsServers);
  } catch (error) {
    console.warn('设置 MongoDB DNS 服务器失败:', error);
  }
}

// 懒加载连接：只在真正处理请求时读取环境变量并建立连接，
// 避免构建阶段（未配置 MONGODB_URI）导入本模块即报错
export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('请在环境变量中设置MONGODB_URI');
  }

  if (!global._mongoClientPromise) {
    const client = new MongoClient(uri, {
      // 家庭网络经 Tailscale 访问服务器时延迟较高，放宽超时避免偶发“获取评价批次失败”
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
      socketTimeoutMS: 60000,
      maxPoolSize: 20,
      family: 4,
    });
    global._mongoClientPromise = client.connect().catch(error => {
      // 连接失败时重置，便于下次请求重试
      global._mongoClientPromise = undefined;
      throw error;
    });
  }

  try {
    const client = await global._mongoClientPromise;
    const dbName = process.env.MONGODB_DB || 'campus_evaluation';
    return { client, db: client.db(dbName) };
  } catch (error) {
    global._mongoClientPromise = undefined;
    console.error('Database connection error:', error);
    throw error;
  }
}
