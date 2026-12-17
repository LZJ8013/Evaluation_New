import { connectToDatabase } from '../mongodb';
import { getBuiltinStandard, listBuiltinStandardYears } from './standards';
import type { ScoringStandard } from './types';

export const SCORING_STANDARDS_COLLECTION = 'scoring_standards';

interface StandardDocument extends ScoringStandard {
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * 获取指定年度的评分标准（算法文件）。
 * 优先读取 scoring_standards 集合（可在线维护），没有时回退到代码内置的年度算法文件。
 */
export async function getScoringStandard(year: number): Promise<ScoringStandard> {
  const { db } = await connectToDatabase();
  const doc = await db
    .collection<StandardDocument>(SCORING_STANDARDS_COLLECTION)
    .findOne({ year });
  if (doc) {
    const { _id, createdAt, updatedAt, ...standard } = doc as any;
    return standard as ScoringStandard;
  }
  const builtin = getBuiltinStandard(year);
  if (builtin) return builtin;
  throw new Error(`未找到 ${year} 年度的评分标准，请先配置该年度算法文件`);
}

/**
 * 列出所有可用年度（数据库 + 内置算法文件）
 */
export async function listStandardYears(): Promise<number[]> {
  const { db } = await connectToDatabase();
  const dbYears = await db
    .collection(SCORING_STANDARDS_COLLECTION)
    .distinct('year');
  const years = new Set<number>([
    ...listBuiltinStandardYears(),
    ...dbYears.filter((y: unknown): y is number => typeof y === 'number'),
  ]);
  return Array.from(years).sort((a, b) => b - a);
}

/**
 * 保存/更新某年度评分标准
 */
export async function saveScoringStandard(standard: ScoringStandard): Promise<void> {
  const { db } = await connectToDatabase();
  const now = new Date();
  await db.collection<StandardDocument>(SCORING_STANDARDS_COLLECTION).updateOne(
    { year: standard.year },
    {
      $set: { ...standard, updatedAt: now },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true }
  );
}
