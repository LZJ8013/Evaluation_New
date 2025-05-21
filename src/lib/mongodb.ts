import { MongoClient } from 'mongodb';

if (!process.env.MONGODB_URI) {
  throw new Error('请添加MongoDB连接字符串到.env.local文件');
}

const uri = process.env.MONGODB_URI;
// 添加更多连接选项以提高稳定性
const options = {
  // 增加连接超时时间
  connectTimeoutMS: 30000,
  // 增加socket超时时间
  socketTimeoutMS: 45000,
  // 启用重试写入
  retryWrites: true,
  // 启用自动重连
  autoReconnect: true,
  // 设置最大重连尝试次数
  maxPoolSize: 10,
  // 设置最小连接池大小
  minPoolSize: 1,
};

let client;
let clientPromise: Promise<MongoClient>;

// 添加调试日志
console.log(`MongoDB连接环境: ${process.env.NODE_ENV}`);

if (process.env.NODE_ENV === 'development') {
  // 在开发模式下使用全局变量，这样热重载不会每次都创建新的连接
  let globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>;
  };

  if (!globalWithMongo._mongoClientPromise) {
    console.log('开发环境: 创建新的MongoDB连接');
    client = new MongoClient(uri, options);
    globalWithMongo._mongoClientPromise = client.connect()
      .then(client => {
        console.log('开发环境: MongoDB连接成功');
        return client;
      })
      .catch(err => {
        console.error('开发环境: MongoDB连接失败:', err);
        throw err;
      });
  } else {
    console.log('开发环境: 使用现有的MongoDB连接');
  }
  clientPromise = globalWithMongo._mongoClientPromise;
} else {
  // 在生产环境中，为每个请求创建新的连接
  console.log('生产环境: 创建新的MongoDB连接');
  client = new MongoClient(uri, options);
  clientPromise = client.connect()
    .then(client => {
      console.log('生产环境: MongoDB连接成功');
      return client;
    })
    .catch(err => {
      console.error('生产环境: MongoDB连接失败:', err);
      throw err;
    });
}

// 导出一个可以在整个应用中重用的MongoClient Promise
export default clientPromise;