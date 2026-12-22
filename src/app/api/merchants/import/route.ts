import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import csv from 'csv-parser';
import { Readable } from 'stream';
import iconv from 'iconv-lite';
import { getDefaultEvaluationYear } from '@/lib/merchants';
import { buildLocationKey, upsertMerchantYear } from '@/lib/merchant-years';

// csv-parser 类型声明

interface MerchantData {
  商户编号: string;
  一级分类: string;
  二级分类: string;
  涉及食品: string;
  经营项目: string;
  商户名称: string;
  简称: string;
  位置: string;
  营业时间: string;
  面积: string;
  单位名称: string;
  许可证: string;
  归属部门: string;
  联系电话: string;
  备注: string;
}

interface ImportRow {
  merchantNumber: string;
  name: string;
  location: string;
  businessScope: string;
  primaryCategory: string;
  secondaryCategory: string;
  foodInvolvement: string;
  businessHours: string;
  area?: string;
  companyName: string;
  license: string;
  department?: string;
  phone: string;
  notes?: string;
}





export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    // 导入目标年度：显式指定 > 默认当前评估年度（最新批次年度）
    const { searchParams } = new URL(request.url);
    const yearParam = formData.get('year') || searchParams.get('year');
    const targetYear = yearParam ? Number(yearParam) : await getDefaultEvaluationYear();
    const semesterParam = formData.get('semester') || searchParams.get('semester');
    const targetSemester = String(semesterParam || 'spring').toLowerCase() === 'autumn' ? 'autumn' : 'spring';

    if (!file) {
      return NextResponse.json(
        { error: '请选择要上传的文件' },
        { status: 400 }
      );
    }

    if (!file.name.endsWith('.csv')) {
      return NextResponse.json(
        { error: '请上传 CSV 格式的文件' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    
    // 尝试检测编码并转换为 UTF-8
    let csvContent: string;
    try {
      // 先尝试 UTF-8
      csvContent = buffer.toString('utf-8');
      // 如果包含乱码，尝试 GBK
      if (csvContent.includes('�')) {
        csvContent = iconv.decode(buffer, 'gbk');
      }
    } catch (error) {
      // 如果 UTF-8 失败，尝试 GBK
      csvContent = iconv.decode(buffer, 'gbk');
    }

    const { db } = await connectToDatabase();
    const merchantsCollection = db.collection('merchants');

    const results: ImportRow[] = [];
    const errors: string[] = [];
    let processedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;

    return new Promise((resolve) => {
      const stream = Readable.from([csvContent]);
      
      stream
        .pipe(csv())
        .on('data', (row: MerchantData) => {
          try {
            const merchantData: ImportRow = {
              merchantNumber: row.商户编号?.trim() || '',
              name: row.商户名称?.trim() || '',
              location: row.位置?.trim() || '',
              businessScope: row.经营项目?.trim() || '',
              primaryCategory: row.一级分类?.trim() || '',
              secondaryCategory: row.二级分类?.trim() || '',
              foodInvolvement: row.涉及食品?.trim() || '否',
              businessHours: row.营业时间?.trim() || '',
              area: row.面积?.trim(),
              companyName: row.单位名称?.trim() || '',
              license: row.许可证?.trim() || '',
              department: row.归属部门?.trim(),
              phone: row.联系电话?.trim() || '',
              notes: row.备注?.trim()
            };
            
            // 验证必填字段
            if (!merchantData.merchantNumber) {
              errors.push(`第 ${processedCount + 2} 行：商户编号不能为空`);
              skippedCount++;
              return;
            }

            if (!merchantData.name) {
              errors.push(`第 ${processedCount + 2} 行：商户名称不能为空`);
              skippedCount++;
              return;
            }

            results.push(merchantData);
            processedCount++;
          } catch (error) {
            errors.push(`第 ${processedCount + 2} 行：数据处理错误 - ${error}`);
            skippedCount++;
          }
        })
        .on('end', async () => {
          try {
            // 批量更新：只更新主体档案与目标年度快照，不删除任何历史数据
            for (const merchantData of results) {
              const filter = { merchantNumber: merchantData.merchantNumber };
              const areaValue = merchantData.area ? parseFloat(merchantData.area) : 0;
              const locationKey = buildLocationKey(merchantData.location);
              const now = new Date();
              const existing = await merchantsCollection.findOne(filter);

              // 主体只做 $set / $setOnInsert，保留 lifecycleStatus、createdAt 等历史字段
              await merchantsCollection.updateOne(
                filter,
                {
                  $set: {
                    name: merchantData.name,
                    location: merchantData.location,
                    locationKey,
                    businessScope: merchantData.businessScope,
                    primaryCategory: merchantData.primaryCategory,
                    secondaryCategory: merchantData.secondaryCategory,
                    foodInvolvement: merchantData.foodInvolvement,
                    businessHours: merchantData.businessHours,
                    area: areaValue,
                    companyName: merchantData.companyName,
                    license: merchantData.license,
                    department: merchantData.department,
                    phone: merchantData.phone,
                    notes: merchantData.notes,
                    updatedAt: now,
                  },
                  $setOnInsert: {
                    merchantNumber: merchantData.merchantNumber,
                    status: 'active',
                    lifecycleStatus: 'active',
                    openedYear: targetYear,
                    createdAt: now,
                    evaluations: [],
                  },
                },
                { upsert: true }
              );

              // 写入/更新目标年度快照（不触碰其他年度）
              await upsertMerchantYear(merchantData.merchantNumber, {
                year: targetYear,
                semester: targetSemester as any,
                name: merchantData.name,
                location: merchantData.location,
                locationKey,
                businessScope: merchantData.businessScope,
                primaryCategory: merchantData.primaryCategory,
                secondaryCategory: merchantData.secondaryCategory,
                foodInvolvement: merchantData.foodInvolvement,
                businessHours: merchantData.businessHours,
                area: areaValue,
                companyName: merchantData.companyName,
                license: merchantData.license,
                department: merchantData.department,
                phone: merchantData.phone,
                notes: merchantData.notes,
                annualStatus: 'active',
                source: `import-csv-${targetYear}-${targetSemester}`,
              });

              if (existing) {
                updatedCount++;
              } else {
                updatedCount++;
              }
            }

            const response = {
              success: true,
              message: '批量导入完成',
              summary: {
                total: processedCount + skippedCount,
                processed: processedCount,
                updated: updatedCount,
                skipped: skippedCount,
                errors: errors.length
              },
              errors: errors.length > 0 ? errors : undefined
            };

            resolve(NextResponse.json(response));
          } catch (error) {
            console.error('批量更新错误:', error);
            resolve(NextResponse.json(
              { error: '批量更新失败', details: error },
              { status: 500 }
            ));
          }
        })
        .on('error', (error) => {
          console.error('CSV 解析错误:', error);
          resolve(NextResponse.json(
            { error: 'CSV 文件解析失败', details: error.message },
            { status: 400 }
          ));
        });
    });
  } catch (error) {
    console.error('导入错误:', error);
    return NextResponse.json(
      { error: '文件导入失败', details: error },
      { status: 500 }
    );
  }
}