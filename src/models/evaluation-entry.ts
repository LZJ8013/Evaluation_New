import { ObjectId } from 'mongodb';

// 评价录入数据模型
export interface EvaluationEntry {
  _id?: ObjectId;
  entryId: string; // 录入编号，格式：ENTRY-YYYYMMDD-XXXX
  batchId: string; // 关联评价批次编号
  merchantCode: string; // 商户编号（关联商户信息，不存储重复信息）
  
  // 基本信息（从商户信息获取，这里只存储录入时的快照）
  merchantSnapshot: {
    name: string; // 商户名称
    category: string; // 商户分类
    contactPerson: string; // 联系人
    phone: string; // 联系电话
  };
  
  // 企业基本信息
  businessInfo: {
    registeredCapital: number; // 注册资本（万元）
    businessYears: number; // 经营年限
    brandName: string; // 品牌名称
    businessType: string; // 企业性质
  };
  
  // 人员和文件信息
  staffAndFiles: {
    socialInsuranceCount: number; // 社保缴纳人数
    hasBusinessLicense: boolean; // 是否有营业执照
    hasFoodLicense: boolean; // 是否有食品经营许可证
    hasHealthCertificate: boolean; // 是否有健康证
    hasFireSafetyCertificate: boolean; // 是否有消防安全证明
  };
  
  // 经营场所信息
  venueInfo: {
    area: number; // 经营面积（平方米）
    location: string; // 经营位置
    hasSeating: boolean; // 是否有就餐座位
    seatingCapacity?: number; // 座位数量
    hasDelivery: boolean; // 是否提供外卖服务
    has24HourService: boolean; // 是否有24小时服务
  };
  
  // 设备设施信息
  equipmentInfo: {
    hasRefrigeration: boolean; // 是否有冷藏设备
    hasHeating: boolean; // 是否有加热设备
    hasVentilation: boolean; // 是否有通风设备
    hasWasteDisposal: boolean; // 是否有垃圾处理设备
    hasSecuritySystem: boolean; // 是否有安防系统
    hasFireSafety: boolean; // 是否有消防设施
  };
  
  // 服务质量信息
  serviceInfo: {
    averageRating: number; // 平均评分（1-5分）
    complaintCount: number; // 投诉次数
    hasTrainingProgram: boolean; // 是否有培训计划
    hasQualityControl: boolean; // 是否有质量控制
    hasCustomerService: boolean; // 是否有客服服务
  };
  
  // 录入状态
  status: 'draft' | 'submitted' | 'reviewed' | 'approved' | 'rejected';
  
  // 审核信息
  reviewInfo?: {
    reviewer: string; // 审核人
    reviewedAt: Date; // 审核时间
    reviewNotes: string; // 审核备注
    reviewResult: 'approved' | 'rejected'; // 审核结果
  };
  
  // 录入人员信息
  entryInfo: {
    entryPerson: string; // 录入人
    entryDate: Date; // 录入时间
    lastModifiedBy?: string; // 最后修改人
    lastModifiedAt?: Date; // 最后修改时间
  };
  
  // 备注信息
  notes?: string; // 备注
  
  // 时间戳
  createdAt: Date;
  updatedAt: Date;
}

// 创建评价录入的输入类型
export interface CreateEvaluationEntryInput {
  batchId: string;
  merchantCode: string;
  businessInfo: EvaluationEntry['businessInfo'];
  staffAndFiles: EvaluationEntry['staffAndFiles'];
  venueInfo: EvaluationEntry['venueInfo'];
  equipmentInfo: EvaluationEntry['equipmentInfo'];
  serviceInfo: EvaluationEntry['serviceInfo'];
  entryPerson: string;
  notes?: string;
}

// 更新评价录入的输入类型
export interface UpdateEvaluationEntryInput {
  businessInfo?: Partial<EvaluationEntry['businessInfo']>;
  staffAndFiles?: Partial<EvaluationEntry['staffAndFiles']>;
  venueInfo?: Partial<EvaluationEntry['venueInfo']>;
  equipmentInfo?: Partial<EvaluationEntry['equipmentInfo']>;
  serviceInfo?: Partial<EvaluationEntry['serviceInfo']>;
  status?: EvaluationEntry['status'];
  notes?: string;
  lastModifiedBy?: string;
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
  merchantCode?: string;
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