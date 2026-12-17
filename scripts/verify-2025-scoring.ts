// 2025 年度评分公式验证脚本
// 运行：npx -y tsx scripts/verify-2025-scoring.ts

import { calculateMerchantScore } from '../src/lib/scoring/calculate';
import { getBuiltinStandard } from '../src/lib/scoring/standards';
import type { ScoreCalculationResult } from '../src/lib/scoring/types';

const standard = getBuiltinStandard(2025);
if (!standard) throw new Error('缺少 2025 年度评分标准');

const referenceDate = new Date('2025-06-01T00:00:00.000Z');
const baseEntry = {
  isChainStore: true,
  totalRegisteredCapital: 3000,
  projectRegisteredCapital: 3000,
  businessYears: 6,
  brandScore: 100,
  businessType: '国有企业',
  socialInsuranceCount: 100,
  missingDocuments: 0,
  missingProfessionalStaff: 0,
  professionalTraining: '持证上岗',
  indoorArea: 100,
  outdoorArea: 0,
  decorationCost: 60,
  equipmentCost: 40,
  renovationDate: '2025-06-01',
  hasHomeService: true,
  hasLogisticsService: true,
  hasSharedEquipment: true,
  categoryVarietyCount: 20,
  priceEvaluationMethod: '对比表',
  priceComparisonRatio: 1,
  noPriceTagCount: 0,
  has24HourService: true,
  averageRevenue3Years: 100,
  businessArea: 20,
  publicReviewScore: 5,
  checkScore: 5,
  departmentEvaluationScore: 100,
  publicSatisfactionScore: 10,
  complaintsCount: 0,
  resolvedCount: 0,
  foodSafetyScore: 100,
  fireSafetySeriousCount: 0,
  fireSafetyGeneralCount: 0,
  businessOrderSeriousCount: 0,
  businessOrderGeneralCount: 0,
};

let passed = 0;
let failed = 0;

function assert(name: string, actual: number | string, expected: number | string, tolerance = 0.01) {
  const ok = typeof expected === 'number' && typeof actual === 'number'
    ? Math.abs(actual - expected) <= tolerance
    : actual === expected;
  if (ok) {
    passed++;
    console.log(`PASS | ${name} | ${actual}`);
  } else {
    failed++;
    console.error(`FAIL | ${name} | actual=${actual} expected=${expected}`);
  }
}

function itemScore(result: ScoreCalculationResult, dimKey: 'enterpriseStrength' | 'hardwareFacilities' | 'operationStatus', itemKey: string) {
  const item = result.dimensions[dimKey].items.find(i => i.key === itemKey);
  if (!item) throw new Error(`未找到评分项 ${dimKey}.${itemKey}`);
  return item.score;
}

// 1. 满分样例
const full = calculateMerchantScore(baseEntry, standard, null, { referenceDate });
assert('满分：企业实力小计', full.dimensions.enterpriseStrength.subtotal, 22);
assert('满分：硬件设施小计', full.dimensions.hardwareFacilities.subtotal, 10);
assert('满分：运营情况小计', full.dimensions.operationStatus.subtotal, 68);
assert('满分：总分', full.totalScore, 100);
assert('满分：等级', full.finalGrade, 'A');

// 2. 单项公式核对
assert('注册资金（连锁满额）', itemScore(full, 'enterpriseStrength', 'registeredCapital'), 5);
assert('经营年限（6年满额）', itemScore(full, 'enterpriseStrength', 'businessYears'), 3);
assert('商业品牌', itemScore(full, 'enterpriseStrength', 'brand'), 3);
assert('企业类型（国有企业）', itemScore(full, 'enterpriseStrength', 'enterpriseType'), 4);
assert('社保人数（100人满额）', itemScore(full, 'enterpriseStrength', 'socialInsurance'), 2);
assert('管理规范（连锁齐全+持证）', itemScore(full, 'enterpriseStrength', 'managementStandard'), 5);
assert('经营面积（100㎡）', itemScore(full, 'hardwareFacilities', 'businessArea'), 2);
assert('基础投入（满额新店）', itemScore(full, 'hardwareFacilities', 'basicInvestment'), 5);
assert('外部设施（3项）', itemScore(full, 'hardwareFacilities', 'externalFacilities'), 3);
assert('品类（20种满额）', itemScore(full, 'operationStatus', 'category'), 5);
assert('价格（对比表 1×6 + 连锁2）', itemScore(full, 'operationStatus', 'price'), 8);
assert('时效（24小时）', itemScore(full, 'operationStatus', 'timeliness'), 1);
assert('坪效（5万/㎡满额）', itemScore(full, 'operationStatus', 'areaEfficiency'), 8);
assert('满意度（全渠道满分）', itemScore(full, 'operationStatus', 'satisfaction'), 20);
assert('投诉（无投诉）', itemScore(full, 'operationStatus', 'complaint'), 0);
assert('监管问题（食安100%无违规）', itemScore(full, 'operationStatus', 'regulatory'), 26);

