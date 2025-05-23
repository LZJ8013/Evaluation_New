import { NextRequest, NextResponse } from 'next/server';

// 直接定义API路由配置，确保在Node.js环境中运行
export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';
import { getAllMerchants, createMerchant, getMerchantById, updateMerchant, deleteMerchant } from '@/lib/merchants';
import { CreateMerchantInput, UpdateMerchantInput } from '@/models/merchant';

// 获取所有商户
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

    const merchants = await getAllMerchants();
    return NextResponse.json(merchants);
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
    const data = await request.json() as CreateMerchantInput;
    
    // 验证必填字段
    if (!data.name || !data.serviceType || !data.businessType || !data.location || 
        !data.businessHours || !data.companyName || !data.license || !data.phone || !data.status) {
      return NextResponse.json(
        { error: '缺少必填字段' },
        { status: 400 }
      );
    }
    
    const newMerchant = await createMerchant(data);
    return NextResponse.json(newMerchant, { status: 201 });
  } catch (error) {
    console.error('创建商户失败:', error);
    return NextResponse.json(
      { error: '创建商户失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}