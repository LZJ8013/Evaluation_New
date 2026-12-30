import { NextRequest, NextResponse } from 'next/server';
import csv from 'csv-parser';
import { Readable } from 'stream';
import iconv from 'iconv-lite';
import { getEvaluationBatchById } from '@/lib/evaluations';
import {
  createEvaluationEntry,
  getEvaluationEntriesCollection
} from '@/lib/evaluation-entries';
import { getMerchantYear } from '@/lib/merchant-years';
import { assertBatchEditable } from '@/lib/evaluation-archiving';
import {
  buildHeaderMap,
  fillDerivedFields,
  parseImportRow
} from '@/lib/evaluation-import';
import type { CreateEvaluationEntryInput } from '@/models/evaluation-entry';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_ERROR_DETAILS = 30;

function decodeCsv(buffer: Buffer): string {
  let content = buffer.toString('utf-8');
  if (content.includes('�')) {
    content = iconv.decode(buffer, 'gbk');
  }
  return content;
}

function parseCsvContent(content: string): Promise<Record<string, string>[]> {
  return new Promise((resolve, reject) => {
    const rows: Record<string, string>[] = [];
    Readable.from([content])
      .pipe(csv())
      .on('data', (row: Record<string, string>) => rows.push(row))
      .on('end', () => resolve(rows))
      .on('error', (error) => reject(error));
  });
}

