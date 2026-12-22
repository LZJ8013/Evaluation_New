import { ObjectId } from 'mongodb';

export type AnnualMerchantStatus = 'active' | 'closed' | 'pending';
export type MerchantSemester = 'spring' | 'autumn';

/**
 * 商户学期名册/快照（merchantNumber + year + semester 唯一）
 * 保存该商户该学期参与评估时的信息与状态，历史记录不随主体信息修改而变化。
 */
export interface MerchantYear {
  _id?: ObjectId;
  merchantNumber: string; // 关联商户主体（稳定编号）
  year: number; // 考核年度
  semester?: MerchantSemester; // 学期：spring 春 / autumn 秋（旧数据默认 spring）
  name: string;
  shortName?: string;
  primaryCategory: string;
  secondaryCategory: string;
  foodInvolvement: string;
  businessScope: string;
  location: string;
  locationKey?: string; // 铺位标识，用于同一位置换商户的历史追踪
  locationId?: string; // 关联点位库 locations.locationId
  businessHours: string;
  area?: number;
  companyName: string;
  license: string;
  department?: string;
  phone: string;
  notes?: string;
  annualStatus: AnnualMerchantStatus; // 该年度状态（active=当年在册，closed=当年停业/不参与，pending=待确认）
  snapshotLocked?: boolean; // 该年度批次归档后锁定，避免误改历史
  archived?: boolean; // 是否已纳入批次统一归档
  source?: string; // 数据来源：migration / import / manual
  createdAt: Date;
  updatedAt: Date;
}

export interface UpsertMerchantYearInput {
  year: number;
  semester?: MerchantSemester;
  name: string;
  shortName?: string;
  primaryCategory: string;
  secondaryCategory: string;
  foodInvolvement: string;
  businessScope: string;
  location: string;
  locationKey?: string;
  locationId?: string;
  businessHours: string;
  area?: number;
  companyName: string;
  license: string;
  department?: string;
  phone: string;
  notes?: string;
  annualStatus?: AnnualMerchantStatus;
  source?: string;
}

export interface MerchantYearQuery {
  year?: number;
  semester?: MerchantSemester;
  merchantNumber?: string;
  locationKey?: string;
  annualStatus?: AnnualMerchantStatus;
}
