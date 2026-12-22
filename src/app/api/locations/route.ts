import { NextRequest, NextResponse } from 'next/server';
import { createLocation, getLocations } from '@/lib/locations';
import { CreateLocationInput } from '@/models/location';

export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

// 获取点位列表（可附带入驻历史）
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') as 'active' | 'inactive' | null;
    const building = searchParams.get('building') || undefined;
    const keyword = searchParams.get('keyword') || undefined;
    const withHistory = searchParams.get('withHistory') === '1';

    const locations = await getLocations({
      ...(status ? { status } : {}),
      building,
      keyword,
      withHistory,
    });
    return NextResponse.json({ success: true, data: locations });
  } catch (error) {
    console.error('获取点位列表失败:', error);
    return NextResponse.json(
      { error: '获取点位列表失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 新建点位
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, address } = body || {};
    if (!name || !address) {
      return NextResponse.json({ error: '缺少必填字段：点位名称、地址' }, { status: 400 });
    }
    const input: CreateLocationInput = {
      name: String(name).trim(),
      address: String(address).trim(),
      locationKey: body.locationKey ? String(body.locationKey).trim() : undefined,
      building: body.building ? String(body.building).trim() : undefined,
      floor: body.floor ? String(body.floor).trim() : undefined,
      room: body.room ? String(body.room).trim() : undefined,
      area: body.area !== undefined && body.area !== '' ? Number(body.area) : undefined,
      department: body.department ? String(body.department).trim() : undefined,
      pointType: body.pointType,
      status: body.status,
      openedYear: body.openedYear !== undefined && body.openedYear !== '' ? Number(body.openedYear) : undefined,
      closedYear: body.closedYear !== undefined && body.closedYear !== '' ? Number(body.closedYear) : undefined,
      notes: body.notes,
    };
    const location = await createLocation(input);
    return NextResponse.json({ success: true, message: '点位创建成功', data: location }, { status: 201 });
  } catch (error) {
    console.error('创建点位失败:', error);
    const message = error instanceof Error ? error.message : '未知错误';
    const isBusiness = /已存在|缺少/.test(message);
    return NextResponse.json(
      { error: isBusiness ? message : '创建点位失败: ' + message },
      { status: isBusiness ? 400 : 500 }
    );
  }
}
