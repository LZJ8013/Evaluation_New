import { NextRequest, NextResponse } from 'next/server';
import {
  getUpgradeDowngradeRecordById,
  updateUpgradeDowngradeRecord,
  deleteUpgradeDowngradeRecord
} from '@/lib/evaluations';
import { UpdateUpgradeDowngradeInput } from '@/models/evaluation';

export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

// 获取单个升降级记录
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const record = await getUpgradeDowngradeRecordById(id);
    
    if (!record) {
      return NextResponse.json(
        { error: '升降级记录不存在' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(record);
  } catch (error) {
    console.error('获取升降级记录失败:', error);
    return NextResponse.json(
      { error: '获取升降级记录失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 更新升降级记录
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await request.json();
    const {
      reason,
      type,
      category,
      description,
      scoreImpact,
      status,
      reviewer,
      reviewNotes
    } = body;

    const updateData: UpdateUpgradeDowngradeInput = {};
    
    if (reason !== undefined) updateData.reason = reason;
    if (type !== undefined) updateData.type = type;
    if (category !== undefined) updateData.category = category;
    if (description !== undefined) updateData.description = description;
    if (scoreImpact !== undefined) updateData.scoreImpact = scoreImpact;
    if (status !== undefined) updateData.status = status;
    if (reviewer !== undefined) updateData.reviewer = reviewer;
    if (reviewNotes !== undefined) updateData.reviewNotes = reviewNotes;

    await updateUpgradeDowngradeRecord(id, updateData);
    
    return NextResponse.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新升降级记录失败:', error);
    return NextResponse.json(
      { error: '更新升降级记录失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 删除升降级记录
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await deleteUpgradeDowngradeRecord(id);
    return NextResponse.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除升降级记录失败:', error);
    return NextResponse.json(
      { error: '删除升降级记录失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}