import { ObjectId } from 'mongodb';

// 评价录入数据模型
export interface EvaluationEntry {
  _id?: ObjectId
  entryId: string // 录入编号
  batchId: string // 批次ID
  year: number // 考核年度
  semester?: 'spring' | 'autumn' // 学期：spring 春 / autumn 秋（对应年度评分标准 scoring_standards.year）
  merchantNumber: string // 商户编号（关联商户信息，不重复录入商户名称等基础信息）
  merchantSnapshot?: Record<string, any> // 评价时冻结的商户年度信息快照
  
  // 基本信息
  merchantShortName: string // 商户简称
  secondaryCategory?: string // 二级业态分类（用于分类基准值匹配）
  businessYears?: number // 经营年限（年，可由开始经营日期计算或直接填写）
  brandName?: string // 所属商业品牌名称
  brandScore?: number // 商业品牌评价得分 q
  professionalTraining?: string // 专业人才情况（持证上岗/无培训/无任命等）
  totalRegisteredCapital: number // 总公司注册资金（万元）
  projectRegisteredCapital: number // 本项目注册资金（万元）
  // 2026 秋季起支持字段（兼容不同学期口径）
  totalPaidInCapital?: number // 总公司实缴资金（万元）
  paidInCapital?: number // 本项目实缴资金（万元）
  brandRatingScore?: number // 商业品牌直接评分（0-3）
  adminPenaltyCount?: number // 专业领域行政处罚数量
  businessOrderScore?: number // 商贸秩序日常检查得分（0-100）
  responsibleAccident?: boolean | string // 是否发生责任事故（直接评级 E）
  foodInvolvement?: string // 是否涉及食品（是/否，决定监管问题计分口径）
  // 评分基准值（评分表按二级分类给出的分母，测试录入时可从正式评分表带出）
  baselineCapitalTotal?: number // 总公司注册资金基准（万元）
  baselineCapitalProject?: number // 本项目注册资金基准（万元）
  baselineArea?: number // 经营面积基准（㎡）
  baselineCategoryVariety?: number // 品类（SKU/服务种类）基准
  baselineEfficiency?: number // 坪效基准（万元/㎡）
  baselineSocial?: number // 社保人数基准（人）
  baselineSocialMax?: number // 社保项满分
  baselinePriceMin?: number // 同类别最低均价基准
  campusBusinessStartDate: string // 在校内开始经营日期
  businessType: string // 企业性质（注：此字段与商户模型中的businessScope不同，表示企业性质而非经营项目）
  socialInsuranceCount: number // 社保缴纳人数(人)
  missingDocuments: number // 缺少文件项目数量（项）
  isChainStore: boolean // 是否连锁企业
  missingProfessionalStaff: number // 缺少专业人员项数
  
  // 面积信息
  indoorArea: number // 室内面积（㎡）
  outdoorArea: number // 室外面积（㎡）
  totalArea: number // 总面积（㎡）
  
  // 投入信息
  decorationCost: number // 门店装修费用（万元）
  equipmentCost: number // 设备投入费用（万元）
  totalInvestment: number // 总投入（万元）（装修费用+设备投入费用，自动计算）
  unitAreaInvestment: number // 单位面积投入（万元/㎡）
  renovationDate: string // 装修改造日期
  depreciationRate: number // 折旧率（自动计算）
  
  // 服务能力
  hasHomeService: boolean // 是否有自主投入上门服务
  hasLogisticsService: boolean // 是否有自主投入物流配送
  hasSharedEquipment: boolean // 是否有自主投入共享设备
  publicPriceVarieties: number // 对外公示价格的商品种类数或服务种类数
  priceEvaluation: string // 评价商品价格
  has24HourService: boolean // 是否有24小时营业，自主送货小时达等措施计数
  
