// 移除server-only导入，改为使用环境检测

declare global {
  var _mongoClientPromise: Promise<any>;
}

// 创建一个模拟的MongoDB客户端，用于客户端环境
const createMockClient = () => {
  console.warn('在客户端环境中使用了模拟的MongoDB客户端');
  return {
    connect: () => Promise.resolve({}),
    db: () => ({
      collection: () => ({
        findOne: () => Promise.resolve(null),
        find: () => ({
          toArray: () => Promise.resolve([])
        }),
        insertOne: () => Promise.resolve({ insertedId: 'mock-id' }),
        updateOne: () => Promise.resolve({ modifiedCount: 0 }),
        deleteOne: () => Promise.resolve({ deletedCount: 0 })
      }),
      listCollections: () => ({
        toArray: () => Promise.resolve([])
      })
    }),
    close: () => Promise.resolve()
  };
};

// 检查是否在客户端环境中
const isClient = typeof window !== 'undefined';

// 声明全局变量以缓存MongoDB客户端连接
let clientPromise: Promise<any>;

// 如果在客户端环境中，使用模拟客户端
if (isClient) {
  console.log('在客户端环境中使用模拟MongoDB客户端');
  clientPromise = Promise.resolve(createMockClient());
} else {
  // 在服务器端环境中，使用真实的MongoDB客户端
  console.log('在服务器端环境中使用真实MongoDB客户端');
  
  // 动态导入MongoDB客户端，确保它只在服务器端被导入
  const { MongoClient } = require('mongodb');
  
  // 获取MongoDB连接URI
  const uri = process.env.MONGODB_URI || '';
  if (!uri) {
    throw new Error('请在环境变量中设置MONGODB_URI');
  }
  
  // 设置MongoDB客户端选项
  const options = {
    serverSelectionTimeoutMS: 5000, // 服务器选择超时
    connectTimeoutMS: 10000, // 连接超时
    socketTimeoutMS: 45000, // Socket超时
    maxPoolSize: 10, // 连接池最大连接数
    retryWrites: true, // 启用重试写入
    w: 'majority' // 写入关注级别
  };
  
  // 创建MongoDB客户端实例
  let client: any;
  
  if (!global._mongoClientPromise) {
    client = new MongoClient(uri, options);
    global._mongoClientPromise = client.connect();
  }
  
  clientPromise = global._mongoClientPromise;
}

// 导出MongoDB客户端连接Promise
export default clientPromise;