import { NextRequest, NextResponse } from 'next/server';
import {
  getUpgradeDowngradeRecords,
  createUpgradeDowngradeRecord
} from '@/lib/evaluations';
import { CreateUpgradeDowngradeInput } from '@/models/evaluation';

export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

// 获取升降级记录
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const batchId = searchParams.get('batchId');
    const merchantNumber = searchParams.get('merchantNumber');
    const type = searchParams.get('type') as 'upgrade' | 'downgrade' | null;
    
    let records;
    
    records = await getUpgradeDowngradeRecords();
    
    // 如果指定了批次ID，进行过滤
    if (batchId) {
      records = records.filter(record => record.batchId === batchId);
    }
    
    // 如果指定了商户ID，进行过滤
    if (merchantNumber) {
      records = records.filter(record => record.merchantNumber === merchantNumber);
    }
    
    // 如果指定了类型，进行过滤
    if (type) {
      records = records.filter(record => record.type === type);
    }
    
    return NextResponse.json(records);
  } catch (error) {
    console.error('获取升降级记录失败:', error);
    return NextResponse.json(
      { error: '获取升降级记录失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 创建升降级记录
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      batchId,
      merchantNumber,
      type,
      reason,
      fromLevel,
      toLevel,
      recorder,
      notes
    } = body;

    // 验证必填字段
    if (!batchId || !merchantNumber || !type || !reason) {
      return NextResponse.json(
        { error: '缺少必填字段：批次ID、商户编号、类型、原因' },
        { status: 400 }
      );
    }

    // 验证类型
    if (!['upgrade', 'downgrade'].includes(type)) {
      return NextResponse.json(
        { error: '类型必须是 upgrade 或 downgrade' },
        { status: 400 }
      );
    }

    const createData: CreateUpgradeDowngradeInput = {
      batchId,
      merchantNumber,
      merchantName: body.merchantName || '',
      type,
      category: body.category || '',
      reason,
      description: body.description || '',
      scoreImpact: body.scoreImpact || 0,
      recorder: body.recorder || '',
      recordedAt: new Date()
    };

    const record = await createUpgradeDowngradeRecord(createData);
    return NextResponse.json(record, { status: 201 });
  } catch (error) {
    console.error('创建升降级记录失败:', error);
    return NextResponse.json(
      { error: '创建升降级记录失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}