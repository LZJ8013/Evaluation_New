import { NextRequest, NextResponse } from 'next/server';
import { createMerchant, getMerchantById, updateMerchant, getMerchantsCollection } from '@/lib/merchants';
import { CreateMerchantInput, UpdateMerchantInput } from '@/models/merchant';

// 直接定义API路由配置，确保在Node.js环境中运行
export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

// 处理文件上传和导入
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: '未找到上传的文件' },
        { status: 400 }
      );
    }

    // 检查文件类型
    if (![
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ].includes(file.type)) {
      return NextResponse.json(
        { error: '不支持的文件类型，请上传CSV或Excel文件' },
        { status: 400 }
      );
    }

    // 处理CSV文件
    if (file.type === 'text/csv') {
      const result = await processCsvFile(file);
      return NextResponse.json(result);
    }
    
    // 处理Excel文件 - 这里需要实现Excel解析逻辑
    // 在实际项目中，你可能需要使用如xlsx库来解析Excel文件
    return NextResponse.json(
      { error: 'Excel文件处理功能正在开发中' },
      { status: 501 }
    );

  } catch (error) {
    console.error('导入商户数据失败:', error);
    return NextResponse.json(
      { error: '导入商户数据失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    );
  }
}

// 处理CSV文件
async function processCsvFile(file: File) {
  const text = await file.text();
  const rows = text.split('\n');
  
  // 获取标题行
  const headers = rows[0].split(',').map(header => header.trim());
  
  // 验证必填字段
  const requiredFields = [
    'name', 'serviceType', 'businessType', 'location', 
    'businessHours', 'companyName', 'license', 'phone', 'status'
  ];
  
  const missingFields = requiredFields.filter(field => !headers.includes(field));
  if (missingFields.length > 0) {
    throw new Error(`CSV文件缺少必填字段: ${missingFields.join(', ')}`);
  }
  
  // 处理数据行
  const results = {
    total: 0,
    importedCount: 0,
    updatedCount: 0,
    errors: [] as string[],
  };
  
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i].trim();
    if (!row) continue; // 跳过空行
    
    results.total++;
    
    try {
      const values = parseCSVLine(row);
      const merchantData: Record<string, any> = {};
      
      // 将CSV行数据映射到商户字段
      headers.forEach((header, index) => {
        if (index < values.length) {
          merchantData[header] = values[index].trim();
        }
      });
      
      // 验证必填字段
      const rowMissingFields = requiredFields.filter(field => !merchantData[field]);
      if (rowMissingFields.length > 0) {
        throw new Error(`第${i}行缺少必填字段: ${rowMissingFields.join(', ')}`);
      }
      
      // 验证状态字段
      if (!['active', 'inactive', 'pending'].includes(merchantData.status)) {
        throw new Error(`第${i}行状态字段无效，必须是 active、inactive 或 pending`);
      }
      
      // 处理数值字段
      if (merchantData.area) {
        merchantData.area = parseFloat(merchantData.area);
        if (isNaN(merchantData.area)) {
          throw new Error(`第${i}行经营面积必须是数字`);
        }
      }
      
      // 检查是否有商户编号，如果有则尝试更新，否则创建新商户
      if (merchantData.merchantId) {
        // 尝试查找现有商户
        const existingMerchant = await getMerchantByMerchantId(merchantData.merchantId);
        
        if (existingMerchant) {
          // 更新现有商户
          const updateData: UpdateMerchantInput = {
            ...merchantData
          };
          
          await updateMerchant(existingMerchant._id.toString(), updateData);
          results.updatedCount++;
        } else {
          // 创建新商户
          const createData: CreateMerchantInput = {
            ...merchantData as any
          };
          
          await createMerchant(createData);
          results.importedCount++;
        }
      } else {
        // 没有商户编号，创建新商户
        const createData: CreateMerchantInput = {
          ...merchantData as any
        };
        
        await createMerchant(createData);
        results.importedCount++;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      results.errors.push(`行 ${i}: ${errorMessage}`);
    }
  }
  
  return results;
}

// 解析CSV行，处理引号内的逗号
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current); // 添加最后一个字段
  
  // 清理引号
  return result.map(value => {
    if (value.startsWith('"') && value.endsWith('"')) {
      return value.substring(1, value.length - 1);
    }
    return value;
  });
}

// 根据商户编号查找商户
async function getMerchantByMerchantId(merchantId: string) {
  const collection = await getMerchantsCollection();
  return collection.findOne({ merchantId });
}