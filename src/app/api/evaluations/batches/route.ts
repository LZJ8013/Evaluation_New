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
    const { name, year, semester, startDate, endDate, description } = body;

    // 验证必填字段
    if (!name || !year || !semester || !startDate) {
      return NextResponse.json(
        { error: '缺少必填字段：名称、年份、学期、开始时间' },
        { status: 400 }
      );
    }

    // 验证学期值
    if (!['spring', 'autumn'].includes(semester)) {
      return NextResponse.json(
        { error: '学期必须是 spring 或 autumn' },
        { status: 400 }
      );
    }

    // 验证年份
    const yearNum = parseInt(year);
    if (isNaN(yearNum) || yearNum < 2020 || yearNum > 2050) {
      return NextResponse.json(
        { error: '年份必须是2020-2050之间的有效数字' },
        { status: 400 }
      );
    }

    // 生成批次ID
    const batchId = generateBatchId(yearNum, semester);

    const createData: CreateEvaluationBatchInput = {
      batchId,
      name,
      year: yearNum,
      semester,
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : undefined,
      description
    };

    const batch = await createEvaluationBatch(createData);
    return NextResponse.json(batch, { status: 201 });
  } catch (error) {
    console.error('创建评价批次失败:', error);
    return NextResponse.json(
      { error: '创建评价批次失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}