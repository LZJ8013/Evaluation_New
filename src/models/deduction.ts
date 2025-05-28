import { ObjectId } from 'mongodb';

// 减分项类型
export type DeductionType = 
  | 'no_license' // 无证经营
  | 'repeated_issue' // 重复问题
  | 'inspection_resistance' // 抗拒检查
  | 'food_safety' // 食品安全事故
  | 'custom'; // 自定义减分项

// 减分项规则
export interface DeductionRule {
  _id?: ObjectId | string; // Allow string for frontend mock data
  type: DeductionType;
  name: string; // 减分项名称
  description: string; // 详细描述
  points: number; // 扣分值（负数）
  recoveryCondition: string; // 恢复条件
  recoveryPeriod: string; // 恢复周期（如：次年免除、整改半年后免除等）
  isActive: boolean; // 是否启用
  createdAt: Date;
  updatedAt: Date;
}

// 商户减分记录
export interface DeductionRecord {
  _id?: ObjectId | string; // Allow string for frontend mock data
  batchId: string; // 关联评价批次
  merchantId: string; // 关联商户编号
  merchantName: string; // 商户名称
  ruleId: string; // 关联减分规则ID
  ruleName: string; // 减分规则名称（冗余字段，便于查询）
  points: number; // 实际扣分值（负数）
  description: string; // 具体描述
  evidence?: string; // 证据（可以是文本描述或图片链接）
  status: 'active' | 'recovered' | 'cancelled'; // 状态：生效中、已恢复、已取消
  recoveredAt?: Date; // 恢复时间
  recoveryNotes?: string; // 恢复说明
  recorder: string; // 记录人
  recordedAt: Date; // 记录时间
  createdAt: Date;
  updatedAt: Date;
}

// 创建减分规则的输入类型
export interface CreateDeductionRuleInput {
  type: DeductionType;
  name: string;
  description: string;
  points: number;
  recoveryCondition: string;
  recoveryPeriod: string;
  isActive: boolean;
}

// 更新减分规则的输入类型
export interface UpdateDeductionRuleInput {
  type?: DeductionType;
  name?: string;
  description?: string;
  points?: number;
  recoveryCondition?: string;
  recoveryPeriod?: string;
  isActive?: boolean;
}

// 创建减分记录的输入类型
export interface CreateDeductionRecordInput {
  batchId: string;
  merchantId: string;
  merchantName: string;
  ruleId: string;
  ruleName: string;
  points: number;
  description: string;
  evidence?: string;
  recorder: string;
  recordedAt: Date;
}

// 更新减分记录的输入类型
export interface UpdateDeductionRecordInput {
  description?: string;
  evidence?: string;
  status?: 'active' | 'recovered' | 'cancelled';
  recoveredAt?: Date;
  recoveryNotes?: string;
}