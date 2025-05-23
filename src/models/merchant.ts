// 商户模型定义
import { ObjectId } from 'mongodb';

export interface Merchant {
  _id?: ObjectId;  // 修改为ObjectId类型
  merchantNumber: string;  // 商户编号
  merchantId: string;      // 商户专用编号
  serviceType: string;     // 服务类别
  businessType: string;    // 经营项目
  name: string;            // 商户名称
  shortName?: string;      // 简称
  location: string;        // 位置
  businessHours: string;   // 营业时间
  area?: number;           // 实际经营面积
  companyName: string;     // 商户单位名称
  license: string;         // 证照情况
  department?: string;     // 所属二级单位
  phone: string;           // 门店联系电话
  rating?: number;         // 评分（1-5分）
  evaluationDate?: Date;   // 评估日期
  status: 'active' | 'inactive' | 'pending'; // 商户状态
  notes?: string;          // 备注信息
  createdAt: Date;         // 创建时间
  updatedAt: Date;         // 更新时间
  evaluations?: any[];     // 评估记录
}

// 用于创建新商户的数据接口
export interface CreateMerchantInput {
  merchantId?: string;     // 商户专用编号（可选，如果不提供将自动生成）
  serviceType: string;
  businessType: string;
  name: string;
  shortName?: string;
  location: string;
  businessHours: string;
  area?: number;
  companyName: string;
  license: string;
  department?: string;
  phone: string;
  status: 'active' | 'inactive' | 'pending';
  notes?: string;
}

// 用于更新商户的数据接口
export interface UpdateMerchantInput {
  merchantId?: string;     // 商户专用编号
  serviceType?: string;
  businessType?: string;
  name?: string;
  shortName?: string;
  location?: string;
  businessHours?: string;
  area?: number;
  companyName?: string;
  license?: string;
  department?: string;
  phone?: string;
  rating?: number;
  evaluationDate?: Date;
  status?: 'active' | 'inactive' | 'pending';
  notes?: string;
}