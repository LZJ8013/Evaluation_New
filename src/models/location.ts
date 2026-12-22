import { ObjectId } from 'mongodb';

export type LocationStatus = 'active' | 'inactive';
export type LocationPointType = 'room' | 'stall' | 'booth' | 'outdoor' | 'other';

/**
 * 点位/房屋库（locations）
 * 一个点位代表校园内固定的经营场所/摊位/房间，点位本身基本稳定，
 * 同一铺位在不同年度可能由不同商户承租经营。
 */
export interface LocationPoint {
  _id?: ObjectId;
  locationId: string; // 稳定点位编号（如 P0001）
  locationKey: string; // 规范化点位键（唯一，用于与商户/快照关联）
  name: string; // 点位名称（如 西区市场·修鞋摊位）
  address: string; // 详细地址（原始位置描述）
  building?: string; // 所在楼宇/区域
  floor?: string; // 楼层
  room?: string; // 房间/摊位号
  area?: number; // 面积
  department?: string; // 归口管理单位
  pointType?: LocationPointType; // 点位类型
  status: LocationStatus; // 点位当前状态
  openedYear?: number; // 启用年度
  openedSemester?: 'spring' | 'autumn'; // 启用学期
  closedYear?: number; // 撤销年度
  closedSemester?: 'spring' | 'autumn'; // 撤销学期
  currentMerchantNumbers?: string[]; // 当前在点商户编号（由入驻关系维护）
  historicalMerchantNumbers?: string[]; // 历史上曾在此点位经营过的全部商户编号
  presencePeriods?: string[]; // 有商户在点的学期列表（如 2025-spring）
  majorCategory?: string; // 一级分类
  minorCategory?: string; // 二级分类
  anomalies?: string[]; // 数据异常标注（如未评分、信息表未更新等）
  hasAnomaly?: boolean; // 是否存在异常标注
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateLocationInput {
  name: string;
  address: string;
  locationKey?: string;
  building?: string;
  floor?: string;
  room?: string;
  area?: number;
  department?: string;
  pointType?: LocationPointType;
  status?: LocationStatus;
  openedYear?: number;
  openedSemester?: 'spring' | 'autumn';
  closedYear?: number;
  closedSemester?: 'spring' | 'autumn';
  majorCategory?: string;
  minorCategory?: string;
  notes?: string;
}

export interface UpdateLocationInput {
  name?: string;
  address?: string;
  building?: string;
  floor?: string;
  room?: string;
  area?: number;
  department?: string;
  pointType?: LocationPointType;
  status?: LocationStatus;
  openedYear?: number;
  openedSemester?: 'spring' | 'autumn';
  closedYear?: number;
  closedSemester?: 'spring' | 'autumn';
  majorCategory?: string;
  minorCategory?: string;
  notes?: string;
}

export interface LocationQuery {
  status?: LocationStatus;
  building?: string;
  keyword?: string;
  withHistory?: boolean;
}
