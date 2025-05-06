// 商户模型定义

export interface Merchant {
  _id?: string;
  name: string;           // 商户名称
  category: string;       // 商户类别
  address: string;        // 商户地址
  contactPerson: string;  // 联系人
  phone: string;          // 联系电话
  email?: string;         // 电子邮箱（可选）
  rating?: number;        // 评分（1-5分）
  evaluationDate?: Date;  // 评估日期
  status: 'active' | 'inactive' | 'pending'; // 商户状态
  notes?: string;         // 备注信息
  createdAt: Date;        // 创建时间
  updatedAt: Date;        // 更新时间
}

// 用于创建新商户的数据接口
export interface CreateMerchantInput {
  name: string;
  category: string;
  address: string;
  contactPerson: string;
  phone: string;
  email?: string;
  status: 'active' | 'inactive' | 'pending';
  notes?: string;
}

// 用于更新商户的数据接口
export interface UpdateMerchantInput {
  name?: string;
  category?: string;
  address?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  rating?: number;
  evaluationDate?: Date;
  status?: 'active' | 'inactive' | 'pending';
  notes?: string;
}