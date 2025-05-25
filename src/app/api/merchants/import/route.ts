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

// 字段映射配置 - 支持多种可能的字段名称
const FIELD_MAPPING: Record<string, string[]> = {
  name: ['name', '商户名称', '名称', 'merchant_name', 'merchantName'],
  serviceType: ['serviceType', '服务类别', '类别', 'service_type', 'category'],
  businessType: ['businessType', '经营项目', '业务类型', 'business_type', 'project'],
  location: ['location', '位置', '地址', 'address', 'place'],
  businessHours: ['businessHours', '营业时间', '经营时间', 'business_hours', 'hours'],
  companyName: ['companyName', '商户单位名称', '公司名称', 'company_name', 'company'],
  license: ['license', '证照情况', '许可证', 'license_status'],
  phone: ['phone', '联系电话', '电话', 'contact_phone', 'telephone', 'mobile', '门店联系电话'],
  status: ['status', '状态', 'merchant_status'],
  shortName: ['shortName', '简称', 'short_name', 'alias'],
  area: ['area', '经营面积', '面积', 'business_area', 'size', '实际经营面积'],
  department: ['department', '所属二级单位', '部门', 'dept', 'unit'],
  notes: ['notes', '备注', 'remark', 'comment']
};

// 处理CSV文件
async function processCsvFile(file: File) {
  const text = await file.text();
  const rows = text.split('\n');
  
  // 获取标题行
  const originalHeaders = rows[0].split(',').map(header => header.trim());
  
  // 自动识别字段映射
  const fieldMapping = autoMapFields(originalHeaders);
  
  // 检查必填字段映射情况
  const requiredFields = ['name', 'serviceType', 'businessType', 'location', 'businessHours', 'companyName', 'license', 'phone'];
  const unmappedRequired = requiredFields.filter(field => !fieldMapping[field]);
  
  if (unmappedRequired.length > 0) {
    return {
      error: 'FIELD_MAPPING_REQUIRED',
      message: `无法自动识别以下必填字段，请检查CSV文件表头: ${unmappedRequired.join(', ')}`,
      availableHeaders: originalHeaders,
      fieldMapping,
      unmappedRequired
    };
  }
  
  // 处理数据行
  const results = {
    total: 0,
    importedCount: 0,
    updatedCount: 0,
    duplicates: [] as any[],
    errors: [] as string[],
    fieldMapping
  };
  
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i].trim();
    if (!row) continue; // 跳过空行
    
    results.total++;
    
    try {
      const values = parseCSVLine(row);
      const merchantData: Record<string, any> = {};
      
      // 使用字段映射将CSV行数据映射到商户字段
      originalHeaders.forEach((header, index) => {
        if (index < values.length) {
          const mappedField = findMappedField(header, fieldMapping);
          if (mappedField) {
            merchantData[mappedField] = values[index].trim();
          }
        }
      });
      
      // 设置默认状态
      if (!merchantData.status) {
        merchantData.status = 'active';
      }
      
      // 验证必填字段
      const rowMissingFields = requiredFields.filter(field => !merchantData[field] || merchantData[field] === '');
      if (rowMissingFields.length > 0) {
        throw new Error(`第${i}行缺少必填字段: ${rowMissingFields.join(', ')}`);
      }
      
      // 验证和标准化状态字段
      if (merchantData.status) {
        const statusMap: Record<string, string> = {
          '有': 'active',
          '无': 'inactive',
          '活跃': 'active',
          '非活跃': 'inactive',
          '正常': 'active',
          '停业': 'inactive',
          'active': 'active',
          'inactive': 'inactive',
          'pending': 'pending'
        };
        merchantData.status = statusMap[merchantData.status] || 'active';
      }
      
      // 处理数值字段
      if (merchantData.area) {
        merchantData.area = parseFloat(merchantData.area);
        if (isNaN(merchantData.area)) {
          throw new Error(`第${i}行经营面积必须是数字`);
        }
      }
      
      // 检查重复数据（基于商户名称和位置）
      const existingMerchant = await findDuplicateMerchant(merchantData.name, merchantData.location);
      
      if (existingMerchant) {
        // 发现重复数据，直接替换现有数据
        const updateData: UpdateMerchantInput = {
          name: merchantData.name,
          serviceType: merchantData.serviceType,
          businessType: merchantData.businessType,
          location: merchantData.location,
          businessHours: merchantData.businessHours,
          area: merchantData.area ? parseFloat(merchantData.area) : undefined,
          companyName: merchantData.companyName,
          license: merchantData.license,
          phone: merchantData.phone,
          status: merchantData.status as 'active' | 'inactive' | 'pending',
          shortName: merchantData.shortName,
          department: merchantData.department
        };
        
        await updateMerchant(existingMerchant._id.toString(), updateData);
        results.updatedCount++;
      } else {
        // 没有重复，创建新商户
        // 生成稳定的商户编号
        const baseMerchantId = generateStableMerchantId(merchantData.name, merchantData.location);
        const uniqueMerchantId = await ensureUniqueMerchantId(baseMerchantId, merchantData.name, merchantData.location);
        
        const createData: CreateMerchantInput = {
          name: merchantData.name,
          merchantId: uniqueMerchantId,
          serviceType: merchantData.serviceType,
          businessType: merchantData.businessType,
          location: merchantData.location,
          businessHours: merchantData.businessHours,
          area: merchantData.area ? parseFloat(merchantData.area) : undefined,
          companyName: merchantData.companyName,
          license: merchantData.license,
          phone: merchantData.phone,
          status: merchantData.status as 'active' | 'inactive' | 'pending',
          shortName: merchantData.shortName,
          department: merchantData.department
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

// 自动映射字段
function autoMapFields(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  
  Object.entries(FIELD_MAPPING).forEach(([targetField, possibleNames]) => {
    for (const header of headers) {
      if (possibleNames.some(name => 
        header.toLowerCase().includes(name.toLowerCase()) || 
        name.toLowerCase().includes(header.toLowerCase())
      )) {
        mapping[targetField] = header;
        break;
      }
    }
  });
  
  return mapping;
}

// 根据字段映射查找对应的目标字段
function findMappedField(header: string, fieldMapping: Record<string, string>): string | null {
  for (const [targetField, mappedHeader] of Object.entries(fieldMapping)) {
    if (mappedHeader === header) {
      return targetField;
    }
  }
  return null;
}

// 查找重复商户（基于名称和位置）
async function findDuplicateMerchant(name: string, location: string) {
  const collection = await getMerchantsCollection();
  return collection.findOne({
    $or: [
      { name: name },
      { 
        $and: [
          { name: { $regex: name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
          { location: { $regex: location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }
        ]
      }
    ]
  });
}

// 根据商户编号查找商户
async function getMerchantByMerchantId(merchantId: string) {
  const collection = await getMerchantsCollection();
  return collection.findOne({ merchantId });
}

/**
 * 生成稳定的商户编号
 * 基于商户名称和位置生成一致的编号，确保重复导入时编号不变
 * 格式：M + 年份后两位 + 月份 + 基于名称和位置的4位哈希码
 */
function generateStableMerchantId(name: string, location: string): string {
  // 获取当前年月
  const now = new Date();
  const year = now.getFullYear().toString().slice(2);
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const prefix = `M${year}${month}`;
  
  // 基于商户名称和位置生成稳定的哈希码
  const input = `${name.trim()}${location.trim()}`;
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // 转换为32位整数
  }
  
  // 取绝对值并转换为4位数字
  const hashCode = Math.abs(hash).toString().padStart(4, '0').slice(-4);
  
  return `${prefix}${hashCode}`;
}

/**
 * 确保商户编号唯一性
 * 如果生成的编号已存在，则在后面添加递增的后缀
 */
async function ensureUniqueMerchantId(baseMerchantId: string, name: string, location: string): Promise<string> {
  const collection = await getMerchantsCollection();
  
  // 检查基础编号是否已存在
  let merchantId = baseMerchantId;
  let suffix = 1;
  
  while (true) {
    const existing = await collection.findOne({ merchantId });
    if (!existing) {
      return merchantId;
    }
    
    // 如果找到的商户名称和位置完全相同，说明是同一个商户，直接返回现有编号
    if (existing.name === name && existing.location === location) {
      return merchantId;
    }
    
    // 否则生成新的编号
    merchantId = `${baseMerchantId}_${suffix.toString().padStart(2, '0')}`;
    suffix++;
    
    // 防止无限循环
    if (suffix > 99) {
      throw new Error(`无法为商户 ${name} 生成唯一编号`);
    }
  }
}