import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import csv from 'csv-parser';
import { Readable } from 'stream';
import iconv from 'iconv-lite';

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
            // 批量更新数据库
            for (const merchantData of results) {
              const filter = { merchantNumber: merchantData.merchantNumber };
              
              // 使用 replaceOne 完全覆盖现有数据
              const result = await merchantsCollection.replaceOne(
                filter,
                {
                  ...merchantData,
                  area: merchantData.area ? parseFloat(merchantData.area) : 0,
                  updatedAt: new Date()
                },
                { upsert: false } // 不创建新记录，只更新现有记录
              );

              if (result.matchedCount > 0) {
                updatedCount++;
                console.log(`已更新商户: ${merchantData.merchantNumber} - ${merchantData.name}`);
              } else {
                errors.push(`商户编号 ${merchantData.merchantNumber} 在数据库中不存在，跳过更新`);
                skippedCount++;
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