import { ObjectId, Collection } from 'mongodb';
import { connectToDatabase } from './mongodb';
import { EvaluationBatch } from '@/models/evaluation';
import { EvaluationArchive } from '@/models/evaluation-archive';
import { getBuiltinStandard } from './scoring/standards';
import { SCORING_STANDARDS_COLLECTION } from './scoring/repository';

export async function getEvaluationArchivesCollection(): Promise<Collection<EvaluationArchive>> {
  const { db } = await connectToDatabase();
  return db.collection<EvaluationArchive>('evaluation_archives');
}

/** 解析批次（兼容批次编号与批次 _id） */
export async function resolveBatchForEdit(batchId?: string | null): Promise<any | null> {
  if (!batchId) return null;
  const { db } = await connectToDatabase();
  const batches = db.collection('evaluation_batches');
  let batch = await batches.findOne({ batchId });
  if (!batch && ObjectId.isValid(batchId)) {
    batch = await batches.findOne({ _id: new ObjectId(batchId) });
  }
  return batch;
}

/** 校验批次是否仍可修改评价数据（批次结束/归档后禁止修改） */
export async function assertBatchEditable(batchId?: string | null, batchObjectId?: string | null): Promise<void> {
  const candidates = [batchId, batchObjectId].filter(Boolean) as string[];
  const { db } = await connectToDatabase();
  for (const candidate of candidates) {
    const batch = await resolveBatchForEdit(candidate);
    if (batch) {
      if (batch.status === 'completed' || batch.archivedAt) {
        throw new Error(`评价批次 ${batch.batchId} 已结束归档，评价数据不可修改`);
      }
      const archiveCount = await db.collection('evaluation_archives').countDocuments({ batchId: batch.batchId });
      if (archiveCount > 0) {
        throw new Error(`评价批次 ${batch.batchId} 已归档，评价数据不可修改`);
      }
      return;
    }
  }
}

/**
 * 批次结束归档：
 * 1. 冻结该年度每个商户的年度快照（snapshotLocked=true, archived=true）
 * 2. 为该批次每个商户生成统一归档记录（商户快照 + 录入数据 + 专项分 + 评分结果 + 标准快照）
 * 3. 标记批次 archivedAt / archiveCount
 */
