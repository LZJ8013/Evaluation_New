import { NextResponse } from 'next/server';

// 延迟加载服务器端模块的函数
function getServerModules() {
  if (typeof window !== 'undefined') {
    throw new Error('这些函数只能在服务器端使用');
  }
  
  // 仅在服务器端导入这些模块
  // @ts-ignore - 这些模块只在服务器端使用
  const clientPromise = require('@/lib/mongodb').default;
  
  return { clientPromise };
}

// 直接定义API路由配置，确保在Node.js环境中运行
export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 尝试连接到MongoDB
    const { clientPromise } = getServerModules();
    const client = await clientPromise;
    const db = client.db("merchant_evaluation");
    
    // 获取所有集合
    const collections = await db.listCollections().toArray();
    const collectionNames = collections.map((c: { name: string }) => c.name);
    
    // 返回成功状态和数据库信息
    return NextResponse.json({ 
      status: 'connected',
      database: 'merchant_evaluation',
      collections: collectionNames,
      message: '成功连接到MongoDB Atlas!' 
    });
    
  } catch (error) {
    console.error('MongoDB连接错误:', error);
    return NextResponse.json(
      { 
        status: 'error', 
        message: '无法连接到MongoDB Atlas', 
        error: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}