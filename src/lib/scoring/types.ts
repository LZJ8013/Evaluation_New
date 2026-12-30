// 年度评分标准（算法文件）与算分结果的通用类型
// 每年一份 ScoringStandard 保存到 scoring_standards 集合（year 唯一），
// 对应年度的批次/录入/加减分/商户分值都通过 year 关联到该标准。

export type Grade = 'A' | 'B' | 'C' | 'D' | 'E';
export type Semester = 'spring' | 'autumn';

export interface GradeThreshold {
  grade: Grade;
  minScore: number;
  label: string;
  color: string;
}

export interface SatisfactionSourceConfig {
  field: string;
  label: string;
  max: number;
  weight: number;
}

export interface DeductionRuleConfig {
  code: string;
  name: string;
  points: number;
  pointsOptions?: number[];
  downgradeLevel: number;
  recoveryPeriod: string;
}

/** 一票否决条款：触发即直接判定等级（如 E） */
export interface DirectFailRuleConfig {
  code: string;
  name: string;
  field?: string;
  grade: Grade;
  description?: string;
}

/** 规则锁定/解锁审计记录 */
export interface StandardAuditEntry {
  at: string;
  action: 'lock' | 'unlock';
  operator: string;
  reason?: string;
  batchId?: string;
  batchName?: string;
}

export interface ScoringBaselines {
  registeredCapitalCap: number;
  socialInsuranceCap: number;
  businessYearsCap: number;
  brandScore: number;
  area: number;
  totalInvestment: number;
  unitInvestment: number;
  categoryVarietySku: number;
  areaEfficiency: number;
  [key: string]: any;
}

export interface ScoringStandard {
  year: number;
  semester?: Semester; // 学期：spring 春季 / autumn 秋季；规则按（年度 + 学期）管理
  /** 规则归属：formal 正式评价 / test 测试批次专用；两套规则互不影响 */
  variant?: 'formal' | 'test';
  /** 测试规则尚未单独保存时，当前继承正式规则（仅查询返回，不入库） */
  inherited?: boolean;
  calculatorVersion?: string; // 计算器版本：v2025 / v2026-autumn
  version: string;
  status?: 'draft' | 'locked'; // 规则状态：草稿可编辑；对应学期批次开始评价时锁定
  lockedAt?: string;
  lockedByBatchId?: string;
  lockedByBatchName?: string;
  /** 最近一次被最高管理员解锁的时间/操作人/原因 */
  unlockedAt?: string;
  unlockedBy?: string;
  /** 锁定/解锁审计记录（只由服务端写入） */
  auditLog?: StandardAuditEntry[];
  name: string;
  effectiveFrom: string;
  sourceDocument?: string;
  totalBaseScore: number;
  gradeThresholds: GradeThreshold[];
  gradeOrder: Grade[];
  baselines: ScoringBaselines;
  enterpriseStrength: {
    maxScore: number;
    registeredCapital: { maxScore: number; totalWeight: number; projectWeight: number };
    businessYears: { maxScore: number; fullYears: number };
    brand: { maxScore: number };
    enterpriseType: { maxScore: number; scores: Record<string, number>; defaultScore: number };
    socialInsurance: { maxScore: number };
    managementStandard: {
      maxScore: number;
      documents: {
        maxScore: number;
        chainFullScore: number;
        independentFullScore: number;
        perMissing: number;
      };
      professionalStaff: {
        maxScore: number;
        baseScores: Record<string, number>;
        defaultBaseScore: number;
        perMissing: number;
      };
    };
  };
  hardwareFacilities: {
    maxScore: number;
    businessArea: { maxScore: number; indoorWeight: number; outdoorWeight: number };
    basicInvestment: { maxScore: number; annualDepreciation: number };
    externalFacilities: { maxScore: number; pointsPerItem: number };
  };
  operationStatus: {
    maxScore: number;
    category: { maxScore: number };
    price: {
      maxScore: number;
      surveyBaseScore: number;
      comparisonBaseScore: number;
      otherBaseScore: number;
      chainBonus: number;
      perNoPriceTag: number;
    };
    timeliness: { maxScore: number };
    areaEfficiency: { maxScore: number };
    satisfaction: { maxScore: number; sources: SatisfactionSourceConfig[] };
    complaint: {
      minScore: number;
      unresolvedPenalty: number;
      resolvedBonus: number;
    };
    regulatory: {
      baseScore: number;
      fireSeriousPenalty: number;
      fireGeneralPenalty: number;
      foodSafetyMaxPenalty: number;
      orderSeriousPenalty: number;
      orderGeneralPenalty: number;
      minScore: number;
      v2026?: Record<string, number>;
    };
  };
  deductionRules: DeductionRuleConfig[];
  directFailRules?: DirectFailRuleConfig[];
}

export interface SpecialScoreItemInput {
  ruleId?: string;
  ruleName?: string;
  ruleType?: string;
  points: number;
  status?: string;
  description?: string;
}

export interface SpecialScoreInput {
  scoreItems?: SpecialScoreItemInput[];
  netPoints?: number;
}

export interface ScoringEntryInput {
  [key: string]: any;
}

export interface ScoreItemResult {
  key: string;
  name: string;
  maxScore: number;
  score: number;
  detail: string;
}

export interface ScoreDimensionResult {
  key: 'enterpriseStrength' | 'hardwareFacilities' | 'operationStatus';
  name: string;
  maxScore: number;
  subtotal: number;
  items: ScoreItemResult[];
}

export interface SpecialScoreResult {
  items: Array<{
    ruleName: string;
    points: number;
    officialRule?: string;
    downgradeLevel: number;
  }>;
  totalBonus: number;
  totalDeduction: number;
  netScore: number;
  downgradeLevel: number;
  downgradeReasons: string[];
}

export interface ScoreCalculationResult {
  year: number;
  standardVersion: string;
  standardName: string;
  calculatorVersion?: string;
  directGrade?: Grade;
  gradeOverrideReason?: string;
  dimensions: {
    enterpriseStrength: ScoreDimensionResult;
    hardwareFacilities: ScoreDimensionResult;
    operationStatus: ScoreDimensionResult;
  };
  baseScore: number;
  special: SpecialScoreResult;
  rawTotalScore?: number;
  scoreAdjustNote?: string;
  totalScore: number;
  baseGrade: Grade;
  finalGrade: Grade;
  grade: Grade;
  gradeLabel: string;
  gradeColor: string;
  gradeThresholds: GradeThreshold[];
  calculatedAt: string;
}
