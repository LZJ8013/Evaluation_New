import { NextRequest, NextResponse } from 'next/server';
import { getMerchantById, updateMerchant, deleteMerchant } from '@/lib/merchants';
import { UpdateMerchantInput } from '@/models/merchant';

// 直接定义API路由配置，确保在Node.js环境中运行
export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

// 获取单个商户
export async function GET(request: NextRequest) {
  const id = request.nextUrl.pathname.split('/').pop();
  try {
    if (!id) {
      return NextResponse.json({ error: '无效的商户ID' }, { status: 400 });
    }
    const merchant = await getMerchantById(id);
    
    if (!merchant) {
      return NextResponse.json(
        { error: '商户不存在' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(merchant);
  } catch (error) {
    console.error('获取商户详情失败:', error);
    return NextResponse.json(
      { error: '获取商户详情失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

// 更新商户
export async function PUT(request: NextRequest) {
  const id = request.nextUrl.pathname.split('/').pop();
  try {
    if (!id) {
      return NextResponse.json({ error: '无效的商户ID' }, { status: 400 });
    }
    const body = await request.json();
    const { year, semester, ...data } = body as UpdateMerchantInput & { year?: number; semester?: string };
    
    const merchant = await getMerchantById(id);
    if (!merchant) {
      return NextResponse.json(
        { error: '商户不存在' },
        { status: 404 }
      );
    }
    
    const updatedMerchant = await updateMerchant(id, data, {
      year: year !== undefined ? Number(year) : undefined,
      semester,
    });
    return NextResponse.json(updatedMerchant);
  } catch (error) {
    console.error('更新商户失败:', error);
    return NextResponse.json(
      { error: '更新商户失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

// 关闭商户（软删除：历史记录与商户主体永久保留，不物理删除）
export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.pathname.split('/').pop();
  try {
    if (!id) {
      return NextResponse.json({ error: '无效的商户ID' }, { status: 400 });
    }
    
    const merchant = await getMerchantById(id);
    if (!merchant) {
      return NextResponse.json(
        { error: '商户不存在' },
        { status: 404 }
      );
    }

    const yearParam = request.nextUrl.searchParams.get('year');
    const semester = request.nextUrl.searchParams.get('semester') || undefined;
    const result = await deleteMerchant(id, {
      year: yearParam ? parseInt(yearParam, 10) : undefined,
      semester,
      reason: request.nextUrl.searchParams.get('reason') || undefined,
    });
    return NextResponse.json(
      { message: result.message, closedYear: result.closedYear },
      { status: 200 }
    );
  } catch (error) {
    console.error('关闭商户失败:', error);
    return NextResponse.json(
      { error: '关闭商户失败' },
      { status: 500 }
    );
  }
}