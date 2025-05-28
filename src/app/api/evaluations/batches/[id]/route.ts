import { NextRequest, NextResponse } from 'next/server';
import {
  getEvaluationBatchById,
  updateEvaluationBatch,
  deleteEvaluationBatch
} from '@/lib/evaluations';
import { UpdateEvaluationBatchInput } from '@/models/evaluation';

export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

// 获取单个评价批次
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const batch = await getEvaluationBatchById(id);
    
    if (!batch) {
      return NextResponse.json(
        { error: '评价批次不存在' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ success: true, data: batch });
  } catch (error) {
    console.error('获取评价批次失败:', error);
    return NextResponse.json(
      { error: '获取评价批次失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 更新评价批次
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await request.json();
    const { name, status, startDate, endDate, description } = body;

    const updateData: UpdateEvaluationBatchInput = {};
    
    if (name !== undefined) updateData.name = name;
    if (status !== undefined) {
      if (!['active', 'completed', 'draft'].includes(status)) {
        return NextResponse.json(
          { error: '状态必须是 active、completed 或 draft' },
          { status: 400 }
        );
      }
      updateData.status = status;
    }
    if (startDate !== undefined) updateData.startDate = new Date(startDate);
    if (endDate !== undefined) updateData.endDate = endDate ? new Date(endDate) : undefined;
    if (description !== undefined) updateData.description = description;

    await updateEvaluationBatch(id, updateData);
    
    return NextResponse.json({ success: true, message: '更新成功' });
  } catch (error) {
    console.error('更新评价批次失败:', error);
    return NextResponse.json(
      { error: '更新评价批次失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 删除评价批次
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await deleteEvaluationBatch(id);
    return NextResponse.json({ success: true, message: '删除成功' });
  } catch (error) {
    console.error('删除评价批次失败:', error);
    return NextResponse.json(
      { error: '删除评价批次失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}