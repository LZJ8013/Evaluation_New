import { Collection, ObjectId } from 'mongodb';
import { connectToDatabase } from './mongodb';
import { MerchantEvaluationScore } from '@/models/evaluation-score';
import type { ScoreCalculationResult } from '@/lib/scoring/types';

export async function getMerchantEvaluationScoresCollection(): Promise<Collection<MerchantEvaluationScore>> {
  const { db } = await connectToDatabase();
  return db.collection<MerchantEvaluationScore>('evaluation_scores');
}

export interface SaveMerchantScoreInput {
  merchantNumber: string;
  merchantName?: string;
  year: number;
  batchId?: string;
  entryId?: string;
  result: ScoreCalculationResult;
}

/**
 * 保存商户年度分值（merchantNumber + year 唯一，重复提交覆盖更新）
 */
export async function saveMerchantYearlyScore(
  input: SaveMerchantScoreInput
): Promise<MerchantEvaluationScore> {
  const collection = await getMerchantEvaluationScoresCollection();
  const now = new Date();
  const { result } = input;
  const doc: Omit<MerchantEvaluationScore, '_id' | 'createdAt'> = {
    merchantNumber: input.merchantNumber,
    merchantName: input.merchantName,
    year: input.year,
    batchId: input.batchId,
    entryId: input.entryId,
    standardVersion: result.standardVersion,
    standardName: result.standardName,
    dimensionScores: {
      enterpriseStrength: {
        subtotal: result.dimensions.enterpriseStrength.subtotal,
        maxScore: result.dimensions.enterpriseStrength.maxScore,
      },
      hardwareFacilities: {
        subtotal: result.dimensions.hardwareFacilities.subtotal,
        maxScore: result.dimensions.hardwareFacilities.maxScore,
      },
      operationStatus: {
        subtotal: result.dimensions.operationStatus.subtotal,
        maxScore: result.dimensions.operationStatus.maxScore,
      },
    },
    baseScore: result.baseScore,
    specialPoints: result.special.netScore,
    totalScore: result.totalScore,
    baseGrade: result.baseGrade,
    downgradeLevel: result.special.downgradeLevel,
    finalGrade: result.finalGrade,
    gradeLabel: result.gradeLabel,
    breakdown: result,
    calculatedAt: new Date(result.calculatedAt),
    updatedAt: now,
  };

  const saved = await collection.findOneAndUpdate(
    { merchantNumber: input.merchantNumber, year: input.year },
    {
      $set: doc,
      $setOnInsert: { createdAt: now },
    },
    { upsert: true, returnDocument: 'after' }
  );
  return saved as MerchantEvaluationScore;
}

export async function getMerchantYearlyScores(query: {
  year?: number;
  merchantNumber?: string;
  batchId?: string;
}): Promise<MerchantEvaluationScore[]> {
  const collection = await getMerchantEvaluationScoresCollection();
  const filter: Record<string, any> = {};
  if (query.year !== undefined) filter.year = query.year;
  if (query.merchantNumber) filter.merchantNumber = query.merchantNumber;
  if (query.batchId) {
    // 兼容批次编号与 ObjectId 两种关联方式
    filter.batchId = query.batchId;
  }
  return collection.find(filter).sort({ year: -1, updatedAt: -1 }).toArray();
}

export async function getMerchantScoreByYearAndMerchant(
  merchantNumber: string,
  year: number
): Promise<MerchantEvaluationScore | null> {
  const collection = await getMerchantEvaluationScoresCollection();
  return collection.findOne({ merchantNumber, year });
}
