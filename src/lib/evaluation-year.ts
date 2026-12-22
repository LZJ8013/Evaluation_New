import { ObjectId } from 'mongodb';
import { connectToDatabase } from './mongodb';

/**
 * 解析评价批次对应的考核年度。
 * 兼容 batchId 传批次编号（如 BATCH_2025_352084）或批次文档 _id。
 */
export interface EvaluationPeriod {
  year: number;
  semester: 'spring' | 'autumn';
}

/** 解析评价批次对应的考核年度与学期 */
export async function resolveEvaluationPeriod(batchId?: string | null): Promise<EvaluationPeriod | null> {
  if (!batchId) return null;
  const { db } = await connectToDatabase();
  const batches = db.collection('evaluation_batches');

  let batch = await batches.findOne({ batchId });
  if (!batch && ObjectId.isValid(batchId)) {
    batch = await batches.findOne({ _id: new ObjectId(batchId) });
  }
  if (batch && typeof (batch as any).year === 'number') {
    return {
      year: (batch as any).year,
      semester: (batch as any).semester === 'autumn' ? 'autumn' : 'spring',
    };
  }

  const matched = String(batchId).match(/(?:19|20)\d{2}/);
  return matched ? { year: Number(matched[0]), semester: 'spring' } : null;
}

export async function resolveEvaluationYear(batchId?: string | null): Promise<number | null> {
  const period = await resolveEvaluationPeriod(batchId);
  return period ? period.year : null;
}
