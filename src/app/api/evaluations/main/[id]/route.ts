import { NextRequest, NextResponse } from 'next/server';
import {
  getMainEvaluationById,
  updateMainEvaluation,
  deleteMainEvaluation
} from '@/lib/evaluations';
import { UpdateMainEvaluationInput } from '@/models/evaluation';

export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

// 获取单个主评价数据
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const evaluation = await getMainEvaluationById(id);
    
    if (!evaluation) {
      return NextResponse.json(
        { error: '主评价数据不存在' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(evaluation);
  } catch (error) {
    console.error('获取主评价数据失败:', error);
    return NextResponse.json(
      { error: '获取主评价数据失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 更新主评价数据
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await request.json();
    const {
      enterpriseStrength,
      hardwareFacilities,
      operationStatus,
      totalScore,
      evaluator,
      notes
    } = body;

    const updateData: UpdateMainEvaluationInput = {};
    
    // 验证评分范围
    const validateScore = (score: number, name: string) => {
      if (score < 0 || score > 100) {
        throw new Error(`${name}分数必须在0-100之间`);
      }
    };

    if (enterpriseStrength !== undefined) {
      validateScore(enterpriseStrength, '企业实力');
      updateData.enterpriseStrength = enterpriseStrength;
    }
    if (hardwareFacilities !== undefined) {
      validateScore(hardwareFacilities, '硬件设施');
      updateData.hardwareFacilities = hardwareFacilities;
    }
    if (operationStatus !== undefined) {
      validateScore(operationStatus, '运营情况');
      updateData.operationStatus = operationStatus;
    }
    if (totalScore !== undefined) {
      validateScore(totalScore, '总分');
      updateData.totalScore = totalScore;
    }
    if (evaluator !== undefined) updateData.evaluator = evaluator;

    await updateMainEvaluation(id, updateData);
    
    return NextResponse.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新主评价数据失败:', error);
    return NextResponse.json(
      { error: '更新主评价数据失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 删除主评价数据
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await deleteMainEvaluation(id);
    return NextResponse.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除主评价数据失败:', error);
    return NextResponse.json(
      { error: '删除主评价数据失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}