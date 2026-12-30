import type { CreateEvaluationEntryInput } from '@/models/evaluation-entry';

// ===== 评价录入批量导入：字段定义、CSV 模板与取值解析 =====
// 字段标签与录入页面保持一致，导入接口与前端模板共用同一份定义，避免两边字段漂移

export type ImportFieldType = 'string' | 'number' | 'boolean';

export interface ImportField {
  key: string;
  label: string;
  type: ImportFieldType;
  required?: boolean;
  aliases?: string[];
}

export const IMPORT_FIELDS: ImportField[] = [
  { key: 'merchantNumber', label: '商户编号', type: 'string', required: true, aliases: ['商户代码', 'merchantNumber'] },
  { key: 'entryPerson', label: '录入人', type: 'string', aliases: ['填报人', 'entryPerson'] },
  { key: 'secondaryCategory', label: '二级业态', type: 'string', aliases: ['二级分类', 'secondaryCategory'] },
  { key: 'businessType', label: '企业性质', type: 'string', aliases: ['businessType'] },
  { key: 'campusBusinessStartDate', label: '在校内开始经营日期', type: 'string', aliases: ['开始经营日期', 'campusBusinessStartDate'] },
  { key: 'businessYears', label: '经营年限（年）', type: 'number', aliases: ['businessYears'] },
  { key: 'totalRegisteredCapital', label: '总公司注册资金（万元）', type: 'number', aliases: ['totalRegisteredCapital'] },
  { key: 'projectRegisteredCapital', label: '本项目注册资金（万元）', type: 'number', aliases: ['projectRegisteredCapital'] },
  { key: 'totalPaidInCapital', label: '总公司实缴资金（万元）', type: 'number', aliases: ['totalPaidInCapital'] },
  { key: 'paidInCapital', label: '本项目实缴资金（万元）', type: 'number', aliases: ['paidInCapital'] },
  { key: 'brandName', label: '商业品牌名称', type: 'string', aliases: ['brandName'] },
  { key: 'brandRatingScore', label: '商业品牌评分', type: 'number', aliases: ['品牌评分', 'brandRatingScore'] },
  { key: 'categoryVarietyCount', label: '品类数量', type: 'number', aliases: ['品类数量（现场 SKU/服务种类）', 'categoryVarietyCount'] },
  { key: 'timelinessCount', label: '时效措施项数', type: 'number', aliases: ['时效措施项数（24小时营业/小时达等）', 'timelinessCount'] },
  { key: 'socialInsuranceCount', label: '社保缴纳人数（人）', type: 'number', aliases: ['socialInsuranceCount'] },
  { key: 'missingDocuments', label: '缺少文件项目数量（项）', type: 'number', aliases: ['missingDocuments'] },
  { key: 'missingProfessionalStaff', label: '缺少专业人员项数', type: 'number', aliases: ['missingProfessionalStaff'] },
  { key: 'isChainStore', label: '是否连锁企业', type: 'boolean', aliases: ['isChainStore'] },
  { key: 'indoorArea', label: '室内面积（㎡）', type: 'number', aliases: ['indoorArea'] },
  { key: 'outdoorArea', label: '室外面积（㎡）', type: 'number', aliases: ['outdoorArea'] },
  { key: 'totalArea', label: '总面积（㎡）', type: 'number', aliases: ['totalArea'] },
  { key: 'decorationCost', label: '门店装修费用（万元）', type: 'number', aliases: ['decorationCost'] },
  { key: 'equipmentCost', label: '设备投入费用（万元）', type: 'number', aliases: ['equipmentCost'] },
  { key: 'totalInvestment', label: '总投入（万元）', type: 'number', aliases: ['totalInvestment'] },
  { key: 'unitAreaInvestment', label: '单位面积投入（万元/㎡）', type: 'number', aliases: ['unitAreaInvestment'] },
  { key: 'renovationDate', label: '装修改造日期', type: 'string', aliases: ['renovationDate'] },
  { key: 'depreciationRate', label: '折旧率', type: 'number', aliases: ['depreciationRate'] },
  { key: 'hasHomeService', label: '是否有自主投入上门服务', type: 'boolean', aliases: ['hasHomeService'] },
  { key: 'hasLogisticsService', label: '是否有自主投入物流配送', type: 'boolean', aliases: ['hasLogisticsService'] },
  { key: 'hasSharedEquipment', label: '是否有自主投入共享设备', type: 'boolean', aliases: ['hasSharedEquipment'] },
  { key: 'publicPriceVarieties', label: '对外公示价格品类数', type: 'number', aliases: ['对外公示价格的商品种类数或服务种类数', 'publicPriceVarieties'] },
  { key: 'priceEvaluation', label: '评价商品价格', type: 'string', aliases: ['priceEvaluation'] },
  { key: 'has24HourService', label: '24小时营业/小时达', type: 'boolean', aliases: ['是否有24小时营业，自主送货小时达等措施计数', 'has24HourService'] },
  { key: 'averageRevenue3Years', label: '近三年营业额均值（万元）', type: 'number', aliases: ['averageRevenue3Years'] },
  { key: 'businessArea', label: '经营面积（㎡）', type: 'number', aliases: ['businessArea'] },
  { key: 'areaEfficiency', label: '坪效值', type: 'number', aliases: ['areaEfficiency'] },
  { key: 'publicSatisfactionScore', label: '群众满意度调查分值', type: 'number', aliases: ['publicSatisfactionScore'] },
  { key: 'publicReviewScore', label: '大众点评分值', type: 'number', aliases: ['publicReviewScore'] },
  { key: 'checkScore', label: '清点评分值', type: 'number', aliases: ['checkScore'] },
  { key: 'departmentEvaluationScore', label: '二级单位评价分值', type: 'number', aliases: ['departmentEvaluationScore'] },
  { key: 'complaintsCount', label: '校内/外投诉（件）', type: 'number', aliases: ['complaintsCount'] },
  { key: 'resolvedCount', label: '整改、解决（件）', type: 'number', aliases: ['resolvedCount'] },
  { key: 'seriousViolations', label: '严重违规行为（个）', type: 'number', aliases: ['seriousViolations'] },
  { key: 'generalViolations', label: '一般违规行为（个）', type: 'number', aliases: ['generalViolations'] },
  { key: 'foodSafetyScore', label: '食品安全评估分数百分比', type: 'number', aliases: ['foodSafetyScore'] },
  { key: 'foodInvolvement', label: '是否涉及食品', type: 'string', aliases: ['foodInvolvement'] },
  { key: 'adminPenaltyCount', label: '专业领域行政处罚次数', type: 'number', aliases: ['adminPenaltyCount'] },
  { key: 'businessOrderScore', label: '商贸秩序日常检查得分', type: 'number', aliases: ['商贸秩序日常检查得分（0-100）', 'businessOrderScore'] },
  { key: 'responsibleAccident', label: '是否发生责任事故', type: 'boolean', aliases: ['responsibleAccident'] },
  { key: 'baselineCapitalTotal', label: '总公司注册资金基准（万元）', type: 'number', aliases: ['baselineCapitalTotal'] },
  { key: 'baselineCapitalProject', label: '本项目注册资金基准（万元）', type: 'number', aliases: ['baselineCapitalProject'] },
  { key: 'baselineArea', label: '经营面积基准（㎡）', type: 'number', aliases: ['baselineArea'] },
  { key: 'baselineCategoryVariety', label: '品类数量基准', type: 'number', aliases: ['baselineCategoryVariety'] },
  { key: 'baselineEfficiency', label: '坪效基准（万元/㎡）', type: 'number', aliases: ['baselineEfficiency'] },
  { key: 'baselineSocial', label: '社保人数基准（人）', type: 'number', aliases: ['baselineSocial'] },
  { key: 'baselineSocialMax', label: '社保项满分', type: 'number', aliases: ['baselineSocialMax'] },
  { key: 'remarks', label: '备注', type: 'string', aliases: ['remarks'] }
];

