import { ObjectId } from 'mongodb';

/**
 * 批次结束后的统一评价归档（按批次 + 年度 + 商户唯一）
 * 归档内容：商户年度快照、评价录入数据、专项加减分、评分结果、主评价/升降级记录、当年评分标准快照
 */
export interface EvaluationArchive {
  _id?: ObjectId;
  batchId: string; // 批次编号（批次文档 batchId）
  batchObjectId?: string;
  batchName?: string;
  year: number;
  semester?: string;
  merchantNumber: string;
  merchantName?: string;
  merchantSnapshot: Record<string, any> | null; // 归档时的商户年度快照
  entrySnapshot: Record<string, any> | null; // 评价录入完整数据快照
  specialScoreSnapshots: Record<string, any>[]; // 专项加减分记录快照
  scoreSnapshot: Record<string, any> | null; // 商户年度分值/算分明细快照
  mainEvaluationSnapshots: Record<string, any>[]; // 主评价记录快照
  upgradeRecordSnapshots: Record<string, any>[]; // 升降级记录快照
  standardSnapshot: Record<string, any> | null; // 当年评分标准（算法文件）快照
  standardVersion?: string;
  archivedAt: Date;
  createdAt: Date;
}
