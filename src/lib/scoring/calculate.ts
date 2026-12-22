// 统一评分计算核心（纯函数，前后端共用）
// 公式口径：以年度算法文件（ScoringStandard）为准，2025 年度对应官方《清华大学商贸项目考核评定标准》（2024-12-01 修订）

import type {
  Grade,
  ScoreCalculationResult,
  ScoreDimensionResult,
  ScoreItemResult,
  ScoringEntryInput,
  ScoringStandard,
  SpecialScoreInput,
  SpecialScoreResult,
  GradeThreshold,
} from './types';
import { calculateV2026Autumn } from './calculators/v2026-autumn';

export interface CalculateOptions {
  referenceDate?: Date;
}

const toNum = (value: unknown, fallback = 0): number => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

const r2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

const parseDate = (value: unknown): Date | null => {
  if (!value) return null;
  const d = new Date(value as string | number | Date);
  return Number.isNaN(d.getTime()) ? null : d;
};

const diffYears = (from: Date, to: Date): number =>
  Math.max(0, (to.getTime() - from.getTime()) / (365.25 * 24 * 60 * 60 * 1000));

function resolveBusinessYears(entry: ScoringEntryInput, referenceDate: Date): number {
  const start = parseDate(entry.campusBusinessStartDate || entry.registrationDate);
  if (start) return diffYears(start, referenceDate);
  const explicit = toNum(entry.businessYears, 0);
  return explicit > 0 ? explicit : 0;
}

function resolveProfessionalBase(
  entry: ScoringEntryInput,
  config: ScoringStandard['enterpriseStrength']['managementStandard']['professionalStaff']
): number {
  if (entry.professionalStaffBaseScore !== undefined && entry.professionalStaffBaseScore !== null) {
    return toNum(entry.professionalStaffBaseScore, config.defaultBaseScore);
  }
  const training = String(entry.professionalTraining ?? '').trim();
  if (!training) return config.defaultBaseScore;
  const keys = Object.keys(config.baseScores).sort((a, b) => b.length - a.length);
  const matched = keys.find(k => training.includes(k));
  return matched ? config.baseScores[matched] : config.defaultBaseScore;
}

function resolveEnterpriseTypeScore(
  entry: ScoringEntryInput,
  config: ScoringStandard['enterpriseStrength']['enterpriseType']
): { score: number; matched: string } {
  const raw = String(entry.businessType ?? '').trim();
  if (!raw) return { score: config.defaultScore, matched: '未填写' };
  if (raw in config.scores) return { score: config.scores[raw], matched: raw };
  // 容错：去掉常见后缀/前缀后再匹配
  const normalized = raw.replace(/\s+/g, '');
  const found = Object.entries(config.scores).find(
    ([key]) => normalized.includes(key) || key.includes(normalized)
  );
  if (found) return { score: found[1], matched: found[0] };
  return { score: config.defaultScore, matched: raw };
}

function calculateSpecial(
  special: SpecialScoreInput | null | undefined,
  standard: ScoringStandard
): SpecialScoreResult {
  const items: SpecialScoreResult['items'] = [];
  let totalBonus = 0;
  let totalDeduction = 0;
  let downgradeLevel = 0;
  const downgradeReasons: string[] = [];

  const activeItems = (special?.scoreItems || []).filter(
    item => !item.status || item.status === 'active'
  );

  for (const item of activeItems) {
    const points = toNum(item.points, 0);
    const ruleName = String(item.ruleName ?? '').trim();
    const official = standard.deductionRules.find(rule => {
      const name = rule.name;
      return ruleName === name || (ruleName && (name.includes(ruleName) || ruleName.includes(name)));
    });

    if (points > 0) totalBonus += points;
    if (points < 0) totalDeduction += Math.abs(points);

    const level = official ? official.downgradeLevel : 0;
    if (level > 0) {
      downgradeLevel += level;
      downgradeReasons.push(`${ruleName || official?.name}：降${level === 2 ? '两' : '一'}级`);
    }

    items.push({
      ruleName: ruleName || official?.name || '专项项',
      points,
      officialRule: official ? `${official.code} ${official.name}` : undefined,
      downgradeLevel: level,
    });
  }

  // 没有明细但录入了净分时，兼容旧数据
  if (activeItems.length === 0 && special?.netPoints !== undefined) {
    const net = toNum(special.netPoints, 0);
    if (net > 0) totalBonus = net;
    if (net < 0) totalDeduction = Math.abs(net);
  }

  const netScore = r2(totalBonus - totalDeduction);
  return {
    items,
    totalBonus: r2(totalBonus),
    totalDeduction: r2(totalDeduction),
    netScore,
    downgradeLevel,
    downgradeReasons,
  };
}