/** 模板表头（必填字段在前） */
export function getTemplateHeaders(): string[] {
  return IMPORT_FIELDS.map((field) => field.label);
}

/** 生成导入模板 CSV（带 UTF-8 BOM，Excel 直接打开不乱码） */
export function buildCsvTemplate(sampleMerchantNumber = ''): string {
  const headers = getTemplateHeaders();
  const sample: Record<string, string> = {
    merchantNumber: sampleMerchantNumber,
    录入人: '张三',
    二级业态: '餐饮',
    企业性质: '有限责任公司',
    是否连锁企业: '否',
    是否有自主投入上门服务: '否',
    是否有自主投入物流配送: '否',
    是否有自主投入共享设备: '否',
    '24小时营业/小时达': '否',
    是否涉及食品: '是',
    是否发生责任事故: '否',
    备注: '示例行，导入前请删除或替换为真实数据'
  };
  const sampleRow = IMPORT_FIELDS.map((field) => sample[field.label] ?? '').join(',');
  return `\ufeff${headers.join(',')}\n${sampleRow}\n`;
}

/** 表头映射：支持标准标签、别名与英文字段名 */
export function buildHeaderMap(headers: string[]): Map<string, ImportField> {
  const lookup = new Map<string, ImportField>();
  for (const field of IMPORT_FIELDS) {
    lookup.set(field.label.replace(/\s+/g, ''), field);
    lookup.set(field.key.toLowerCase(), field);
    for (const alias of field.aliases || []) {
      lookup.set(alias.replace(/\s+/g, '').toLowerCase(), field);
    }
  }
  const result = new Map<string, ImportField>();
  for (const header of headers) {
    const normalized = String(header || '').replace(/^\ufeff/, '').replace(/\s+/g, '').toLowerCase();
    const field = lookup.get(normalized) || lookup.get(normalized.replace(/（.*?）/g, ''));
    if (field) result.set(header, field);
  }
  return result;
}