  // 价格评价详细信息
  priceEvaluationMethod?: string // 价格评价方式：'调研报告' | '对比表' | '其他'
  priceWeightedAverage?: number // 价格加权平均值 (用于调研报告方式)
  priceComparisonRatio?: number // 价格对比比值 B/b (用于对比表方式)
  noPriceTagCount?: number // 未明码标价次数
  
  // 经营数据
  averageRevenue3Years: number // 近三年营业额均值(万元)
  businessArea: number // 经营面积
  areaEfficiency: number // 坪效值
  
  // 评价分数
  publicSatisfactionScore: number // 群众满意度调查分值
  publicReviewScore: number // 大众点评分值
  checkScore: number // 清点评分值
  departmentEvaluationScore: number // 二级单位评价百分制分值
  
  // 运营补充字段
  categoryVarietyCount?: number // 现场 SKU/服务品类数量（品类得分用）
  timelinessCount?: number // 24小时营业/小时达等措施计数

  // 违规情况
  complaintsCount: number // 校内/外投诉（件）
  resolvedCount: number // 整改、解决（件）
  seriousViolations: number // 严重违规行为（个，旧字段，监管问题兼容用）
  generalViolations: number // 一般违规行为（个，旧字段，监管问题兼容用）
  fireSafetySeriousCount?: number // 消防安全严重问题次数
  fireSafetyGeneralCount?: number // 消防安全一般问题次数
  businessOrderSeriousCount?: number // 商贸经营秩序严重问题次数
  businessOrderGeneralCount?: number // 商贸经营秩序一般问题次数
  foodSafetyScore: number // 食品安全评估分数百分比
  
  // 减分项
  hasUnlicensedOperation: boolean // 是否有无证经营
  hasRepeatedViolations: boolean // 是否有重复问题
  hasRefusedInspection: boolean // 是否抗拒检查
  hasFoodSafetyIncident: boolean // 是否有食品安全事故
  
  // 备注
  remarks: string // 备注
  
  // 录入状态
  status: 'draft' | 'submitted' | 'reviewed' | 'approved' | 'rejected' | 'completed'
  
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
  
  // 时间戳
  createdAt: Date
  updatedAt: Date
}

// 创建评价录入的输入类型
export interface CreateEvaluationEntryInput {
  batchId: string
  merchantNumber: string
  merchantShortName: string
  totalRegisteredCapital: number
  projectRegisteredCapital: number
  totalPaidInCapital?: number
  paidInCapital?: number
  brandRatingScore?: number
  adminPenaltyCount?: number
  businessOrderScore?: number
  responsibleAccident?: boolean | string
  foodInvolvement?: string
  baselineCapitalTotal?: number
  baselineCapitalProject?: number
  baselineArea?: number
  baselineCategoryVariety?: number
  baselineEfficiency?: number
  baselineSocial?: number
  baselineSocialMax?: number
  baselinePriceMin?: number
  campusBusinessStartDate: string
  businessType: string
  socialInsuranceCount: number
  missingDocuments: number
  isChainStore: boolean
  missingProfessionalStaff: number
  indoorArea: number
  outdoorArea: number
  totalArea: number
  decorationCost: number
  equipmentCost: number
  totalInvestment: number
  unitAreaInvestment: number
  renovationDate: string
  depreciationRate: number
  hasHomeService: boolean
  hasLogisticsService: boolean
  hasSharedEquipment: boolean
  publicPriceVarieties: number
  priceEvaluation: string
  has24HourService: boolean
  priceEvaluationMethod?: string
  priceWeightedAverage?: number
  priceComparisonRatio?: number
  noPriceTagCount?: number
  averageRevenue3Years: number
  businessArea: number
  areaEfficiency: number
  publicSatisfactionScore: number
  publicReviewScore: number
  checkScore: number
  departmentEvaluationScore: number
  complaintsCount: number
  resolvedCount: number
  seriousViolations: number
  generalViolations: number
  foodSafetyScore: number
  hasUnlicensedOperation: boolean
  hasRepeatedViolations: boolean
  hasRefusedInspection: boolean
  hasFoodSafetyIncident: boolean
  remarks: string
  entryPerson: string
  // 评分扩展字段（可选，按年度标准使用）
  secondaryCategory?: string
  businessYears?: number
  brandName?: string
  brandScore?: number
  professionalTraining?: string
  categoryVarietyCount?: number
  timelinessCount?: number
  fireSafetySeriousCount?: number
  fireSafetyGeneralCount?: number
  businessOrderSeriousCount?: number
  businessOrderGeneralCount?: number
}

