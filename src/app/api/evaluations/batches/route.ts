import { NextRequest, NextResponse } from 'next/server';
import {
  getEvaluationBatches,
  createEvaluationBatch,
  generateBatchId
} from '@/lib/evaluations';
import { CreateEvaluationBatchInput } from '@/models/evaluation';

export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

// 获取所有评价批次
export async function GET() {
  try {
    const batches = await getEvaluationBatches();
    return NextResponse.json(batches);
  } catch (error) {
    console.error('获取评价批次失败:', error);
    return NextResponse.json(
      { error: '获取评价批次失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 创建新的评价批次
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, evaluator, description, startDate, endDate, status, targetMerchants } = body;

    // 验证必填字段
    if (!name || !evaluator || !startDate || !endDate) {
      return NextResponse.json(
        { error: '缺少必填字段：名称、评价员、开始日期、结束日期' },
        { status: 400 }
      );
    }

    // 验证日期
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start >= end) {
      return NextResponse.json(
        { error: '结束日期必须晚于开始日期' },
        { status: 400 }
      );
    }

    // 生成批次ID（使用当前年份和时间戳）
    const now = new Date();
    const year = now.getFullYear();
    const timestamp = now.getTime().toString().slice(-6);
    const batchId = `BATCH_${year}_${timestamp}`;

    const createData: CreateEvaluationBatchInput = {
      batchId,
      name,
      year,
      semester: 'spring', // 默认值，可以根据需要调整
      startDate: start,
      endDate: end,
      description: description || '',
      evaluator,
      status: status || 'draft',
      targetMerchants: targetMerchants || []
    };

    const batch = await createEvaluationBatch(createData);
    return NextResponse.json({ 
      message: '评价批次创建成功',
      batch 
    }, { status: 201 });
  } catch (error) {
    console.error('创建评价批次失败:', error);
    return NextResponse.json(
      { error: '创建评价批次失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}