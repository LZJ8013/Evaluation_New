import { NextRequest, NextResponse } from 'next/server';
import {
  getMainEvaluations,
  createMainEvaluation
} from '@/lib/evaluations';
import { CreateMainEvaluationInput } from '@/models/evaluation';

export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

// 获取主评价数据
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const batchId = searchParams.get('batchId');
    const merchantNumber = searchParams.get('merchantNumber');
    
    let evaluations;
    
    evaluations = await getMainEvaluations(batchId || undefined);
    
    // 如果指定了商户ID，进行过滤
    if (merchantNumber) {
      evaluations = evaluations.filter(evaluation => evaluation.merchantNumber === merchantNumber);
    }
    
    return NextResponse.json(evaluations);
  } catch (error) {
    console.error('获取主评价数据失败:', error);
    return NextResponse.json(
      { error: '获取主评价数据失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 创建主评价数据
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      batchId,
      merchantNumber,
      enterpriseStrength,
      hardwareFacilities,
      operationStatus,
      totalScore,
      evaluator
    } = body;

    // 验证必填字段
    if (!batchId || !merchantNumber) {
      return NextResponse.json(
        { error: '缺少必填字段：批次ID、商户编号' },
        { status: 400 }
      );
    }

    // 验证评分范围
    const validateScore = (score: number, name: string) => {
      if (score < 0 || score > 100) {
        throw new Error(`${name}分数必须在0-100之间`);
      }
    };

    if (enterpriseStrength !== undefined) validateScore(enterpriseStrength, '企业实力');
    if (hardwareFacilities !== undefined) validateScore(hardwareFacilities, '硬件设施');
    if (operationStatus !== undefined) validateScore(operationStatus, '运营情况');
    if (totalScore !== undefined) validateScore(totalScore, '总分');

    const createData: CreateMainEvaluationInput = {
      batchId,
      merchantNumber,
      merchantName: body.merchantName || '',
      enterpriseStrength,
      hardwareFacilities,
      operationStatus,
      totalScore,
      maxTotalScore: body.maxTotalScore || 300,
      grade: body.grade || 'C',
      evaluator,
      evaluatedAt: new Date()
    };

    const evaluation = await createMainEvaluation(createData);
    return NextResponse.json(evaluation, { status: 201 });
  } catch (error) {
    console.error('创建主评价数据失败:', error);
    return NextResponse.json(
      { error: '创建主评价数据失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}