// MongoDB连接测试脚本
const { MongoClient } = require('mongodb');

// 连接URL
const url = 'mongodb://localhost:27017';

// 数据库名称
const dbName = 'test';

async function main() {
  console.log('开始连接MongoDB...');
  
  // 创建新的MongoClient实例
  const client = new MongoClient(url);
  
  try {
    // 连接到MongoDB服务器
    await client.connect();
    console.log('成功连接到MongoDB服务器');
    
    // 获取数据库引用
    const db = client.db(dbName);
    
    // 获取集合引用
    const collection = db.collection('documents');
    
    // 插入一个测试文档
    const insertResult = await collection.insertOne({ name: '测试文档', createdAt: new Date() });
    console.log('插入的文档ID:', insertResult.insertedId);
    
    // 查询文档
    const findResult = await collection.find({}).toArray();
    console.log('查询结果:', findResult);
    
    console.log('MongoDB连接测试成功!');
  } catch (err) {
    console.error('连接MongoDB时出错:', err);
  } finally {
    // 关闭连接
    await client.close();
    console.log('MongoDB连接已关闭');
  }
}

// 运行测试
main().catch(console.error);

/*
使用方法:
1. 确保已安装MongoDB并启动服务
2. 安装mongodb驱动: npm install mongodb
3. 运行此脚本: node mongodb-test.js
*/