import { ObjectId } from 'mongodb';
import { connectToDatabase } from './mongodb';

/**
 * 解析评价批次对应的考核年度。
 * 兼容 batchId 传批次编号（如 BATCH_2025_352084）或批次文档 _id。
 */
export async function resolveEvaluationYear(batchId?: string | null): Promise<number | null> {
  if (!batchId) return null;
  const { db } = await connectToDatabase();
  const batches = db.collection('evaluation_batches');

  let batch = await batches.findOne({ batchId });
  if (!batch && ObjectId.isValid(batchId)) {
    batch = await batches.findOne({ _id: new ObjectId(batchId) });
  }
  if (batch && typeof (batch as any).year === 'number') {
    return (batch as any).year;
  }

  const matched = String(batchId).match(/(?:19|20)\d{2}/);
  return matched ? Number(matched[0]) : null;
}
