import { NextRequest, NextResponse } from 'next/server';
import {
  getEvaluationBatchById,
  updateEvaluationBatch,
  deleteEvaluationBatch
} from '@/lib/evaluations';
import { UpdateEvaluationBatchInput } from '@/models/evaluation';
import { lockScoringStandard } from '@/lib/scoring/repository';
import { archiveEvaluationBatch } from '@/lib/evaluation-archiving';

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

    const existing = await getEvaluationBatchById(id);
    if (!existing) {
      return NextResponse.json({ error: '评价批次不存在' }, { status: 404 });
    }
    if (existing.status === 'completed' || existing.archivedAt) {
      return NextResponse.json(
        { error: '该批次已结束归档，不可再修改' },
        { status: 400 }
      );
    }

    const updateData: UpdateEvaluationBatchInput = {};
    let archiveCount: number | undefined;

    if (name !== undefined) updateData.name = name;
    if (status !== undefined) {
      if (!['active', 'completed', 'draft'].includes(status)) {
        return NextResponse.json(
          { error: '状态必须是 active、completed 或 draft' },
          { status: 400 }
        );
      }

      if (status === 'active' && existing.status !== 'active') {
        // 开始评价：锁定该年度评价规则，锁定后不可再修改公式/分值配置
        const updatedName = name || existing.name;
        await lockScoringStandard(existing.year, existing.semester, {
          batchId: existing.batchId,
          batchName: updatedName,
        });
      }

      if (status === 'completed') {
        if (existing.status === 'draft') {
          return NextResponse.json(
            { error: '批次尚未开始评价（当前为草稿），请先开始评价并锁定年度规则后再结束归档' },
            { status: 400 }
          );
        }
        // 结束评价：统一归档商户快照、评价数据、评分结果与年度标准快照
        const archiveResult = await archiveEvaluationBatch({
          ...existing,
          ...(name !== undefined ? { name } : {}),
        });
        archiveCount = archiveResult.archivedCount;
      }
      updateData.status = status;
    }
    if (startDate !== undefined) updateData.startDate = new Date(startDate);
    if (endDate !== undefined) updateData.endDate = endDate ? new Date(endDate) : undefined;
    if (description !== undefined) updateData.description = description;

    await updateEvaluationBatch(id, updateData);
    
    return NextResponse.json({
      success: true,
      message: archiveCount !== undefined
        ? `更新成功，已结束评价并归档 ${archiveCount} 家商户`
        : '更新成功',
      archiveCount,
    });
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