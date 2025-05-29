import { ObjectId, Db, Collection, MongoClient, Document } from 'mongodb'; // Import MongoClient and Document
import { connectToDatabase } from './mongodb';
import { DeductionRule, CreateDeductionRuleInput, UpdateDeductionRuleInput, DeductionRecord, CreateDeductionRecordInput, UpdateDeductionRecordInput } from '../models/deduction';

/**
 * 获取指定集合
 * @param collectionName 集合名称
 * @returns 集合对象
 */
export async function getCollection<T extends Document = Document>(collectionName: string): Promise<Collection<T>> {
  try {
    const { db } = await connectToDatabase();
    return db.collection<T>(collectionName);
  } catch (error) {
    // Error getting collection
    throw new Error(`Failed to get collection ${collectionName}`);
  }
}

export async function getDeductionRules(): Promise<DeductionRule[]> {
  const collection = await getCollection<DeductionRule>('params_deductionRules');
  return collection.find({}).toArray();
}

export async function createDeductionRule(input: CreateDeductionRuleInput): Promise<DeductionRule> {
  const collection = await getCollection<DeductionRule>('params_deductionRules');
  const result = await collection.insertOne({
    ...input,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as DeductionRule);
  const newRule = await collection.findOne({ _id: result.insertedId });
  if (!newRule) {
    throw new Error('Failed to create deduction rule');
  }
  return newRule;
}

export async function updateDeductionRule(
  id: string,
  updates: UpdateDeductionRuleInput
): Promise<DeductionRule | null> {
  const collection = await getCollection<DeductionRule>('params_deductionRules');
  const objectId = new ObjectId(id);
  const result = await collection.updateOne(
    { _id: objectId },
    { $set: { ...updates, updatedAt: new Date() } }
  );
  if (result.modifiedCount === 0) {
    return null; // No rule found or updated
  }
  const updatedRule = await collection.findOne({ _id: objectId });
  return updatedRule;
}

export async function deleteDeductionRule(id: string): Promise<boolean> {
  const collection = await getCollection<DeductionRule>('params_deductionRules');
  const objectId = new ObjectId(id);
  const result = await collection.deleteOne({ _id: objectId });
  return result.deletedCount === 1;
}

export async function getDeductionRecords(): Promise<DeductionRecord[]> {
  const collection = await getCollection<DeductionRecord>('params_deductionRecords');
  return collection.find({}).toArray();
}

export async function createDeductionRecord(input: CreateDeductionRecordInput): Promise<DeductionRecord> {
  const collection = await getCollection<DeductionRecord>('params_deductionRecords');
  const result = await collection.insertOne({
    ...input,
    status: 'active', // Default status for new records
    createdAt: new Date(),
    updatedAt: new Date(),
  } as DeductionRecord);
  const newRecord = await collection.findOne({ _id: result.insertedId });
  if (!newRecord) {
    throw new Error('Failed to create deduction record');
  }
  return newRecord;
}

export async function updateDeductionRecord(
  id: string,
  updates: UpdateDeductionRecordInput
): Promise<DeductionRecord | null> {
  const collection = await getCollection<DeductionRecord>('params_deductionRecords');
  const objectId = new ObjectId(id);
  const result = await collection.updateOne(
    { _id: objectId },
    { $set: { ...updates, updatedAt: new Date() } }
  );
  if (result.modifiedCount === 0) {
    return null; // No record found or updated
  }
  const updatedRecord = await collection.findOne({ _id: objectId });
  return updatedRecord;
}

export async function deleteDeductionRecord(id: string): Promise<boolean> {
  const collection = await getCollection<DeductionRecord>('params_deductionRecords');
  const objectId = new ObjectId(id);
  const result = await collection.deleteOne({ _id: objectId });
  return result.deletedCount === 1;
}