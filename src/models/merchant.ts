/**
 * 商户数据模型
 * 定义了商户的完整数据结构，包括基本信息、评估数据和状态管理
 */
import { ObjectId } from 'mongodb';

/**
 * 商户接口定义
 * 包含商户的所有基本信息和评估相关数据
 */
export interface Merchant {
  _id?: ObjectId;  // 修改为ObjectId类型
  merchantNumber: string;  // 商户编号（统一标识符）
  primaryCategory: string; // 一级分类：购物、餐饮、文化、服务
  secondaryCategory: string; // 二级分类：超市、餐厅、书店、银行等
  foodInvolvement: string; // 是否涉及食品：是、否
  businessScope: string;   // 经营项目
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
  // 商户生命周期（主体只增不删，历史年度信息见 merchant_years）
  lifecycleStatus?: 'active' | 'closed' | 'archived' | 'merged'; // 生命周期状态
  openedYear?: number;     // 开始经营/纳入评估年度
  openedSemester?: 'spring' | 'autumn'; // 开始学期
  closedYear?: number;     // 停业/退出年度
  closedSemester?: 'spring' | 'autumn'; // 停业学期
  closedReason?: string;   // 关闭原因
  presencePeriods?: string[]; // 在营学期列表（如 2025-spring、2026-autumn）
  anomalies?: string[]; // 数据异常标注（如未评分、信息表未更新等）
  hasAnomaly?: boolean; // 是否存在异常标注
  locationKey?: string;    // 铺位标识（同位置换商户追踪）
  locationId?: string;     // 关联点位库 locations.locationId
  canonicalName?: string;  // 规范名称（用于统一不同批次的不规范叫法）
  aliases?: string[];      // 历史/别名（同一点位或同一商户的其它叫法）
  notes?: string;          // 备注信息
  createdAt: Date;         // 创建时间
  updatedAt: Date;         // 更新时间
  evaluations?: any[];     // 评估记录
}

/**
 * 创建商户时的输入数据接口
 * 包含创建新商户所需的必要字段，部分字段可选
 */
export interface CreateMerchantInput {
  merchantNumber?: string; // 商户编号（可选，如果不提供将自动生成）
  primaryCategory: string; // 一级分类
  secondaryCategory: string; // 二级分类
  foodInvolvement: string; // 是否涉及食品：是、否
  businessScope: string;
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
  lifecycleStatus?: 'active' | 'closed' | 'archived' | 'merged';
  openedYear?: number;
  openedSemester?: 'spring' | 'autumn';
  closedYear?: number;
  closedSemester?: 'spring' | 'autumn';
  closedReason?: string;
  presencePeriods?: string[];
  locationKey?: string;
  locationId?: string;
  canonicalName?: string;
  aliases?: string[];
}

/**
 * 更新商户时的输入数据接口
 * 所有字段都是可选的，只更新提供的字段
 */
export interface UpdateMerchantInput {
  merchantNumber?: string;
  primaryCategory?: string; // 一级分类
  secondaryCategory?: string; // 二级分类
  foodInvolvement?: string; // 是否涉及食品
  businessScope?: string;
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
  lifecycleStatus?: 'active' | 'closed' | 'archived' | 'merged';
  openedYear?: number;
  openedSemester?: 'spring' | 'autumn';
  closedYear?: number;
  closedSemester?: 'spring' | 'autumn';
  closedReason?: string;
  presencePeriods?: string[];
  locationKey?: string;
  locationId?: string;
  canonicalName?: string;
  aliases?: string[];
  notes?: string;
}