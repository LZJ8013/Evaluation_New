import { ObjectId } from 'mongodb';

// 评价批次信息
export interface EvaluationBatch {
  _id?: ObjectId;
  batchId: string; // 批次编号，如 "2025-spring"
  name: string; // 批次名称，如 "2025年春季学期"
  year: number; // 年份
  semester: 'spring' | 'autumn'; // 学期：春季或秋季
  status: 'active' | 'completed' | 'draft'; // 状态：进行中、已完成、草稿
  startDate: Date; // 评价开始时间
  endDate?: Date; // 评价结束时间
  description?: string; // 批次描述
  evaluator?: string; // 评价员
  targetMerchants?: string[]; // 目标商户
  isTest?: boolean; // 是否为测试批次（测试批次不占用学期唯一名额，也不进入数据大屏统计）
  archivedAt?: Date; // 批次结束统一归档时间
  archiveCount?: number; // 已归档商户数量
  createdAt: Date;
  updatedAt: Date;
}

// 主评价数据（企业实力、硬件设施、运营情况）
export interface MainEvaluation {
  _id?: ObjectId;
  batchId: string; // 关联评价批次
  merchantNumber: string; // 关联商户编号
  merchantName: string; // 商户名称（冗余字段，便于查询）
  
  // 企业实力评价
  enterpriseStrength: {
    score: number; // 得分
    maxScore: number; // 满分
    details: {
      qualification: number; // 资质情况
      management: number; // 管理水平
      reputation: number; // 信誉状况
      [key: string]: number; // 其他细项
    };
    notes?: string; // 备注
  };
  
  // 硬件设施评价
  hardwareFacilities: {
    score: number;
    maxScore: number;
    details: {
      equipment: number; // 设备设施
      environment: number; // 环境卫生
      safety: number; // 安全设施
      [key: string]: number;
    };
    notes?: string;
  };
  
  // 运营情况评价
  operationStatus: {
    score: number;
    maxScore: number;
    details: {
      service: number; // 服务质量
      compliance: number; // 规范经营
      efficiency: number; // 运营效率
      [key: string]: number;
    };
    notes?: string;
  };
  
  // 总分
  totalScore: number;
  maxTotalScore: number;
  
  // 评价等级
  grade: 'A' | 'B' | 'C' | 'D';
  
  // 评价人员
  evaluator: string;
  evaluatedAt: Date;
  
  createdAt: Date;
  updatedAt: Date;
}

// 升降级记录
export interface UpgradeDowngradeRecord {
  _id?: ObjectId;
  batchId: string; // 关联评价批次
  merchantNumber: string; // 关联商户编号
  merchantName: string; // 商户名称
  
  type: 'upgrade' | 'downgrade'; // 升级或降级
  category: string; // 升降级类别
  reason: string; // 升降级原因
  description: string; // 详细描述
  
  // 分值影响
  scoreImpact: number; // 分值变化（正数为加分，负数为扣分）
  
  // 审核状态
  status: 'pending' | 'approved' | 'rejected';
  
  // 审核信息
  reviewer?: string; // 审核人
  reviewedAt?: Date; // 审核时间
  reviewNotes?: string; // 审核备注
  
  // 记录人员
  recorder: string; // 记录人
  recordedAt: Date; // 记录时间
  
  createdAt: Date;
  updatedAt: Date;
}

// 创建主评价数据的输入类型
export interface CreateMainEvaluationInput {
  batchId: string;
  merchantNumber: string;
  merchantName: string;
  enterpriseStrength: MainEvaluation['enterpriseStrength'];
  hardwareFacilities: MainEvaluation['hardwareFacilities'];
  operationStatus: MainEvaluation['operationStatus'];
  totalScore: number;
  maxTotalScore: number;
  grade: 'A' | 'B' | 'C' | 'D';
  evaluator: string;
  evaluatedAt: Date;
}

// 更新主评价数据的输入类型
export interface UpdateMainEvaluationInput {
  enterpriseStrength?: MainEvaluation['enterpriseStrength'];
  hardwareFacilities?: MainEvaluation['hardwareFacilities'];
  operationStatus?: MainEvaluation['operationStatus'];
  totalScore?: number;
  maxTotalScore?: number;
  grade?: 'A' | 'B' | 'C' | 'D';
  evaluator?: string;
  evaluatedAt?: Date;
}

// 创建升降级记录的输入类型
export interface CreateUpgradeDowngradeInput {
  batchId: string;
  merchantNumber: string;
  merchantName: string;
  type: 'upgrade' | 'downgrade';
  category: string;
  reason: string;
  description: string;
  scoreImpact: number;
  recorder: string;
  recordedAt: Date;
}

// 更新升降级记录的输入类型
export interface UpdateUpgradeDowngradeInput {
  type?: 'upgrade' | 'downgrade';
  category?: string;
  reason?: string;
  description?: string;
  scoreImpact?: number;
  status?: 'pending' | 'approved' | 'rejected';
  reviewer?: string;
  reviewedAt?: Date;
  reviewNotes?: string;
}

// 创建评价批次的输入类型
export interface CreateEvaluationBatchInput {
  batchId: string;
  name: string;
  year: number;
  semester: 'spring' | 'autumn';
  startDate: Date;
  endDate?: Date;
  description?: string;
  evaluator?: string;
  status?: 'active' | 'completed' | 'draft';
  targetMerchants?: string[];
  isTest?: boolean; // 测试批次：允许与正式批次同一学期共存
}

// 更新评价批次的输入类型
export interface UpdateEvaluationBatchInput {
  name?: string;
  status?: 'active' | 'completed' | 'draft';
  startDate?: Date;
  endDate?: Date | null;
  description?: string;
  evaluator?: string;
}

// 评价批次统计摘要（按批次年度+学期名册与评价数据实时聚合）
export interface EvaluationBatchStats {
  totalMerchants: number; // 该学期商户名册总数
  evaluatedMerchants: number; // 已录入评价的商户数（含草稿）
  completedMerchants: number; // 已完成算分的商户数
  draftMerchants: number; // 仅录入未算分的商户数
  unevaluatedMerchants: number; // 未评价商户数
  scoredMerchants: number; // 已生成评分结果的商户数
  zeroScoreMerchants?: number; // 历史 0 分占位（未评分）商户数，不计入平均分与等级分布
  averageScore: number; // 已算分商户平均分
  completionRate: number; // 评价完成率（已评价/名册总数）
  gradeDistribution: Record<string, number>; // 等级分布
  ruleStatus?: 'draft' | 'locked'; // 该学期评分规则状态
  ruleVersion?: string;
  ruleName?: string;
  archiveCount: number; // 已归档商户数
  rosterReady: boolean; // 该学期商户名册是否已导入
}

// 带统计摘要的评价批次
export interface EvaluationBatchWithStats extends EvaluationBatch {
  stats?: EvaluationBatchStats;
}