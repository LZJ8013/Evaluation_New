import { ObjectId } from 'mongodb';
import type { ScoreCalculationResult } from '@/lib/scoring/types';

// 商户年度评价分值（按 merchantNumber + year 唯一存储）
export interface MerchantEvaluationScore {
  _id?: ObjectId;
  merchantNumber: string;
  merchantName?: string;
  year: number; // 考核年度，对应 scoring_standards.year
  semester?: string; // 学期：spring / autumn（同年度两个学期分值分开存储）
  batchId?: string; // 关联批次（批次编号或批次 _id）
  entryId?: string; // 关联评价录入 entryId / _id
  standardVersion: string;
  standardName: string;
  dimensionScores: {
    enterpriseStrength: { subtotal: number; maxScore: number };
    hardwareFacilities: { subtotal: number; maxScore: number };
    operationStatus: { subtotal: number; maxScore: number };
  };
  baseScore: number; // 基础分（满分 100）
  specialPoints: number; // 加减分净分
  totalScore: number;
  baseGrade: string; // 按分数得到的原始等级
  downgradeLevel: number; // 累加降级级数
  finalGrade: string; // 降级后的最终等级
  gradeLabel?: string;
  breakdown: ScoreCalculationResult; // 完整算分明细快照
  calculatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}
