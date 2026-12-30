// 2026 年秋季学期评分计算器（calculatorVersion = v2026-autumn）
// 规则：企业实力 16% + 硬件设施 5% + 运营情况 79%，共 100 分；
// 加减分 7 项；责任事故直接评级 E；非食品经营单位监管问题单独折算。

import type {
  Grade,
  GradeThreshold,
  ScoreCalculationResult,
  ScoreDimensionResult,
  ScoreItemResult,
  ScoringEntryInput,
  ScoringStandard,
  SpecialScoreInput,
  SpecialScoreResult,
} from '../types';

const toNum = (value: unknown, fallback = 0): number => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const r2 = (v: number) => Math.round((v + Number.EPSILON) * 10000) / 10000;
const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
const parseDate = (v: unknown): Date | null => {
  if (!v) return null;
  const d = new Date(v as any);
  return Number.isNaN(d.getTime()) ? null : d;
};
const diffYears = (from: Date, to: Date) =>
  Math.max(0, (to.getTime() - from.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
const isTrue = (v: unknown) => v === true || v === 'true' || v === '是' || v === '有' || v === 1;

function calculateSpecialV2026(
  special: SpecialScoreInput | null | undefined,
  standard: ScoringStandard
): SpecialScoreResult {
  const items: SpecialScoreResult['items'] = [];
  let totalBonus = 0;
  let totalDeduction = 0;
  let downgradeLevel = 0;
  const downgradeReasons: string[] = [];
  const activeItems = (special?.scoreItems || []).filter(i => !i.status || i.status === 'active');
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
  if (activeItems.length === 0 && special?.netPoints !== undefined) {
    const net = toNum(special.netPoints, 0);
    if (net > 0) totalBonus = net;
    if (net < 0) totalDeduction = Math.abs(net);
  }
  return {
    items,
    totalBonus: r2(totalBonus),
    totalDeduction: r2(totalDeduction),
    netScore: r2(totalBonus - totalDeduction),
    downgradeLevel,
    downgradeReasons,
  };
}

export function calculateV2026Autumn(
  entry: ScoringEntryInput,
  standard: ScoringStandard,
  special?: SpecialScoreInput | null,
  options: { referenceDate?: Date } = {}
): ScoreCalculationResult {
  const referenceDate = options.referenceDate ?? new Date();
  const b = standard.baselines;
  const entCfg = standard.enterpriseStrength;
  const hwCfg = standard.hardwareFacilities;
  const opCfg = standard.operationStatus;

  // ===== 1. 企业实力（16分） =====
  const entItems: ScoreItemResult[] = [];
  const capitalCap = Math.max(1, toNum(b.registeredCapitalCap, 3000));
  const capitalBaseTotal = Math.max(0.01, toNum(entry.baselineCapitalTotal, capitalCap));
  const capitalBaseProject = Math.max(0.01, toNum(entry.baselineCapitalProject, capitalCap));
  const aZ = Math.max(0, toNum(entry.totalPaidInCapital ?? entry.totalRegisteredCapital, 0));
  const aD = Math.max(0, toNum(entry.paidInCapital ?? entry.projectRegisteredCapital, 0));
  let capitalRaw = 0;
  if (aD > 0) {
    capitalRaw = (aD / capitalBaseProject) * entCfg.registeredCapital.projectWeight;
  } else if (aZ > 0) {
    capitalRaw =
      entCfg.registeredCapital.projectWeight +
      (aZ / capitalBaseTotal) * entCfg.registeredCapital.totalWeight;
  }
  const capitalScore = clamp(capitalRaw, 0, entCfg.registeredCapital.maxScore);
  entItems.push({
    key: 'registeredCapital',
    name: '资本情况（实缴/注册资金）',
    maxScore: entCfg.registeredCapital.maxScore,
    score: r2(capitalScore),
    detail: `本店 ${aD} 万 / 基准 ${r2(capitalBaseProject)} 万；总公司 ${aZ} 万 / 基准 ${r2(capitalBaseTotal)} 万（本店有实缴按本店×3，否则 3+总公司×2，封顶 ${entCfg.registeredCapital.maxScore}）`,
  });

  const start = parseDate(entry.campusBusinessStartDate || entry.registrationDate);
  const businessYears = start ? diffYears(start, referenceDate) : Math.max(0, toNum(entry.businessYears, 0));
  const fullYears = Math.max(1, toNum(entCfg.businessYears.fullYears, 6));
  const yearsScore = clamp((businessYears / fullYears) * entCfg.businessYears.maxScore, 0, entCfg.businessYears.maxScore);
  entItems.push({
    key: 'businessYears',
    name: '经营年限',
    maxScore: entCfg.businessYears.maxScore,
    score: r2(yearsScore),
    detail: `经营 ${businessYears.toFixed(2)} 年 / ${fullYears} 年 × ${entCfg.businessYears.maxScore}（封顶 ${entCfg.businessYears.maxScore}）`,
  });

  // 商业品牌：2026 秋由评价委员会直接打 0-3 分；兼容旧 brandScore(0-100) 折算
  let brandRaw = toNum(entry.brandRatingScore ?? entry.brandScore, 0);
  if (entry.brandRatingScore === undefined && brandRaw > entCfg.brand.maxScore) {
    brandRaw = (brandRaw / Math.max(1, toNum(b.brandScore, 100))) * entCfg.brand.maxScore;
  }
  const brandScore = clamp(brandRaw, 0, entCfg.brand.maxScore);
  entItems.push({
    key: 'brand',
    name: '商业品牌',
    maxScore: entCfg.brand.maxScore,
    score: r2(brandScore),
    detail: `品牌得分 ${r2(brandScore)}（直接评分 0-${entCfg.brand.maxScore}）`,
  });

  const rawType = String(entry.businessType ?? '').trim();
  const typeCfg = entCfg.enterpriseType;
  let typeScore = typeCfg.defaultScore;
  let typeMatched = rawType || '未填写';
  if (rawType) {
    if (rawType in typeCfg.scores) {
      typeScore = typeCfg.scores[rawType];
      typeMatched = rawType;
    } else {
      const normalized = rawType.replace(/\s+/g, '');
      const found = Object.entries(typeCfg.scores).find(([k]) => normalized.includes(k) || k.includes(normalized));
      if (found) {
        typeScore = found[1];
        typeMatched = found[0];
      }
    }
  }
  typeScore = clamp(typeScore, 0, typeCfg.maxScore);
  entItems.push({
    key: 'enterpriseType',
    name: '企业类型',
    maxScore: typeCfg.maxScore,
    score: r2(typeScore),
    detail: `${typeMatched} → ${typeScore} 分`,
  });

  // 社保满分固定按标准配置（2026 秋为 1 分）；历史导入的 baselineSocialMax 不再放大满分
  const socialMax = Math.max(0.01, toNum(entCfg.socialInsurance.maxScore, 1));
  const socialCap = Math.max(
    0.01,
    toNum(entry.baselineSocial, Math.min(toNum(b.socialInsuranceCap, 100), 100))
  );
  const socialCount = Math.max(0, toNum(entry.socialInsuranceCount, 0));
  const socialScore = clamp((socialCount / socialCap) * socialMax, 0, socialMax);
  entItems.push({
    key: 'socialInsurance',
    name: '社保人数',
    maxScore: entCfg.socialInsurance.maxScore,
    score: r2(socialScore),
    detail: `${socialCount} 人 / 基准 ${r2(socialCap)} 人 × ${r2(socialMax)}（满分 ${r2(entCfg.socialInsurance.maxScore)} 分）`,
  });

  const enterpriseStrength: ScoreDimensionResult = {
    key: 'enterpriseStrength',
    name: '企业实力',
    maxScore: entCfg.maxScore,
    subtotal: r2(clamp(entItems.reduce((s, i) => s + i.score, 0), 0, entCfg.maxScore)),
    items: entItems,
  };

  // ===== 2. 硬件设施（5分） =====
  const hwItems: ScoreItemResult[] = [];
  const indoor = Math.max(0, toNum(entry.indoorArea, 0));
  const outdoor = Math.max(0, toNum(entry.outdoorArea, 0));
  let convertedArea = indoor * hwCfg.businessArea.indoorWeight + outdoor * hwCfg.businessArea.outdoorWeight;
  if (convertedArea <= 0) convertedArea = Math.max(0, toNum(entry.totalArea, 0));
  const areaBase = Math.max(0.01, toNum(entry.baselineArea, b.area ?? 100));
  const areaScore = clamp((convertedArea / areaBase) * hwCfg.businessArea.maxScore, 0, hwCfg.businessArea.maxScore);
  hwItems.push({
    key: 'businessArea',
    name: '经营面积',
    maxScore: hwCfg.businessArea.maxScore,
    score: r2(areaScore),
    detail: `折算面积 ${r2(convertedArea)}㎡ / 基准 ${areaBase}㎡ × ${hwCfg.businessArea.maxScore}`,
  });

  const externalCount =
    (entry.hasHomeService ? 1 : 0) +
    (entry.hasLogisticsService ? 1 : 0) +
    (entry.hasSharedEquipment ? 1 : 0);
  const externalScore = clamp(externalCount * hwCfg.externalFacilities.pointsPerItem, 0, hwCfg.externalFacilities.maxScore);
  hwItems.push({
    key: 'externalFacilities',
    name: '配套服务',
    maxScore: hwCfg.externalFacilities.maxScore,
    score: r2(externalScore),
    detail: `${externalCount} 项（上门 ${entry.hasHomeService ? '有' : '无'}、物流 ${entry.hasLogisticsService ? '有' : '无'}、共享设备 ${entry.hasSharedEquipment ? '有' : '无'}）× ${hwCfg.externalFacilities.pointsPerItem}`,
  });

  const hardwareFacilities: ScoreDimensionResult = {
    key: 'hardwareFacilities',
    name: '硬件设施',
    maxScore: hwCfg.maxScore,
    subtotal: r2(clamp(hwItems.reduce((s, i) => s + i.score, 0), 0, hwCfg.maxScore)),
    items: hwItems,
  };

  // ===== 3. 运营情况（79分） =====
  const opItems: ScoreItemResult[] = [];
  const varietyBase = Math.max(0.01, toNum(entry.baselineCategoryVariety, b.categoryVarietySku ?? 20));
  const varietyCount = Math.max(0, toNum(entry.categoryVarietyCount ?? entry.categoryCount, 0));
  const varietyScore = clamp((varietyCount / varietyBase) * opCfg.category.maxScore, 0, opCfg.category.maxScore);
  opItems.push({
    key: 'category',
    name: '品类',
    maxScore: opCfg.category.maxScore,
    score: r2(varietyScore),
    detail: `现场 SKU/服务种类 ${varietyCount} / 基准 ${varietyBase} × ${opCfg.category.maxScore}`,
  });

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

  const revenue = Math.max(0, toNum(entry.averageRevenue3Years, 0));
  const efficiencyArea = toNum(entry.businessArea, 0) > 0 ? toNum(entry.businessArea, 0) : convertedArea;
  const efficiencyValue = efficiencyArea > 0 ? revenue / efficiencyArea : 0;
  const efficiencyBase = Math.max(0.01, toNum(entry.baselineEfficiency, b.areaEfficiency ?? 5));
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

  // 满意度：官方评分表口径 S = 清点评×2 + 二级单位评分（10 分制，合计 20 分）
  const satCfg = opCfg.satisfaction;
  const checkRaw = Math.max(0, toNum(entry.checkScore, 0));
  const deptRawInput = Math.max(0, toNum(entry.departmentEvaluationScore, 0));
  const deptRaw = deptRawInput > 10 ? deptRawInput / 10 : deptRawInput;
  const satisfactionScore = clamp(checkRaw * 2 + deptRaw, 0, satCfg.maxScore);
  opItems.push({
    key: 'satisfaction',
    name: '满意度',
    maxScore: satCfg.maxScore,
    score: r2(satisfactionScore),
    detail: `清点评 ${checkRaw}×2 + 二级单位评分 ${deptRawInput}（10 分制） = ${r2(satisfactionScore)}`,
  });

  const complaints = Math.max(0, toNum(entry.complaintsCount, 0));
  const resolved = Math.max(0, toNum(entry.resolvedCount, 0));
  const complaintDenominator = Math.min(efficiencyValue, 3);
  const complaintRaw =
    efficiencyValue > 0
      ? (-complaints * opCfg.complaint.unresolvedPenalty + resolved * opCfg.complaint.resolvedBonus) /
        Math.max(0.01, complaintDenominator)
      : -complaints * opCfg.complaint.unresolvedPenalty + resolved * opCfg.complaint.resolvedBonus;
  const complaintScore = clamp(complaintRaw, opCfg.complaint.minScore, 0);
  opItems.push({
    key: 'complaint',
    name: '投诉扣分项',
    maxScore: 0,
    score: r2(complaintScore),
    detail: `(-${complaints}×${opCfg.complaint.unresolvedPenalty} + ${resolved}×${opCfg.complaint.resolvedBonus}) / min(坪效 ${r2(efficiencyValue)}, 3)，下限 ${opCfg.complaint.minScore}`,
  });

  // 监管问题（50分）：S = 10 - a*4 + 20p + 20*(g/100)；非食品：(10 - a*4 + 20*(g/100)) / 30 × 50
  const regCfg: any = opCfg.regulatory;
  const r26 = regCfg.v2026 || {};
  const professionalBase = toNum(r26.professionalBase, 10);
  const adminPenaltyRate = toNum(r26.adminPenalty, 4);
  const foodWeight = toNum(r26.foodSafetyWeight, 20);
  const orderWeight = toNum(r26.businessOrderWeight, 20);
  const nonFoodRescale = toNum(r26.nonFoodRescale, 50 / 30);
  const adminPenaltyCount = Math.max(0, toNum(entry.adminPenaltyCount ?? entry.penaltyCount, 0));
  const orderScore = clamp(toNum(entry.businessOrderScore ?? entry.businessOrderDailyScore, 0), 0, 100);
  const foodRaw = entry.foodSafetyScore;
  const foodText = String(entry.foodInvolvement ?? '');
  const isNonFood =
    /非食品|不含食品|无食品/.test(foodText) ||
    foodText === '否' ||
    (foodRaw === undefined || foodRaw === null || foodRaw === '' || String(foodRaw).trim() === '/' || String(foodRaw).trim() === '');
  const foodPercent = isNonFood ? 0 : clamp(toNum(foodRaw, 0) / 100, 0, 1);
  let regulatoryRaw: number;
  let regulatoryDetail: string;
  if (isNonFood) {
    regulatoryRaw =
      ((professionalBase - adminPenaltyCount * adminPenaltyRate + orderWeight * (orderScore / 100)) / 30) * 50;
    regulatoryDetail = `非食品单位：[${professionalBase} - 行政处罚 ${adminPenaltyCount}×${adminPenaltyRate} + ${orderWeight}×(${orderScore}/100)] / 30 × 50`;
  } else {
    regulatoryRaw =
      professionalBase - adminPenaltyCount * adminPenaltyRate + foodWeight * foodPercent + orderWeight * (orderScore / 100);
    regulatoryDetail = `食品单位：${professionalBase} - 行政处罚 ${adminPenaltyCount}×${adminPenaltyRate} + 食安 ${foodWeight}×${r2(foodPercent)} + 商贸秩序 ${orderWeight}×(${orderScore}/100)`;
  }
  const regMin = toNum(r26.minScore ?? regCfg.minScore, 0);
  const regulatoryScore = clamp(regulatoryRaw, regMin, regCfg.baseScore);
  opItems.push({
    key: 'regulatory',
    name: '监管问题',
    maxScore: regCfg.baseScore,
    score: r2(regulatoryScore),
    detail: `${regulatoryDetail}（上限 ${regCfg.baseScore}，下限 ${regMin}）`,
  });

  const operationStatus: ScoreDimensionResult = {
    key: 'operationStatus',
    name: '运营情况',
    maxScore: opCfg.maxScore,
    // 投诉项可为负分，下限不截断；上限不超过维度满分
    subtotal: r2(Math.min(opItems.reduce((s, i) => s + i.score, 0), opCfg.maxScore)),
    items: opItems,
  };

  // ===== 4. 专项加减分、总分与等级 =====
  const specialResult = calculateSpecialV2026(special, standard);
  const rawBase = enterpriseStrength.subtotal + hardwareFacilities.subtotal + operationStatus.subtotal;
  const baseScore = round2(clamp(rawBase, 0, standard.totalBaseScore));
  const rawTotalScore = round2(clamp(rawBase + specialResult.netScore, 0, standard.totalBaseScore));
  // 核对规则：89.5 分（含）以上统一标注为 90 分（刚好达到 A 线）
  const roundedToNinety = rawTotalScore >= 89.5 && rawTotalScore < 90;
  const totalScore = roundedToNinety ? 90 : rawTotalScore;

  const sortedThresholds = [...standard.gradeThresholds].sort((a, b) => b.minScore - a.minScore);
  const baseGrade = (sortedThresholds.find(t => totalScore >= t.minScore)?.grade ?? 'D') as Grade;

  // 官方汇总表等级完全按总分阈值判定，不额外执行专项降级；责任事故仍直接评级
  let finalGrade = baseGrade;
  let directGrade: Grade | undefined;
  let gradeOverrideReason: string | undefined;

  // 责任事故直接评级 E（支持录入字段或专项规则项）
  const directRules: any[] = (standard as any).directFailRules || [];
  for (const rule of directRules) {
    const fieldValue = rule.field ? entry[rule.field] : undefined;
    const matchedSpecial = specialResult.items.some(i => i.ruleName === rule.name || i.ruleName.includes(rule.name));
    if (isTrue(fieldValue) || matchedSpecial) {
      directGrade = (rule.grade || 'E') as Grade;
      finalGrade = directGrade;
      gradeOverrideReason = `${rule.code || ''} ${rule.name}：直接评级 ${directGrade}`;
      break;
    }
  }

  const finalThreshold = standard.gradeThresholds.find(t => t.grade === finalGrade);
  return {
    year: standard.year,
    standardVersion: standard.version,
    standardName: standard.name,
    calculatorVersion: 'v2026-autumn',
    dimensions: { enterpriseStrength, hardwareFacilities, operationStatus },
    baseScore,
    special: specialResult,
    rawTotalScore,
    scoreAdjustNote: roundedToNinety ? '89.5分（含）以上按90分标注' : undefined,
    totalScore,
    baseGrade,
    finalGrade,
    grade: finalGrade,
    gradeLabel: finalThreshold?.label ?? finalGrade,
    gradeColor: finalThreshold?.color ?? '#52c41a',
    gradeThresholds: standard.gradeThresholds,
    directGrade,
    gradeOverrideReason,
    calculatedAt: new Date().toISOString(),
  };
}