export function toNumber(value: unknown): number | undefined {
  if (value === null || value === undefined) return undefined;
  const text = String(value).trim();
  if (!text) return undefined;
  const cleaned = text
    .replace(/[,，\s]/g, '')
    .replace(/[（(].*?[)）]/g, '')
    .replace(/[万元㎡平米%％人项个件次分]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function toBoolean(value: unknown): boolean | undefined {
  if (value === null || value === undefined) return undefined;
  const text = String(value).trim().toLowerCase();
  if (!text) return undefined;
  if (['是', '有', 'true', '1', 'y', 'yes', '√', '发生', '连锁'].includes(text)) return true;
  if (['否', '无', 'false', '0', 'n', 'no', '×', '未发生', '非连锁'].includes(text)) return false;
  return undefined;
}

export interface ParsedImportRow {
  merchantNumber: string;
  entryPerson?: string;
  values: Partial<CreateEvaluationEntryInput>;
  errors: string[];
}

/** 将一行 CSV 数据转换为评价录入输入（未识别的列忽略） */
export function parseImportRow(
  row: Record<string, string>,
  headerMap: Map<string, ImportField>,
  defaults: { entryPerson?: string } = {}
): ParsedImportRow {
  const values: Record<string, any> = {};
  const errors: string[] = [];

  for (const [header, field] of headerMap.entries()) {
    const raw = row[header];
    if (raw === undefined) continue;
    if (field.type === 'number') {
      const num = toNumber(raw);
      if (num !== undefined) values[field.key] = num;
      continue;
    }
    if (field.type === 'boolean') {
      const bool = toBoolean(raw);
      if (bool !== undefined) values[field.key] = bool;
      continue;
    }
    const text = String(raw).trim();
    if (text) values[field.key] = text;
  }

  const merchantNumber = String(values.merchantNumber || '').trim();
  const entryPerson = String(values.entryPerson || defaults.entryPerson || '').trim();
  delete values.entryPerson;

  if (!merchantNumber) errors.push('商户编号不能为空');
  if (!entryPerson) errors.push('录入人不能为空');

  return {
    merchantNumber,
    entryPerson: entryPerson || undefined,
    values: values as Partial<CreateEvaluationEntryInput>,
    errors
  };
}

/** 补齐自动计算的派生字段（与录入页面口径一致） */
export function fillDerivedFields(values: Partial<CreateEvaluationEntryInput>): Partial<CreateEvaluationEntryInput> {
  const result = { ...values };
  const indoor = Number(result.indoorArea) || 0;
  const outdoor = Number(result.outdoorArea) || 0;
  if (!result.totalArea && (indoor || outdoor)) {
    result.totalArea = Math.round((indoor + outdoor) * 100) / 100;
  }
  if (!result.businessArea && result.totalArea) {
    result.businessArea = result.totalArea;
  }
  const decoration = Number(result.decorationCost) || 0;
  const equipment = Number(result.equipmentCost) || 0;
  if (!result.totalInvestment && (decoration || equipment)) {
    result.totalInvestment = Math.round((decoration + equipment) * 100) / 100;
  }
  if (!result.unitAreaInvestment && result.totalInvestment && result.totalArea) {
    result.unitAreaInvestment = Math.round((result.totalInvestment / result.totalArea) * 10000) / 10000;
  }
  return result;
}
