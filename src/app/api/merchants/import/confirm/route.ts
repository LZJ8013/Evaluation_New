import { NextRequest, NextResponse } from 'next/server';
import { updateMerchant, createMerchant, getMerchantsCollection } from '@/lib/merchants';
import { CreateMerchantInput, UpdateMerchantInput } from '@/models/merchant';

/**
 * 生成稳定的商户编号
 * 基于商户名称和位置生成一致的编号，确保重复导入时编号不变
 */
function generateStableMerchantId(name: string, location: string): string {
  const now = new Date();
  const year = now.getFullYear().toString().slice(2);
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const prefix = `M${year}${month}`;
  
  const input = `${name.trim()}${location.trim()}`;
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  const hashCode = Math.abs(hash).toString().padStart(4, '0').slice(-4);
  return `${prefix}${hashCode}`;
}

/**
 * 确保商户编号唯一性
 */
async function ensureUniqueMerchantId(baseMerchantId: string, name: string, location: string): Promise<string> {
  const collection = await getMerchantsCollection();
  
  let merchantId = baseMerchantId;
  let suffix = 1;
  
  while (true) {
    const existing = await collection.findOne({ merchantId });
    if (!existing) {
      return merchantId;
    }
    
    if (existing.name === name && existing.location === location) {
      return merchantId;
    }
    
    merchantId = `${baseMerchantId}_${suffix.toString().padStart(2, '0')}`;
    suffix++;
    
    if (suffix > 99) {
      throw new Error(`无法为商户 ${name} 生成唯一编号`);
    }
  }
}
import { ObjectId } from 'mongodb';

// 直接定义API路由配置
export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

/**
 * 处理重复数据的确认和替换操作
 */
export async function POST(request: NextRequest) {
  try {
    const { duplicates, actions } = await request.json();

    if (!duplicates || !actions) {
      return NextResponse.json(
        { error: '缺少必要的参数' },
        { status: 400 }
      );
    }

    const results = {
      importedCount: 0,
      updatedCount: 0,
      skippedCount: 0,
      errors: [] as string[]
    };

    // 处理每个重复项的用户决策
    for (let i = 0; i < duplicates.length; i++) {
      const duplicate = duplicates[i];
      const action = actions[i];
      
      try {
        switch (action) {
          case 'replace':
            // 替换现有数据
            const updateData: UpdateMerchantInput = {
              name: duplicate.newData.name,
              serviceType: duplicate.newData.serviceType,
              businessType: duplicate.newData.businessType,
              location: duplicate.newData.location,
              businessHours: duplicate.newData.businessHours,
              area: duplicate.newData.area ? parseFloat(duplicate.newData.area) : undefined,
              companyName: duplicate.newData.companyName,
              license: duplicate.newData.license,
              phone: duplicate.newData.phone,
              status: duplicate.newData.status as 'active' | 'inactive' | 'pending',
              shortName: duplicate.newData.shortName,
              department: duplicate.newData.department
            };
            
            await updateMerchant(duplicate.existingMerchant._id.toString(), updateData);
            results.updatedCount++;
            break;
            
          case 'create_new':
            // 创建新记录（可能需要修改名称以避免冲突）
            const newName = `${duplicate.newData.name} (导入)`;
            const baseMerchantId = generateStableMerchantId(newName, duplicate.newData.location);
            const uniqueMerchantId = await ensureUniqueMerchantId(baseMerchantId, newName, duplicate.newData.location);
            
            const createData: CreateMerchantInput = {
              name: newName,
              merchantId: uniqueMerchantId,
              serviceType: duplicate.newData.serviceType,
              businessType: duplicate.newData.businessType,
              location: duplicate.newData.location,
              businessHours: duplicate.newData.businessHours,
              area: duplicate.newData.area ? parseFloat(duplicate.newData.area) : undefined,
              companyName: duplicate.newData.companyName,
              license: duplicate.newData.license,
              phone: duplicate.newData.phone,
              status: duplicate.newData.status as 'active' | 'inactive' | 'pending',
              shortName: duplicate.newData.shortName,
              department: duplicate.newData.department
            };
            
            await createMerchant(createData);
            results.importedCount++;
            break;
            
          case 'skip':
            // 跳过此记录
            results.skippedCount++;
            break;
            
          default:
            results.errors.push(`行 ${duplicate.rowIndex}: 未知的操作类型 ${action}`);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        results.errors.push(`行 ${duplicate.rowIndex}: ${errorMessage}`);
      }
    }

    return NextResponse.json({
      success: true,
      results
    });

  } catch (error) {
    console.error('处理重复数据确认失败:', error);
    return NextResponse.json(
      { error: '处理重复数据确认失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}