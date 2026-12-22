import { ObjectId } from 'mongodb';
import type { MerchantSemester } from './merchant-year';

/**
 * 商户-点位入驻关系（merchant_occupancies）
 * 记录某个商户在某个时间段占用某个点位，用于追踪同一铺位换商户、
 * 商户撤出/新增等年度演变，点位与商户主体分离。
 */
export interface MerchantOccupancy {
  _id?: ObjectId;
  merchantNumber: string; // 商户编号
  locationId: string; // 点位编号
  locationKey: string; // 点位键
  startYear: number; // 入驻年度
  startSemester: MerchantSemester; // 入驻学期
  endYear?: number; // 退出年度（空表示仍在点）
  endSemester?: MerchantSemester; // 退出学期
  status: 'active' | 'ended'; // 入驻状态
  periods?: string[]; // 在点学期列表（如 2025-spring、2025-autumn）
  merchantName: string; // 入驻时商户名称
  companyName?: string; // 入驻时单位名称
  source?: string; // 数据来源：migration / manual / import / lifecycle-sync
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpsertOccupancyInput {
  merchantNumber: string;
  locationId: string;
  locationKey: string;
  year: number;
  semester?: MerchantSemester;
  merchantName: string;
  companyName?: string;
  source?: string;
  notes?: string;
  ended?: boolean;
}
