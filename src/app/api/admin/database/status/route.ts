import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { MongoClient } from 'mongodb';

export async function GET(request: NextRequest) {
  try {
    const { client, db } = await connectToDatabase();
    
    // 简单的连接测试
    const startTime = Date.now();
    await db.command({ ping: 1 });
    const responseTime = Date.now() - startTime;
    
    // 获取集合信息（简化版本）
    const collections = await db.listCollections().toArray();
    const tableInfoPromises = collections.map(async (collection) => {
      try {
        const count = await db.collection(collection.name).estimatedDocumentCount();
        
        return {
          name: collection.name,
          records: count,
          size: '未知',
          lastUpdated: 'N/A',
          status: count > 0 ? 'healthy' : 'warning'
        };
      } catch (error) {
        return {
          name: collection.name,
          records: 0,
          size: '0 B',
          lastUpdated: 'N/A',
          status: 'error'
        };
      }
    });
    
    const tables = await Promise.all(tableInfoPromises);
    const totalRecords = tables.reduce((sum, table) => sum + table.records, 0);
    
    // 构建响应数据（简化版本）
    const dbStatus = {
      connection: true,
      responseTime,
      version: 'MongoDB',
      uptime: '未知',
      size: '未知',
      tables: collections.length,
      records: totalRecords
    };
    
    const systemHealth = {
      cpu: 50,
      memory: 60,
      disk: 70,
      connections: 10,
      maxConnections: 100
    };
    
    return NextResponse.json({
      success: true,
      data: {
        dbStatus,
        tables,
        systemHealth,
        lastCheck: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('数据库状态检查失败:', error);
    
    return NextResponse.json({
      success: false,
      error: '数据库连接失败',
      data: {
        dbStatus: {
          connection: false,
          responseTime: 0,
          version: 'Unknown',
          uptime: 'N/A',
          size: 'N/A',
          tables: 0,
          records: 0
        },
        tables: [],
        systemHealth: {
          cpu: 0,
          memory: 0,
          disk: 0,
          connections: 0,
          maxConnections: 0
        },
        lastCheck: new Date().toISOString()
      }
    }, { status: 500 });
  }
}