// 3. 业务规则细项
const nonChain = calculateMerchantScore(
  { ...baseEntry, isChainStore: false, totalRegisteredCapital: 3000, projectRegisteredCapital: 1500 },
  standard,
  null,
  { referenceDate }
);
assert('注册资金（非连锁总公司按0计）', itemScore(nonChain, 'enterpriseStrength', 'registeredCapital'), 1.5);

const depreciation = calculateMerchantScore(
  { ...baseEntry, renovationDate: '2023-06-01' },
  standard,
  null,
  { referenceDate }
);
assert('基础投入（使用2年折旧 80%）', itemScore(depreciation, 'hardwareFacilities', 'basicInvestment'), 4);

const satisfactionPartial = calculateMerchantScore(
  { ...baseEntry, publicReviewScore: 4, checkScore: 0, departmentEvaluationScore: 0, publicSatisfactionScore: 0 },
  standard,
  null,
  { referenceDate }
);
assert('满意度（仅大众点评4分按5分制归一）', itemScore(satisfactionPartial, 'operationStatus', 'satisfaction'), (4 * (4 / 5) / 12) * 20);

const complaintCase = calculateMerchantScore(
  { ...baseEntry, complaintsCount: 4, resolvedCount: 2 },
  standard,
  null,
  { referenceDate }
);
assert('投诉扣分（4投诉2解决，坪效5）', itemScore(complaintCase, 'operationStatus', 'complaint'), -1.6);

const regulatoryCase = calculateMerchantScore(
  { ...baseEntry, fireSafetySeriousCount: 1, fireSafetyGeneralCount: 2, foodSafetyScore: 80, businessOrderSeriousCount: 1, businessOrderGeneralCount: 3 },
  standard,
  null,
  { referenceDate }
);
assert('监管问题（26-2-2-2-2-3）', itemScore(regulatoryCase, 'operationStatus', 'regulatory'), 15);

const complaintFloor = calculateMerchantScore(
  { ...baseEntry, complaintsCount: 30, resolvedCount: 0 },
  standard,
  null,
  { referenceDate }
);
assert('投诉扣分下限 -10', itemScore(complaintFloor, 'operationStatus', 'complaint'), -10);

// 4. 加减分与降级
const repeatCase = calculateMerchantScore(
  baseEntry,
  standard,
  { scoreItems: [{ ruleName: '重复问题', points: -15, status: 'active' }] },
  { referenceDate }
);
assert('重复问题：总分 85', repeatCase.totalScore, 85);
assert('重复问题：分数等级 B', repeatCase.baseGrade, 'B');
assert('重复问题：降一级后 C', repeatCase.finalGrade, 'C');

const refusedCase = calculateMerchantScore(
  baseEntry,
  standard,
  { scoreItems: [{ ruleName: '抗拒检查/拒不整改', points: -30, status: 'active' }] },
  { referenceDate }
);
assert('抗拒检查：总分 70', refusedCase.totalScore, 70);
assert('抗拒检查：分数等级 C', refusedCase.baseGrade, 'C');
assert('抗拒检查：降两级后 D', refusedCase.finalGrade, 'D');

// 5. 等级边界（小数无空洞）
const boundary90 = calculateMerchantScore(baseEntry, standard, { scoreItems: [{ ruleName: '商业规划', points: -10, status: 'active' }] }, { referenceDate });
assert('90 分 → A', boundary90.finalGrade, 'A');
const boundary895 = calculateMerchantScore(baseEntry, standard, { scoreItems: [{ ruleName: '商业规划', points: -10.5, status: 'active' }] }, { referenceDate });
assert('89.5 分 → B（无等级空洞）', boundary895.finalGrade, 'B');
const boundary75 = calculateMerchantScore(baseEntry, standard, { scoreItems: [{ ruleName: '测试项', points: -25, status: 'active' }] }, { referenceDate });
assert('75 分 → B', boundary75.finalGrade, 'B');
const boundary60 = calculateMerchantScore(baseEntry, standard, { scoreItems: [{ ruleName: '测试项', points: -40, status: 'active' }] }, { referenceDate });
assert('60 分 → C', boundary60.finalGrade, 'C');
const boundary5999 = calculateMerchantScore(baseEntry, standard, { scoreItems: [{ ruleName: '测试项', points: -40.01, status: 'active' }] }, { referenceDate });
assert('59.99 分 → D', boundary5999.finalGrade, 'D');

console.log(`\n总结：通过 ${passed} 项，失败 ${failed} 项`);
if (failed > 0) process.exit(1);
