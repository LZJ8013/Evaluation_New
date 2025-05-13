import { NextRequest, NextResponse } from 'next/server';

// 导入API路由配置，确保在Node.js环境中运行
import { runtime, dynamic, preferredRegion } from '@/app/api/route-config';

// 导出配置
export { runtime, dynamic, preferredRegion };
import { getAllMerchants, createMerchant, getMerchantById, updateMerchant, deleteMerchant } from '@/lib/merchants';
import { CreateMerchantInput, UpdateMerchantInput } from '@/models/merchant';

// 获取所有商户
export async function GET() {
  try {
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
    if (!data.name || !data.category || !data.address || !data.contactPerson || !data.phone || !data.status) {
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