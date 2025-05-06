import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

export async function GET() {
  try {
    // 尝试连接到MongoDB
    const client = await clientPromise;
    const db = client.db("merchant_evaluation");
    
    // 获取所有集合
    const collections = await db.listCollections().toArray();
    const collectionNames = collections.map(c => c.name);
    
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