export function calculateMerchantScore(
  entry: ScoringEntryInput,
  standard: ScoringStandard,
  special?: SpecialScoreInput | null,
  options: CalculateOptions = {}
): ScoreCalculationResult {
  const version = standard.calculatorVersion || 'v2025';
  if (version === 'v2026-autumn') {
    return calculateV2026Autumn(entry, standard, special, options);
  }
  const result = calculateMerchantScoreV2025(entry, standard, special, options);
  return { ...result, calculatorVersion: version };
}

function calculateMerchantScoreV2025(
  entry: ScoringEntryInput,
  standard: ScoringStandard,
  special?: SpecialScoreInput | null,
  options: CalculateOptions = {}
): ScoreCalculationResult {
  const referenceDate = options.referenceDate ?? new Date();
  const b = standard.baselines;

  // ============ 1. 企业实力（22分） ============
  const entCfg = standard.enterpriseStrength;
  const entItems: ScoreItemResult[] = [];

  // 1.1 注册资金：S = aZ/AZ*2 + aD/AD*3（非连锁 aZ=0，基准封顶 3000 万）
  const capitalCap = Math.max(1, toNum(b.registeredCapitalCap, 3000));
  const aZ = entry.isChainStore ? Math.max(0, toNum(entry.totalRegisteredCapital, 0)) : 0;
  const aD = Math.max(0, toNum(entry.projectRegisteredCapital, 0));
  const capitalScore = clamp(
    (aZ / capitalCap) * entCfg.registeredCapital.totalWeight +
      (aD / capitalCap) * entCfg.registeredCapital.projectWeight,
    0,
    entCfg.registeredCapital.maxScore
  );
  entItems.push({
    key: 'registeredCapital',
    name: '注册资金',
    maxScore: entCfg.registeredCapital.maxScore,
    score: r2(capitalScore),
    detail: `总公司 ${aZ} 万 / 基准 ${capitalCap} 万 × ${entCfg.registeredCapital.totalWeight}${entry.isChainStore ? '' : '（非连锁按 0 计）'} + 本店 ${aD} 万 / 基准 ${capitalCap} 万 × ${entCfg.registeredCapital.projectWeight}`,
  });

  // 1.2 经营年限：S = y/6*3，封顶 3
  const businessYears = resolveBusinessYears(entry, referenceDate);
  const fullYears = Math.max(1, toNum(entCfg.businessYears.fullYears, 6));
  const yearsScore = clamp((businessYears / fullYears) * entCfg.businessYears.maxScore, 0, entCfg.businessYears.maxScore);
  entItems.push({
    key: 'businessYears',
    name: '经营年限',
    maxScore: entCfg.businessYears.maxScore,
    score: r2(yearsScore),
    detail: `经营 ${businessYears.toFixed(2)} 年 / ${fullYears} 年 × ${entCfg.businessYears.maxScore}（封顶 ${entCfg.businessYears.maxScore} 分）`,
  });

  // 1.3 商业品牌：S = q/Q*3
  const brandBase = Math.max(1, toNum(b.brandScore, 100));
  const brandScore = clamp((toNum(entry.brandScore, 0) / brandBase) * entCfg.brand.maxScore, 0, entCfg.brand.maxScore);
  entItems.push({
    key: 'brand',
    name: '商业品牌',
    maxScore: entCfg.brand.maxScore,
    score: r2(brandScore),
    detail: `品牌得分 ${toNum(entry.brandScore, 0)} / 基准 ${brandBase} × ${entCfg.brand.maxScore}`,
  });

  // 1.4 企业类型
  const typeResult = resolveEnterpriseTypeScore(entry, entCfg.enterpriseType);
  const typeScore = clamp(toNum(typeResult.score, entCfg.enterpriseType.defaultScore), 0, entCfg.enterpriseType.maxScore);
  entItems.push({
    key: 'enterpriseType',
    name: '企业类型',
    maxScore: entCfg.enterpriseType.maxScore,
    score: r2(typeScore),
    detail: `${typeResult.matched} → ${typeScore} 分`,
  });

  // 1.5 社保人数：S = a/A*2（100 人封顶）
  const socialCap = Math.max(1, Math.min(toNum(b.socialInsuranceCap, 100), 100));
  const socialCount = Math.max(0, toNum(entry.socialInsuranceCount, 0));
  const socialScore = clamp((socialCount / socialCap) * entCfg.socialInsurance.maxScore, 0, entCfg.socialInsurance.maxScore);
  entItems.push({
    key: 'socialInsurance',
    name: '社保人数',
    maxScore: entCfg.socialInsurance.maxScore,
    score: r2(socialScore),
    detail: `${socialCount} 人 / ${socialCap} 人 × ${entCfg.socialInsurance.maxScore}`,
  });

  // 1.6 管理规范：规章制度（S=M-a，连锁 3 / 独立 2）+ 专业人才（S=M-a，持证 2 / 无培训 1 / 无任命 0）
  const docCfg = entCfg.managementStandard.documents;
  const docFull = entry.isChainStore ? docCfg.chainFullScore : docCfg.independentFullScore;
  const missingDocs = Math.max(0, toNum(entry.missingDocuments, 0));
  const docScore = clamp(docFull - missingDocs * docCfg.perMissing, 0, docCfg.maxScore);

  const staffCfg = entCfg.managementStandard.professionalStaff;
  const staffBase = resolveProfessionalBase(entry, staffCfg);
  const missingStaff = Math.max(0, toNum(entry.missingProfessionalStaff, 0));
  const staffScore = clamp(staffBase - missingStaff * staffCfg.perMissing, 0, staffCfg.maxScore);
  const managementScore = clamp(docScore + staffScore, 0, entCfg.managementStandard.maxScore);
  entItems.push({
    key: 'managementStandard',
    name: '管理规范',
    maxScore: entCfg.managementStandard.maxScore,
    score: r2(managementScore),
    detail: `规章制度 ${r2(docScore)} 分（${entry.isChainStore ? '连锁' : '独立'}满分 ${docFull}，缺 ${missingDocs} 项）+ 专业人才 ${r2(staffScore)} 分（基础 ${staffBase}，缺 ${missingStaff} 项）`,
  });

  const enterpriseStrength: ScoreDimensionResult = {
    key: 'enterpriseStrength',
    name: '企业实力',
    maxScore: entCfg.maxScore,
    subtotal: r2(entItems.reduce((s, i) => s + i.score, 0)),
    items: entItems,
  };

  // ============ 2. 硬件设施（10分） ============
  const hwCfg = standard.hardwareFacilities;
  const hwItems: ScoreItemResult[] = [];

  // 经营面积折算：c = 室内×100% + 室外×50%
  const indoor = Math.max(0, toNum(entry.indoorArea, 0));
  const outdoor = Math.max(0, toNum(entry.outdoorArea, 0));
  let convertedArea = indoor * hwCfg.businessArea.indoorWeight + outdoor * hwCfg.businessArea.outdoorWeight;
  if (convertedArea <= 0) convertedArea = Math.max(0, toNum(entry.totalArea, 0));

  // 2.1 经营面积：S = c/C*2
  const areaBase = Math.max(0.01, toNum(b.area, 100));
  const areaScore = clamp((convertedArea / areaBase) * hwCfg.businessArea.maxScore, 0, hwCfg.businessArea.maxScore);
  hwItems.push({
    key: 'businessArea',
    name: '经营面积',
    maxScore: hwCfg.businessArea.maxScore,
    score: r2(areaScore),
    detail: `折算面积 ${r2(convertedArea)}㎡（室内 ${indoor}×${hwCfg.businessArea.indoorWeight} + 室外 ${outdoor}×${hwCfg.businessArea.outdoorWeight}）/ 基准 ${areaBase}㎡ × ${hwCfg.businessArea.maxScore}`,
  });

  // 2.2 基础投入：t = 装修 + 设备；d = t/c；S = max(t/T, d/D)×5 × z；z 每年递减 10%
  const decoration = Math.max(0, toNum(entry.decorationCost, 0));
  const equipment = Math.max(0, toNum(entry.equipmentCost, 0));
  let totalInvestment = decoration + equipment;
  if (totalInvestment <= 0) totalInvestment = Math.max(0, toNum(entry.totalInvestment, 0));
  const unitInvestment = convertedArea > 0 ? totalInvestment / convertedArea : 0;
  const totalBase = Math.max(0.01, toNum(b.totalInvestment, 100));
  const unitBase = Math.max(0.01, toNum(b.unitInvestment, 1));
  const rawInvestmentScore = Math.max(
    (totalInvestment / totalBase) * hwCfg.basicInvestment.maxScore,
    (unitInvestment / unitBase) * hwCfg.basicInvestment.maxScore
  );
  const renovationDate = parseDate(entry.renovationDate);
  const usedYears = renovationDate
    ? diffYears(renovationDate, referenceDate)
    : Math.max(0, toNum(entry.usedYears, 0));
  const depreciationFactor = clamp(1 - hwCfg.basicInvestment.annualDepreciation * usedYears, 0, 1);
  const investmentScore = clamp(
    Math.min(rawInvestmentScore, hwCfg.basicInvestment.maxScore) * depreciationFactor,
    0,
    hwCfg.basicInvestment.maxScore
  );
  hwItems.push({
    key: 'basicInvestment',
    name: '基础投入',
    maxScore: hwCfg.basicInvestment.maxScore,
    score: r2(investmentScore),
    detail: `max(总投入 ${r2(totalInvestment)} 万 / ${totalBase} 万, 单位投入 ${r2(unitInvestment)} 万/㎡ / ${unitBase}) × ${hwCfg.basicInvestment.maxScore} × 折旧系数 ${r2(depreciationFactor)}（已使用 ${usedYears.toFixed(2)} 年，每年递减 ${hwCfg.basicInvestment.annualDepreciation * 100}%）`,
  });

  // 2.3 外部设施：每项 1 分，封顶 3
  const externalCount =
    (entry.hasHomeService ? 1 : 0) +
    (entry.hasLogisticsService ? 1 : 0) +
    (entry.hasSharedEquipment ? 1 : 0);
  const externalScore = clamp(
    externalCount * hwCfg.externalFacilities.pointsPerItem,
    0,
    hwCfg.externalFacilities.maxScore
  );
  hwItems.push({
    key: 'externalFacilities',
    name: '外部设施',
    maxScore: hwCfg.externalFacilities.maxScore,
    score: r2(externalScore),
    detail: `${externalCount} 项（上门 ${entry.hasHomeService ? '有' : '无'}、物流 ${entry.hasLogisticsService ? '有' : '无'}、共享设备 ${entry.hasSharedEquipment ? '有' : '无'}）× ${hwCfg.externalFacilities.pointsPerItem}`,
  });

  const hardwareFacilities: ScoreDimensionResult = {
    key: 'hardwareFacilities',
    name: '硬件设施',
    maxScore: hwCfg.maxScore,
    subtotal: r2(hwItems.reduce((s, i) => s + i.score, 0)),
    items: hwItems,
  };

  // ============ 3. 运营情况（68分） ============
  const opCfg = standard.operationStatus;
  const opItems: ScoreItemResult[] = [];

  // 3.1 品类：S = a/A*5
  const varietyBase = Math.max(0.01, toNum(b.categoryVarietySku, 20));
  const varietyCount = Math.max(0, toNum(entry.categoryVarietyCount ?? entry.categoryCount, 0));
  const varietyScore = clamp((varietyCount / varietyBase) * opCfg.category.maxScore, 0, opCfg.category.maxScore);
  opItems.push({
    key: 'category',
    name: '品类',
    maxScore: opCfg.category.maxScore,
    score: r2(varietyScore),
    detail: `现场 SKU/服务种类 ${varietyCount} / 基准 ${varietyBase} × ${opCfg.category.maxScore}`,
  });

  // 3.2 价格：调研报告 (1-a)*5 + c - d；对比表 B/b*6 + c - d；其他 5 + c - d；上限 8
  const method = String(entry.priceEvaluationMethod ?? '').trim();
  const chainBonus = entry.isChainStore ? opCfg.price.chainBonus : 0;
  const noPriceTagPenalty = Math.max(0, toNum(entry.noPriceTagCount, 0)) * opCfg.price.perNoPriceTag;
  let basePriceScore: number;
  let priceDetail: string;
  if (method.includes('调研')) {
    const weightedIndex = clamp(toNum(entry.priceWeightedAverage, 0), 0, 1);
    basePriceScore = (1 - weightedIndex) * opCfg.price.surveyBaseScore;
    priceDetail = `调研报告 (1 - ${weightedIndex}) × ${opCfg.price.surveyBaseScore}`;
  } else if (method.includes('对比')) {
    const ratio = Math.max(0, toNum(entry.priceComparisonRatio, 1));
    basePriceScore = ratio * opCfg.price.comparisonBaseScore;
    priceDetail = `对比表 B/b = ${ratio} × ${opCfg.price.comparisonBaseScore}`;
  } else {
    basePriceScore = opCfg.price.otherBaseScore;
    priceDetail = `其他方式基础分 ${opCfg.price.otherBaseScore}`;
  }
  const priceScore = clamp(basePriceScore + chainBonus - noPriceTagPenalty, 0, opCfg.price.maxScore);
  opItems.push({
    key: 'price',
    name: '价格',
    maxScore: opCfg.price.maxScore,
    score: r2(priceScore),
    detail: `${priceDetail} + 连锁统一定价 ${chainBonus} - 未明码标价 ${noPriceTagPenalty}（上限 ${opCfg.price.maxScore}）`,
  });

  // 3.3 时效：24 小时营业/小时达等措施计数 a，S = a*1，封顶 1
  const timelinessCount =
    entry.timelinessCount !== undefined && entry.timelinessCount !== null
      ? Math.max(0, toNum(entry.timelinessCount, 0))
      : entry.has24HourService
        ? 1
        : 0;
  const timelinessScore = clamp(timelinessCount * 1, 0, opCfg.timeliness.maxScore);
  opItems.push({
    key: 'timeliness',
    name: '时效',
    maxScore: opCfg.timeliness.maxScore,
    score: r2(timelinessScore),
    detail: `24 小时营业/自主送达等措施 ${timelinessCount} 项 × 1（封顶 ${opCfg.timeliness.maxScore}）`,
  });

  // 3.4 坪效：x = 近三年营业额均值 / 经营面积，S = x/X*8
  const revenue = Math.max(0, toNum(entry.averageRevenue3Years, 0));
  const efficiencyArea = toNum(entry.businessArea, 0) > 0 ? toNum(entry.businessArea, 0) : convertedArea;
  const efficiencyValue = efficiencyArea > 0 ? revenue / efficiencyArea : 0;
  const efficiencyBase = Math.max(0.01, toNum(b.areaEfficiency, 5));
  const efficiencyScore = clamp(
    (efficiencyValue / efficiencyBase) * opCfg.areaEfficiency.maxScore,
    0,
    opCfg.areaEfficiency.maxScore
  );
  opItems.push({
    key: 'areaEfficiency',
    name: '坪效',
    maxScore: opCfg.areaEfficiency.maxScore,
    score: r2(efficiencyScore),
    detail: `营业额 ${revenue} 万 / 面积 ${r2(efficiencyArea)}㎡ = 坪效 ${r2(efficiencyValue)} 万/㎡ / 基准 ${efficiencyBase} × ${opCfg.areaEfficiency.maxScore}`,
  });

  // 3.5 满意度：各渠道按各自满分归一化后加权，未纳入按 0 分计
  const satCfg = opCfg.satisfaction;
  const satWeightTotal = satCfg.sources.reduce((s, src) => s + src.weight, 0) || 1;
  let satWeighted = 0;
  const satParts: string[] = [];
  for (const src of satCfg.sources) {
    const raw = Math.max(0, toNum(entry[src.field], 0));
    const normalized = clamp(raw / Math.max(0.01, src.max), 0, 1);
    satWeighted += normalized * src.weight;
    satParts.push(`${src.label.split('（')[0]} ${raw}→${r2(normalized)}`);
  }
  const satisfactionScore = clamp((satWeighted / satWeightTotal) * satCfg.maxScore, 0, satCfg.maxScore);
  opItems.push({
    key: 'satisfaction',
    name: '满意度',
    maxScore: satCfg.maxScore,
    score: r2(satisfactionScore),
    detail: `加权归一化（权重合计 ${satWeightTotal}）：${satParts.join('，')} → × ${satCfg.maxScore}`,
  });

  // 3.6 投诉：S = (-a*3 + b*2) / x，下限 -10（x 为坪效）
  const complaints = Math.max(0, toNum(entry.complaintsCount, 0));
  const resolved = Math.max(0, toNum(entry.resolvedCount, 0));
  const complaintRaw =
    efficiencyValue > 0
      ? (-complaints * opCfg.complaint.unresolvedPenalty + resolved * opCfg.complaint.resolvedBonus) / efficiencyValue
      : -complaints * opCfg.complaint.unresolvedPenalty + resolved * opCfg.complaint.resolvedBonus;
  const complaintScore = clamp(complaintRaw, opCfg.complaint.minScore, 0);
  opItems.push({
    key: 'complaint',
    name: '投诉扣分项',
    maxScore: 0,
    score: r2(complaintScore),
    detail: `(-${complaints}×${opCfg.complaint.unresolvedPenalty} + ${resolved}×${opCfg.complaint.resolvedBonus}) / 坪效 ${r2(efficiencyValue)}，下限 ${opCfg.complaint.minScore}`,
  });

  // 3.7 监管问题：S = 26 - a*2 - b - (10 - 10p) - f*2 - g，下限 -10
  const regCfg = opCfg.regulatory;
  const fireSerious = Math.max(0, toNum(entry.fireSafetySeriousCount ?? entry.seriousViolations, 0));
  const fireGeneral = Math.max(0, toNum(entry.fireSafetyGeneralCount ?? entry.generalViolations, 0));
  const foodSafetyPercent = clamp(toNum(entry.foodSafetyScore, 0) / 100, 0, 1);
  const orderSerious = Math.max(0, toNum(entry.businessOrderSeriousCount, 0));
  const orderGeneral = Math.max(0, toNum(entry.businessOrderGeneralCount, 0));
  const foodPenalty = regCfg.foodSafetyMaxPenalty - regCfg.foodSafetyMaxPenalty * foodSafetyPercent;
  const regulatoryRaw =
    regCfg.baseScore -
    fireSerious * regCfg.fireSeriousPenalty -
    fireGeneral * regCfg.fireGeneralPenalty -
    foodPenalty -
    orderSerious * regCfg.orderSeriousPenalty -
    orderGeneral * regCfg.orderGeneralPenalty;
  const regulatoryScore = clamp(regulatoryRaw, regCfg.minScore, regCfg.baseScore);
  opItems.push({
    key: 'regulatory',
    name: '监管问题',
    maxScore: regCfg.baseScore,
    score: r2(regulatoryScore),
    detail: `${regCfg.baseScore} - 消防严重 ${fireSerious}×${regCfg.fireSeriousPenalty} - 消防一般 ${fireGeneral}×${regCfg.fireGeneralPenalty} - 食品安全扣分 ${r2(foodPenalty)}（评估 ${toNum(entry.foodSafetyScore, 0)}%）- 经营秩序严重 ${orderSerious}×${regCfg.orderSeriousPenalty} - 经营秩序一般 ${orderGeneral}×${regCfg.orderGeneralPenalty}，下限 ${regCfg.minScore}`,
  });

  const operationStatus: ScoreDimensionResult = {
    key: 'operationStatus',
    name: '运营情况',
    maxScore: opCfg.maxScore,
    subtotal: r2(opItems.reduce((s, i) => s + i.score, 0)),
    items: opItems,
  };

  // ============ 4. 专项分数、总分与等级 ============
  const specialResult = calculateSpecial(special, standard);
  const rawBase = enterpriseStrength.subtotal + hardwareFacilities.subtotal + operationStatus.subtotal;
  const baseScore = r2(clamp(rawBase, 0, standard.totalBaseScore));
  const totalScore = r2(clamp(baseScore + specialResult.netScore, 0, standard.totalBaseScore));

  const sortedThresholds = [...standard.gradeThresholds].sort((a, b) => b.minScore - a.minScore);
  const baseGrade = (sortedThresholds.find(t => totalScore >= t.minScore)?.grade ?? 'D') as Grade;

  const order = standard.gradeOrder;
  const baseIndex = order.indexOf(baseGrade);
  const finalIndex = clamp(baseIndex + specialResult.downgradeLevel, 0, order.length - 1);
  const finalGrade = order[finalIndex] ?? baseGrade;
  const finalThreshold = standard.gradeThresholds.find(t => t.grade === finalGrade);

  return {
    year: standard.year,
    standardVersion: standard.version,
    standardName: standard.name,
    dimensions: { enterpriseStrength, hardwareFacilities, operationStatus },
    baseScore,
    special: specialResult,
    totalScore,
    baseGrade,
    finalGrade,
    grade: finalGrade,
    gradeLabel: finalThreshold?.label ?? finalGrade,
    gradeColor: finalThreshold?.color ?? '#52c41a',
    gradeThresholds: standard.gradeThresholds,
    calculatedAt: new Date().toISOString(),
  };
}

export function getGradeThreshold(
  grade: Grade,
  thresholds: GradeThreshold[]
): GradeThreshold | undefined {
  return thresholds.find(t => t.grade === grade);
}