export async function archiveEvaluationBatch(batch: EvaluationBatch & { _id?: any }): Promise<{ archivedCount: number }> {
  const { db } = await connectToDatabase();
  const now = new Date();
  const batchObjectId = batch._id ? String(batch._id) : undefined;
  const batchIdAliases = [batch.batchId, batchObjectId].filter(Boolean) as string[];

  const entriesCol = db.collection('evaluation_entries');
  const specialCol = db.collection('evaluation_specialScore');
  const scoresCol = db.collection('evaluation_scores');
  const merchantYearsCol = db.collection('merchant_years');
  const merchantsCol = db.collection('merchants');
  const archivesCol = db.collection<EvaluationArchive>('evaluation_archives');

  // 1. 收集本批次相关商户
  const merchantNumbers = new Set<string>();
  const orphanMerchantNumbers: string[] = [];

  // 批次目标商户（存的是 merchants._id）→ 转 merchantNumber
  const targetIds = (batch.targetMerchants || []).filter(id => typeof id === 'string' && ObjectId.isValid(id));
  if (targetIds.length > 0) {
    const targets = await merchantsCol
      .find({ _id: { $in: targetIds.map(id => new ObjectId(id)) } }, { projection: { merchantNumber: 1 } })
      .toArray();
    targets.forEach(m => m.merchantNumber && merchantNumbers.add(m.merchantNumber));
  }

  // 评价录入 / 专项分 / 年度分值中出现的商户
  const entriesList = await entriesCol
    .find(entriesFilter(batch))
    .toArray();
  entriesList.forEach(e => e.merchantNumber && merchantNumbers.add(e.merchantNumber));

  const specialsList = await specialCol
    .find(specialFilter(batch, batchIdAliases))
    .toArray();
  specialsList.forEach(s => s.merchantNumber && merchantNumbers.add(s.merchantNumber));

  const batchSemester = batch.semester === 'autumn' ? 'autumn' : 'spring';
  // 测试批次的分值独立存放，归档时只取本批次的分值，避免把正式批次结果归档进测试批次
  const scoresList = await scoresCol
    .find(
      batch.isTest
        ? { batchId: { $in: batchIdAliases } }
        : {
            year: batch.year,
            $or: [
              { semester: batchSemester },
              { batchId: { $in: batchIdAliases } },
              ...(batchSemester === 'spring' ? [{ semester: { $exists: false } }] : []),
            ],
          }
    )
    .toArray();
  scoresList.forEach(s => s.merchantNumber && merchantNumbers.add(s.merchantNumber));

  // 2. 加载该学期快照与当期评分标准快照
  const snapshotQuery: Record<string, any> =
    batchSemester === 'autumn'
      ? { year: batch.year, semester: 'autumn' }
      : { year: batch.year, $or: [{ semester: 'spring' }, { semester: { $exists: false } }] };
  const snapshots = await merchantYearsCol.find(snapshotQuery).toArray();
  const snapshotMap = new Map<string, any>(snapshots.map(s => [s.merchantNumber, s]));
  const masters = await merchantsCol
    .find({ merchantNumber: { $in: Array.from(merchantNumbers) } })
    .toArray();
  const masterMap = new Map<string, any>(masters.map(m => [m.merchantNumber, m]));

  const standardVariant = (batch as any).isTest ? 'test' : 'formal';
  const standardMatch = standardVariant === 'formal'
    ? { year: batch.year, semester: batchSemester, $or: [{ variant: 'formal' }, { variant: { $exists: false } }] }
    : { year: batch.year, semester: batchSemester, variant: 'test' };
  let standardDoc = await db.collection(SCORING_STANDARDS_COLLECTION).findOne(standardMatch as any);
  if (!standardDoc && standardVariant === 'test') {
    // 测试规则未单独保存时归档继承的正式规则
    standardDoc = await db.collection(SCORING_STANDARDS_COLLECTION).findOne({
      year: batch.year,
      semester: batchSemester,
      $or: [{ variant: 'formal' }, { variant: { $exists: false } }],
    } as any);
  }
  if (!standardDoc && batchSemester === 'spring') {
    standardDoc = await db.collection(SCORING_STANDARDS_COLLECTION).findOne({
      year: batch.year,
      semester: { $exists: false },
    } as any);
  }
  let standardSnapshot: any = null;
  if (standardDoc) {
    const { _id, createdAt, updatedAt, ...rest } = standardDoc as any;
    standardSnapshot = rest;
  } else {
    standardSnapshot = getBuiltinStandard(batch.year, batchSemester);
  }

  const mainEvals = await db
    .collection('main_evaluations')
    .find({ merchantNumber: { $in: Array.from(merchantNumbers) }, $or: [{ batchId: { $in: batchIdAliases } }] })
    .toArray()
    .catch(() => []);
  const upgradeRecs = await db
    .collection('upgrade_downgrade_records')
    .find({ merchantNumber: { $in: Array.from(merchantNumbers) }, $or: [{ batchId: { $in: batchIdAliases } }] })
    .toArray()
    .catch(() => []);

  let archivedCount = 0;
  for (const merchantNumber of merchantNumbers) {
    const snapshot = snapshotMap.get(merchantNumber) || null;
    const master = masterMap.get(merchantNumber) || null;
    const entry = entriesList.find(e => e.merchantNumber === merchantNumber) || null;
    const specials = specialsList.filter(s => s.merchantNumber === merchantNumber);
    const score =
      scoresList.find(s => s.merchantNumber === merchantNumber) ||
      (await scoresCol.findOne({ merchantNumber, year: batch.year, semester: batchSemester })) ||
      (batchSemester === 'spring'
        ? await scoresCol.findOne({ merchantNumber, year: batch.year, semester: { $exists: false } } as any)
        : null) ||
      null;
    const mainEvalSnapshots = mainEvals.filter(m => m.merchantNumber === merchantNumber);
    const upgradeSnapshots = upgradeRecs.filter(u => u.merchantNumber === merchantNumber);

    const stripId = (doc: any) => {
      if (!doc) return null;
      const { _id, ...rest } = doc;
      return rest;
    };

    const archiveDoc: Omit<EvaluationArchive, '_id'> = {
      batchId: batch.batchId,
      batchObjectId,
      batchName: batch.name,
      year: batch.year,
      semester: batchSemester,
      merchantNumber,
      merchantName: snapshot?.name || master?.name || entry?.merchantShortName || '',
      merchantSnapshot: stripId(snapshot || master),
      entrySnapshot: stripId(entry),
      specialScoreSnapshots: specials.map(stripId),
      scoreSnapshot: stripId(score),
      mainEvaluationSnapshots: mainEvalSnapshots.map(stripId),
      upgradeRecordSnapshots: upgradeSnapshots.map(stripId),
      standardSnapshot,
      standardVersion: standardSnapshot?.version,
      archivedAt: now,
      createdAt: now,
    };

    const { createdAt: archiveCreatedAt, ...archiveSet } = archiveDoc;
    await archivesCol.updateOne(
      { batchId: batch.batchId, year: batch.year, semester: batchSemester, merchantNumber },
      {
        $set: archiveSet,
        $setOnInsert: { createdAt: archiveCreatedAt },
      },
      { upsert: true }
    );
    archivedCount++;
  }

  // 3. 冻结本批次涉及的商户学期快照，防止归档后历史被修改
  if (merchantNumbers.size > 0) {
    const freezeQuery: Record<string, any> =
      batchSemester === 'autumn'
        ? { year: batch.year, semester: 'autumn', merchantNumber: { $in: Array.from(merchantNumbers) } }
        : {
            year: batch.year,
            merchantNumber: { $in: Array.from(merchantNumbers) },
            $or: [{ semester: 'spring' }, { semester: { $exists: false } }],
          };
    await merchantYearsCol.updateMany(freezeQuery, {
      $set: { snapshotLocked: true, archived: true, updatedAt: now }
    });
  }

  // 4. 标记批次归档信息
  await db.collection('evaluation_batches').updateOne(
    { _id: batch._id },
    { $set: { archivedAt: now, archiveCount: archivedCount, updatedAt: now } }
  );

  return { archivedCount };
}