/**
 * POST /api/evaluations/entries/import
 * 批量导入评价录入（CSV）
 * form-data: file, batchId, entryPerson, mode=skip|upsert
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const batchId = String(formData.get('batchId') || '');
    const entryPersonDefault = String(formData.get('entryPerson') || '').trim();
    const mode = String(formData.get('mode') || 'skip') === 'upsert' ? 'upsert' : 'skip';

    if (!file) {
      return NextResponse.json({ success: false, error: '请选择要上传的 CSV 文件' }, { status: 400 });
    }
    if (!file.name.toLowerCase().endsWith('.csv')) {
      return NextResponse.json(
        { success: false, error: '仅支持 CSV 文件（Excel 可另存为“CSV UTF-8”）' },
        { status: 400 }
      );
    }
    if (!batchId) {
      return NextResponse.json({ success: false, error: '请选择要导入的评价批次' }, { status: 400 });
    }

    const batch = await getEvaluationBatchById(batchId);
    if (!batch) {
      return NextResponse.json({ success: false, error: '评价批次不存在' }, { status: 404 });
    }
    // 已结束归档的批次不允许再导入
    await assertBatchEditable(String(batch._id), batch.batchId);

    const rows = await parseCsvContent(decodeCsv(Buffer.from(await file.arrayBuffer())));
    if (rows.length === 0) {
      return NextResponse.json({ success: false, error: 'CSV 没有可导入的数据行' }, { status: 400 });
    }

    const headerMap = buildHeaderMap(Object.keys(rows[0]));
    if (!headerMap.size) {
      return NextResponse.json(
        { success: false, error: '未识别到任何有效列，请使用“下载导入模板”的表头' },
        { status: 400 }
      );
    }
    const hasMerchantColumn = Array.from(headerMap.values()).some((field) => field.key === 'merchantNumber');
    if (!hasMerchantColumn) {
      return NextResponse.json({ success: false, error: '模板缺少“商户编号”列' }, { status: 400 });
    }

    const semester = batch.semester === 'autumn' ? 'autumn' : 'spring';
    const batchAliases = [String(batch._id), batch.batchId].filter(Boolean) as string[];
    const entriesCol = await getEvaluationEntriesCollection();

    const errors: string[] = [];
    let created = 0;
    let updated = 0;
    let skipped = 0;
    let failed = 0;

    for (let index = 0; index < rows.length; index += 1) {
      const rowNo = index + 2; // 含表头
      const parsed = parseImportRow(rows[index], headerMap, { entryPerson: entryPersonDefault });
      if (parsed.errors.length > 0) {
        failed += 1;
        if (errors.length < MAX_ERROR_DETAILS) errors.push(`第 ${rowNo} 行：${parsed.errors.join('；')}`);
        continue;
      }

      const merchantYear = await getMerchantYear(parsed.merchantNumber, batch.year, semester);
      if (!merchantYear) {
        failed += 1;
        if (errors.length < MAX_ERROR_DETAILS) {
          errors.push(
            `第 ${rowNo} 行：商户 ${parsed.merchantNumber} 不在 ${batch.year} 年${
              semester === 'autumn' ? '秋' : '春'
            }季名册中，请先导入该学期商户名册`
          );
        }
        continue;
      }

      const values = fillDerivedFields(parsed.values);
      const existing = await entriesCol.findOne({
        merchantNumber: parsed.merchantNumber,
        batchId: { $in: batchAliases }
      });

      try {
        if (existing) {
          if (mode === 'skip') {
            skipped += 1;
            continue;
          }
          await entriesCol.updateOne(
            { _id: existing._id },
            {
              $set: {
                ...values,
                batchId: existing.batchId || String(batch._id),
                year: batch.year,
                semester,
                updatedAt: new Date(),
                'entryInfo.lastModifiedBy': parsed.entryPerson,
                'entryInfo.lastModifiedAt': new Date()
              }
            }
          );
          updated += 1;
          continue;
        }

        const input: CreateEvaluationEntryInput = {
          ...values,
          batchId: String(batch._id),
          merchantNumber: parsed.merchantNumber,
          entryPerson: parsed.entryPerson || '批量导入',
          merchantShortName: parsed.values.merchantShortName || merchantYear.shortName || merchantYear.name || '',
          totalRegisteredCapital: Number(values.totalRegisteredCapital) || 0,
          projectRegisteredCapital: Number(values.projectRegisteredCapital) || 0,
          campusBusinessStartDate: String(values.campusBusinessStartDate || ''),
          businessType: String(values.businessType || ''),
          socialInsuranceCount: Number(values.socialInsuranceCount) || 0,
          missingDocuments: Number(values.missingDocuments) || 0,
          isChainStore: Boolean(values.isChainStore),
          missingProfessionalStaff: Number(values.missingProfessionalStaff) || 0,
          indoorArea: Number(values.indoorArea) || 0,
          outdoorArea: Number(values.outdoorArea) || 0,
          totalArea: Number(values.totalArea) || 0,
          decorationCost: Number(values.decorationCost) || 0,
          equipmentCost: Number(values.equipmentCost) || 0,
          totalInvestment: Number(values.totalInvestment) || 0,
          unitAreaInvestment: Number(values.unitAreaInvestment) || 0,
          renovationDate: String(values.renovationDate || ''),
          depreciationRate: Number(values.depreciationRate) || 0,
          hasHomeService: Boolean(values.hasHomeService),
          hasLogisticsService: Boolean(values.hasLogisticsService),
          hasSharedEquipment: Boolean(values.hasSharedEquipment),
          publicPriceVarieties: Number(values.publicPriceVarieties) || 0,
          priceEvaluation: String(values.priceEvaluation || ''),
          has24HourService: Boolean(values.has24HourService),
          averageRevenue3Years: Number(values.averageRevenue3Years) || 0,
          businessArea: Number(values.businessArea) || 0,
          areaEfficiency: Number(values.areaEfficiency) || 0,
          publicSatisfactionScore: Number(values.publicSatisfactionScore) || 0,
          publicReviewScore: Number(values.publicReviewScore) || 0,
          checkScore: Number(values.checkScore) || 0,
          departmentEvaluationScore: Number(values.departmentEvaluationScore) || 0,
          complaintsCount: Number(values.complaintsCount) || 0,
          resolvedCount: Number(values.resolvedCount) || 0,
          seriousViolations: Number(values.seriousViolations) || 0,
          generalViolations: Number(values.generalViolations) || 0,
          foodSafetyScore: Number(values.foodSafetyScore) || 0,
          hasUnlicensedOperation: Boolean(values.hasUnlicensedOperation),
          hasRepeatedViolations: Boolean(values.hasRepeatedViolations),
          hasRefusedInspection: Boolean(values.hasRefusedInspection),
          hasFoodSafetyIncident: Boolean(values.hasFoodSafetyIncident),
          remarks: String(values.remarks || '')
        };

        await createEvaluationEntry(input);
        created += 1;
      } catch (error) {
        failed += 1;
        if (errors.length < MAX_ERROR_DETAILS) {
          errors.push(
            `第 ${rowNo} 行：${error instanceof Error ? error.message : '写入失败'}`
          );
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        total: rows.length,
        created,
        updated,
        skipped,
        failed,
        mode,
        errors
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '导入失败';
    console.error('评价录入导入失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: /归档/.test(message) ? 400 : 500 });
  }
}
