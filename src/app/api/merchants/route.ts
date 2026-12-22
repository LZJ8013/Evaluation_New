import { NextRequest, NextResponse } from 'next/server';

// 直接定义API路由配置，确保在Node.js环境中运行
export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';
import { getAllMerchants, createMerchant, getMerchantsByYear, getMerchantById } from '@/lib/merchants';
import { CreateMerchantInput } from '@/models/merchant';
import { connectToDatabase } from '@/lib/mongodb';
import { getMerchantYear, mergeMerchantYearView } from '@/lib/merchant-years';
import fs from 'fs';
import path from 'path';

// 获取所有商户或根据code查询特定商户
export async function GET(request: NextRequest) {
  try {
    // 暂时注释掉认证检查
    // 检查认证头，确保请求经过了中间件认证
    // const userId = request.headers.get('X-User-ID');
    // const userRole = request.headers.get('X-User-Role');
    // if (!userId || !userRole) {
    //   // 如果没有认证头，返回未授权错误
    //   return NextResponse.json(
    //     { error: '未授权访问' },
    //     { status: 401 }
    //   );
    // }

    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const yearParam = searchParams.get('year');
    const year = yearParam ? parseInt(yearParam, 10) : undefined;
    const semester = searchParams.get('semester') || undefined;
    
    if (code) {
      // 指定年度+学期：从学期名册取快照，避免混入其他年度/学期信息
      if (year !== undefined && Number.isFinite(year)) {
        const snapshot = await getMerchantYear(code, year, semester);
        if (!snapshot) {
          return NextResponse.json({ success: true, data: [] });
        }
        const { db } = await connectToDatabase();
        const master = await db.collection('merchants').findOne({ merchantNumber: code });
        return NextResponse.json({ success: true, data: [mergeMerchantYearView(snapshot, master as any)] });
      }

      // 根据商户编号查询特定商户（主体信息）
      const { db } = await connectToDatabase();
      const collection = db.collection('merchants');
      const merchant = await collection.findOne({ merchantNumber: code });
      
      if (merchant) {
        return NextResponse.json({
          success: true,
          data: [merchant]
        });
      } else {
        return NextResponse.json({
          success: true,
          data: []
        });
      }
    }
    
    // 获取商户列表：?year=2025&semester=spring 返回该学期名册（历史快照），不传则返回实时主体列表（数据大屏/现状维护）
    const merchants = year !== undefined && Number.isFinite(year)
      ? await getMerchantsByYear(year, semester)
      : await getAllMerchants();

    return NextResponse.json({
      success: true,
      data: merchants
    });
  } catch (error) {
    console.error('获取商户列表失败:', error);
    return NextResponse.json(
      { error: '获取商户列表失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

// 创建新商户
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { year, semester, ...merchantData } = body as CreateMerchantInput & { year?: number; semester?: string };
    const data = merchantData as CreateMerchantInput;
    
    // 验证必填字段
    if (!data.name || !data.businessScope || !data.location ||
        !data.companyName || !data.license || !data.phone || !data.primaryCategory) {
      return NextResponse.json(
        { error: '缺少必填字段' },
        { status: 400 }
      );
    }
    
    const newMerchant = await createMerchant({
      ...data,
      primaryCategory: data.primaryCategory,
      secondaryCategory: data.secondaryCategory,
      foodInvolvement: data.foodInvolvement
    }, {
      year: year !== undefined ? Number(year) : undefined,
      semester,
      source: 'manual'
    });
    return NextResponse.json(newMerchant, { status: 201 });
  } catch (error) {
    console.error('创建商户失败:', error);
    return NextResponse.json(
      { error: '创建商户失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}