function entriesFilter(batch: EvaluationBatch & { _id?: any }) {
  const aliases = [batch.batchId, batch._id ? String(batch._id) : undefined].filter(Boolean) as string[];
  return {
    $or: [
      { batchId: { $in: aliases } },
      // 兼容完全未带 batchId 但年度一致的旧录入（仅在批次年度唯一场景使用）
      ...(aliases.length === 0 ? [{ year: batch.year }] : []),
    ],
  };
}

function specialFilter(batch: EvaluationBatch & { _id?: any }, aliases: string[]) {
  // 专项分记录以批次关联为准，避免同年度其他学期的记录混入归档
  return {
    batchId: { $in: aliases },
  };
}

export async function getEvaluationArchives(query: {
  year?: number;
  batchId?: string;
  merchantNumber?: string;
}): Promise<EvaluationArchive[]> {
  const collection = await getEvaluationArchivesCollection();
  const filter: Record<string, any> = {};
  if (query.year !== undefined) filter.year = query.year;
  if (query.batchId) filter.$or = [{ batchId: query.batchId }, { batchObjectId: query.batchId }];
  if (query.merchantNumber) filter.merchantNumber = query.merchantNumber;
  return collection.find(filter).sort({ year: -1, merchantNumber: 1 }).toArray();
}
