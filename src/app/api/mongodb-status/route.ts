import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

// 确保在Node.js环境中运行，而不是Edge Runtime
export const runtime = 'nodejs';

// 禁用缓存，确保每次请求都获取最新状态
export const dynamic = 'force-dynamic';

/**
 * MongoDB连接状态API
 * 用于检查MongoDB连接是否正常
 */
export async function GET() {
  try {
    console.log('开始检查MongoDB连接状态...');
    
    // 添加超时处理
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('MongoDB连接超时')), 10000);
    });
    
    // 尝试连接MongoDB
    const clientPromiseWithTimeout = Promise.race([
      clientPromise,
      timeoutPromise
    ]) as Promise<any>;
    
    const client = await clientPromiseWithTimeout;
    console.log('MongoDB客户端连接成功');
    
    // 获取数据库信息
    const db = client.db(process.env.MONGODB_DB || 'merchant_evaluation');
    const dbName = db.databaseName;
    console.log(`连接到数据库: ${dbName}`);
    
    // 获取集合列表
    const collections = await db.listCollections().toArray();
    const collectionNames = collections.map(c => c.name);
    console.log(`数据库集合: ${collectionNames.join(', ')}`);
    
    // 返回连接状态和数据库信息
    return NextResponse.json({
      status: 'success',
      message: 'MongoDB连接正常',
      database: dbName,
      collections: collectionNames,
      connectionInfo: {
        uri: process.env.MONGODB_URI ? `${process.env.MONGODB_URI.substring(0, 20)}...` : 'undefined',
        nodeEnv: process.env.NODE_ENV || 'undefined',
        vercelEnv: process.env.VERCEL_ENV || 'undefined'
      }
    });
  } catch (error: any) {
    console.error('MongoDB连接失败:', error);
    
    // 构建详细的错误信息
    let errorDetails = {
      message: error.message || '未知错误',
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      code: error.code,
      name: error.name
    };
    
    // 返回错误信息
    return NextResponse.json({
      status: 'error',
      message: 'MongoDB连接失败',
      error: errorDetails,
      help: {
        checkEnv: '请检查.env.local文件中的MONGODB_URI环境变量',
        checkAtlas: '请确保MongoDB Atlas中的IP白名单包含0.0.0.0/0',
        checkNetwork: '请检查网络连接是否正常',
        connectionString: process.env.MONGODB_URI ? `${process.env.MONGODB_URI.substring(0, 20)}...` : 'undefined'
      }
    }, { status: 500 });
  }
}