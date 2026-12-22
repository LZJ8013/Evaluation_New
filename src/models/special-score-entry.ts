import { ObjectId } from 'mongodb';

// 专项分数录入项目类型
export type SpecialScoreType = 
  | 'deduction' // 减分项
  | 'bonus' // 加分项

// 专项分数录入项目
export interface SpecialScoreItem {
  ruleId: string // 关联规则ID（减分规则或加分规则）
  ruleName: string // 规则名称
  ruleType: SpecialScoreType // 规则类型
  points: number // 分数（正数为加分，负数为减分）
  description: string // 具体描述
  evidence?: string // 证据（可以是文本描述或图片链接）
  status: 'active' | 'recovered' | 'cancelled' // 状态：生效中、已恢复、已取消
  recoveredAt?: Date // 恢复时间
  recoveryNotes?: string // 恢复说明
}

// 专项分数录入数据模型
export interface SpecialScoreEntry {
  _id?: ObjectId
  entryId: string // 录入编号
  batchId: string // 批次ID
  year: number // 考核年度（对应年度评分标准）
  merchantNumber: string // 商户编号
  merchantName: string // 商户名称
  
  // 评价信息
  evaluationDate: Date // 评价日期
  evaluationPeriod: string // 评价周期（如：2024年第一季度）
  
  // 专项分数项目列表
  scoreItems: SpecialScoreItem[]
  
  // 汇总信息
  totalDeductionPoints: number // 总减分
  totalBonusPoints: number // 总加分
  netPoints: number // 净分数（总加分 - 总减分）
  
  // 录入状态
  status: 'draft' | 'submitted' | 'reviewed' | 'approved' | 'rejected'
  
  // 审核信息
  reviewInfo?: {
    reviewer: string // 审核人
    reviewedAt: Date // 审核时间
    reviewNotes: string // 审核备注
    reviewResult: 'approved' | 'rejected' // 审核结果
  }
  
  // 录入人员信息
  entryInfo: {
    entryPerson: string // 录入人
    entryDate: Date // 录入时间
    lastModifiedBy?: string // 最后修改人
    lastModifiedAt?: Date // 最后修改时间
  }
  
  // 备注
  remarks?: string // 备注
  
  // 时间戳
  createdAt: Date
  updatedAt: Date
}

// 创建专项分数录入的输入类型
export interface CreateSpecialScoreEntryInput {
  batchId: string
  merchantNumber: string
  merchantName: string
  evaluationDate: Date
  evaluationPeriod: string
  scoreItems: Omit<SpecialScoreItem, 'status' | 'recoveredAt' | 'recoveryNotes'>[]
  entryPerson: string
  remarks?: string
}

// 更新专项分数录入的输入类型
export interface UpdateSpecialScoreEntryInput {
  merchantNumber?: string
  merchantName?: string
  evaluationDate?: Date
  evaluationPeriod?: string
  scoreItems?: SpecialScoreItem[]
  status?: 'draft' | 'submitted' | 'reviewed' | 'approved' | 'rejected'
  lastModifiedBy?: string
  remarks?: string
}

// 专项分数录入查询参数
export interface SpecialScoreEntryQuery {
  batchId?: string
  year?: number
  semester?: string
  merchantNumber?: string
  merchantName?: string
  status?: 'draft' | 'submitted' | 'reviewed' | 'approved' | 'rejected'
  entryPerson?: string
  evaluationDateFrom?: Date
  evaluationDateTo?: Date
  page?: number
  limit?: number
}

// 专项分数录入统计信息
export interface SpecialScoreEntryStats {
  totalEntries: number
  draftEntries: number
  submittedEntries: number
  reviewedEntries: number
  approvedEntries: number
  rejectedEntries: number
  totalDeductionPoints: number
  totalBonusPoints: number
  averageNetPoints: number
}