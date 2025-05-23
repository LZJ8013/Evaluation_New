import { MongoClient } from 'mongodb';

if (!process.env.MONGODB_USER || !process.env.MONGODB_PASSWORD) {
  throw new Error('请在.env.local文件中设置MONGODB_USER和MONGODB_PASSWORD环境变量');
}

// 手动构建连接字符串，替换环境变量
const uri = process.env.MONGODB_URI
  ? process.env.MONGODB_URI.replace('${MONGODB_USER}', process.env.MONGODB_USER)
    .replace('${MONGODB_PASSWORD}', process.env.MONGODB_PASSWORD)
  : '';

if (!uri) {
  throw new Error('请添加MongoDB连接字符串到.env.local文件');
}


let client;
let clientPromise: Promise<MongoClient>;

// 添加调试日志
console.log(`MongoDB连接环境: ${process.env.NODE_ENV}`);

// 检查是否在构建过程中
const isNextBuild = process.env.NEXT_PHASE === 'phase-production-build';

// 使用单例模式，无论在开发环境还是生产环境
let globalWithMongo = global as typeof globalThis & {
  _mongoClientPromise?: Promise<MongoClient>;
};

// 如果是构建过程，创建一个模拟的客户端
if (isNextBuild) {
  console.log('构建环境: 跳过MongoDB连接');
  // 创建一个模拟的客户端，避免在构建时连接到实际的MongoDB
  const mockClient = {
    db: () => ({
      databaseName: 'mock_db',
      listCollections: () => ({ toArray: () => Promise.resolve([]) }),
      collection: () => ({
        find: () => ({ toArray: () => Promise.resolve([]) }),
        findOne: () => Promise.resolve(null),
        insertOne: () => Promise.resolve({ insertedId: 'mock_id' }),
        updateOne: () => Promise.resolve({ modifiedCount: 1 }),
        deleteOne: () => Promise.resolve({ deletedCount: 1 })
      })
    })
  } as unknown as MongoClient;
  
  clientPromise = Promise.resolve(mockClient);
} else if (!globalWithMongo._mongoClientPromise) {
  console.log(`${process.env.NODE_ENV}环境: 创建新的MongoDB连接`);
  client = new MongoClient(uri);
  globalWithMongo._mongoClientPromise = client.connect()
    .then(client => {
      console.log(`${process.env.NODE_ENV}环境: MongoDB连接成功`);
      return client;
    })
    .catch(err => {
      console.error(`${process.env.NODE_ENV}环境: MongoDB连接失败:`, err);
      throw err;
    });
  
  clientPromise = globalWithMongo._mongoClientPromise;
} else {
  console.log(`${process.env.NODE_ENV}环境: 使用现有的MongoDB连接`);
  clientPromise = globalWithMongo._mongoClientPromise;
}

// 导出一个可以在整个应用中重用的MongoClient Promise
export default clientPromise;