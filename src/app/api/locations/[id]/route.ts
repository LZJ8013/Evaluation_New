import { NextRequest, NextResponse } from 'next/server';
import { closeLocation, getLocationDetail, updateLocation } from '@/lib/locations';

export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

// 获取单个点位及入驻历史
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const detail = await getLocationDetail(id);
    if (!detail) {
      return NextResponse.json({ error: '点位不存在' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: detail });
  } catch (error) {
    console.error('获取点位详情失败:', error);
    return NextResponse.json(
      { error: '获取点位详情失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 更新点位信息
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await request.json();
    const allowed = ['name', 'address', 'building', 'floor', 'room', 'area', 'department', 'pointType', 'status', 'openedYear', 'closedYear', 'notes'];
    const updates: Record<string, any> = {};
    for (const key of allowed) {
      if (body[key] !== undefined) updates[key] = body[key];
    }
    const updated = await updateLocation(id, updates);
    return NextResponse.json({ success: true, message: '更新成功', data: updated });
  } catch (error) {
    console.error('更新点位失败:', error);
    const message = error instanceof Error ? error.message : '未知错误';
    const isBusiness = /不存在/.test(message);
    return NextResponse.json(
      { error: isBusiness ? message : '更新点位失败: ' + message },
      { status: isBusiness ? 400 : 500 }
    );
  }
}

// 关闭点位（软关闭，保留历史）
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const { searchParams } = new URL(request.url);
    const yearParam = searchParams.get('year');
    const updated = await closeLocation(id, {
      year: yearParam ? Number(yearParam) : undefined,
    });
    return NextResponse.json({ success: true, message: '点位已关闭', data: updated });
  } catch (error) {
    console.error('关闭点位失败:', error);
    const message = error instanceof Error ? error.message : '未知错误';
    const isBusiness = /不存在|仍有在点商户/.test(message);
    return NextResponse.json(
      { error: isBusiness ? message : '关闭点位失败: ' + message },
      { status: isBusiness ? 400 : 500 }
    );
  }
}