// 更新评价录入的输入类型
export interface UpdateEvaluationEntryInput {
  merchantShortName?: string
  totalRegisteredCapital?: number
  projectRegisteredCapital?: number
  campusBusinessStartDate?: string
  businessType?: string
  socialInsuranceCount?: number
  missingDocuments?: number
  isChainStore?: boolean
  missingProfessionalStaff?: number
  indoorArea?: number
  outdoorArea?: number
  totalArea?: number
  decorationCost?: number
  equipmentCost?: number
  totalInvestment?: number
  unitAreaInvestment?: number
  renovationDate?: string
  depreciationRate?: number
  priceEvaluationMethod?: string
  priceWeightedAverage?: number
  priceComparisonRatio?: number
  noPriceTagCount?: number
  hasHomeService?: boolean
  hasLogisticsService?: boolean
  hasSharedEquipment?: boolean
  publicPriceVarieties?: number
  priceEvaluation?: string
  has24HourService?: boolean
  averageRevenue3Years?: number
  businessArea?: number
  areaEfficiency?: number
  publicSatisfactionScore?: number
  publicReviewScore?: number
  checkScore?: number
  departmentEvaluationScore?: number
  complaintsCount?: number
  resolvedCount?: number
  seriousViolations?: number
  generalViolations?: number
  foodSafetyScore?: number
  remarks?: string
  status?: EvaluationEntry['status']
  lastModifiedBy?: string
  secondaryCategory?: string
  businessYears?: number
  brandName?: string
  brandScore?: number
  brandRatingScore?: number
  adminPenaltyCount?: number
  businessOrderScore?: number
  responsibleAccident?: boolean | string
  foodInvolvement?: string
  totalPaidInCapital?: number
  paidInCapital?: number
  baselineCapitalTotal?: number
  baselineCapitalProject?: number
  baselineArea?: number
  baselineCategoryVariety?: number
  baselineEfficiency?: number
  baselineSocial?: number
  baselineSocialMax?: number
  baselinePriceMin?: number
  professionalTraining?: string
  categoryVarietyCount?: number
  timelinessCount?: number
  fireSafetySeriousCount?: number
  fireSafetyGeneralCount?: number
  businessOrderSeriousCount?: number
  businessOrderGeneralCount?: number
  hasUnlicensedOperation?: boolean
  hasRepeatedViolations?: boolean
  hasRefusedInspection?: boolean
  hasFoodSafetyIncident?: boolean
  totalScore?: number
  grade?: string
  scoreCalculationDetails?: any
  completedAt?: string
}

// 审核评价录入的输入类型
export interface ReviewEvaluationEntryInput {
  reviewer: string;
  reviewNotes: string;
  reviewResult: 'approved' | 'rejected';
}

// 评价录入查询条件
export interface EvaluationEntryQuery {
  batchId?: string;
  batchIds?: string[]; // 批次别名（批次 _id 与批次编号）批量匹配
  year?: number;
  semester?: 'spring' | 'autumn';
  merchantNumber?: string;
  status?: EvaluationEntry['status'];
  entryPerson?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}

// 评价录入统计信息
export interface EvaluationEntryStats {
  total: number;
  byStatus: {
    draft: number;
    submitted: number;
    reviewed: number;
    approved: number;
    rejected: number;
  };
  byBatch: {
    batchId: string;
    batchName: string;
    count: number;
  }[];
  recentEntries: {
    date: string;
    count: number;
  }[];
}