// 将存量数据归入 2025 考核年度，并写入 2025 年度评分标准（幂等，可重复执行）
// 用法：node scripts/migrate-year-2025.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function loadEnv() {
  const file = path.join(root, '.env.local');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.includes('=') || line.trim().startsWith('#')) continue;
    const i = line.indexOf('=');
    const key = line.slice(0, i).trim();
    const value = line.slice(i + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnv();

const YEAR = 2025;
const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB;
if (!uri || !dbName) {
  console.error('缺少 MONGODB_URI 或 MONGODB_DB');
  process.exit(1);
}

const standardPath = path.join(root, 'src', 'lib', 'scoring', 'standards', '2025.json');
const standard = JSON.parse(fs.readFileSync(standardPath, 'utf8'));

const client = new MongoClient(uri);
await client.connect();
const db = client.db(dbName);

try {
  // 1. 写入 2025 年度评分标准（算法文件）
  const now = new Date();
  await db.collection('scoring_standards').updateOne(
    { year: YEAR },
    { $set: { ...standard, updatedAt: now }, $setOnInsert: { createdAt: now } },
    { upsert: true }
  );
  console.log(`[standards] 已写入 ${YEAR} 年度评分标准 ${standard.version}`);

  // 2. 建立批次 → 年度映射（兼容 batchId 编号与 _id 两种关联方式）
  const batches = await db.collection('evaluation_batches').find({}).toArray();
  const batchYearMap = new Map();
  for (const batch of batches) {
    const year = typeof batch.year === 'number'
      ? batch.year
      : Number(String(batch.batchId || '').match(/(?:19|20)\d{2}/)?.[0] || YEAR);
    if (typeof batch.year !== 'number') {
      await db.collection('evaluation_batches').updateOne({ _id: batch._id }, { $set: { year } });
    }
    if (batch.batchId) batchYearMap.set(batch.batchId, year);
    batchYearMap.set(String(batch._id), year);
  }

  // 3. 评价录入补充 year
  let entryUpdated = 0;
  const entries = await db.collection('evaluation_entries').find({}).toArray();
  for (const entry of entries) {
    const resolvedYear = batchYearMap.get(String(entry.batchId)) || entry.year || YEAR;
    if (entry.year !== resolvedYear) {
      await db.collection('evaluation_entries').updateOne({ _id: entry._id }, { $set: { year: resolvedYear, updatedAt: new Date() } });
      entryUpdated++;
    }
  }
  console.log(`[evaluation_entries] 补充年度 ${entryUpdated}/${entries.length} 条`);

  // 4. 专项加减分补充 year
  const specialCol = db.collection('evaluation_specialScore');
  let specialUpdated = 0;
  const specials = await specialCol.find({}).toArray();
  for (const item of specials) {
    const resolvedYear =
      batchYearMap.get(String(item.batchId)) ||
      Number(String(item.evaluationPeriod || '').match(/(?:19|20)\d{2}/)?.[0]) ||
      item.year ||
      YEAR;
    if (item.year !== resolvedYear) {
      await specialCol.updateOne({ _id: item._id }, { $set: { year: resolvedYear, updatedAt: new Date() } });
      specialUpdated++;
    }
  }
  console.log(`[evaluation_specialScore] 补充年度 ${specialUpdated}/${specials.length} 条`);

  // 5. 其他与年度相关的集合（存在则补充 year）
  for (const colName of ['main_evaluations', 'upgrade_downgrade_records']) {
    const res = await db.collection(colName).updateMany(
      { year: { $exists: false } },
      { $set: { year: YEAR } }
    );
    if (res.modifiedCount) console.log(`[${colName}] 补充年度 ${res.modifiedCount} 条`);
  }

  // 6. 旧参数集合补充 year（标记为 2025 年度，保留历史兼容）
  for (const colName of ['params_formulaItems', 'params_deductionRules', 'params_gradeThresholds', 'params_formulaVersions']) {
    const res = await db.collection(colName).updateMany(
      { year: { $exists: false } },
      { $set: { year: YEAR } }
    );
    console.log(`[${colName}] 补充年度 ${res.modifiedCount} 条`);
  }

  // 6.5 商户年度快照（混合方案：主体保留 + merchant_years 年度名册）
  const merchantsCol = db.collection('merchants');
  const merchantYearsCol = db.collection('merchant_years');
  const merchants = await merchantsCol.find({}).toArray();
  const yearByMerchant = new Map();
  let merchantYearUpserted = 0;
  for (const m of merchants) {
    const openedYear = m.openedYear ?? YEAR;
    if (m.lifecycleStatus === undefined || m.openedYear === undefined || m.locationKey === undefined) {
      await merchantsCol.updateOne(
        { _id: m._id },
        {
          $set: {
            ...(m.lifecycleStatus === undefined ? { lifecycleStatus: m.status === 'inactive' ? 'closed' : 'active' } : {}),
            ...(m.openedYear === undefined ? { openedYear } : {}),
            ...(m.locationKey === undefined && m.location
              ? { locationKey: `LOC:${String(m.location).trim().replace(/\s+/g, '')}` }
              : {}),
          },
        }
      );
    }

    const locationKey = m.locationKey ?? (m.location ? `LOC:${String(m.location).trim().replace(/\s+/g, '')}` : undefined);
    await merchantYearsCol.updateOne(
      { merchantNumber: m.merchantNumber, year: YEAR },
      {
        $set: {
          merchantNumber: m.merchantNumber,
          year: YEAR,
          name: m.name,
          shortName: m.shortName,
          primaryCategory: m.primaryCategory,
          secondaryCategory: m.secondaryCategory,
          foodInvolvement: m.foodInvolvement,
          businessScope: m.businessScope,
          location: m.location,
          locationKey,
          businessHours: m.businessHours,
          area: m.area,
          companyName: m.companyName,
          license: m.license,
          department: m.department,
          phone: m.phone,
          notes: m.notes,
          annualStatus: m.status === 'inactive' ? 'closed' : 'active',
          source: 'migration-2025',
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date(), snapshotLocked: false },
      },
      { upsert: true }
    );
    yearByMerchant.set(m.merchantNumber, YEAR);
    merchantYearUpserted++;
  }
  console.log(`[merchant_years] 写入 ${merchantYearUpserted}/${merchants.length} 家商户 ${YEAR} 年度快照`);

  // 6.6 存量评价录入冻结商户快照（不覆盖已有快照）
  const snapshots = await merchantYearsCol.find({}).toArray();
  const snapshotMap = new Map(snapshots.map(s => [`${s.merchantNumber}:${s.year}`, s]));
  let entrySnapshotFilled = 0;
  for (const entry of await db.collection('evaluation_entries').find({ merchantSnapshot: { $exists: false } }).toArray()) {
    const snapshot = snapshotMap.get(`${entry.merchantNumber}:${entry.year}`);
    if (!snapshot) continue;
    await db.collection('evaluation_entries').updateOne(
      { _id: entry._id },
      {
        $set: {
          merchantSnapshot: {
            merchantNumber: snapshot.merchantNumber,
            year: snapshot.year,
            name: snapshot.name,
            shortName: snapshot.shortName,
            primaryCategory: snapshot.primaryCategory,
            secondaryCategory: snapshot.secondaryCategory,
            foodInvolvement: snapshot.foodInvolvement,
            businessScope: snapshot.businessScope,
            location: snapshot.location,
            locationKey: snapshot.locationKey,
            businessHours: snapshot.businessHours,
            area: snapshot.area,
            companyName: snapshot.companyName,
            license: snapshot.license,
            department: snapshot.department,
            phone: snapshot.phone,
          },
        },
      }
    );
    entrySnapshotFilled++;
  }
  console.log(`[evaluation_entries] 补充商户快照 ${entrySnapshotFilled} 条`);

  // 7. 索引
  await merchantYearsCol.createIndex({ merchantNumber: 1, year: 1 }, { unique: true });
  await merchantYearsCol.createIndex({ year: 1, annualStatus: 1 });
  await merchantYearsCol.createIndex({ locationKey: 1 });
  await db.collection('scoring_standards').createIndex({ year: 1 }, { unique: true });
  await db.collection('evaluation_scores').createIndex({ merchantNumber: 1, year: 1 }, { unique: true });
  await db.collection('evaluation_scores').createIndex({ year: 1 });
  await db.collection('evaluation_scores').createIndex({ batchId: 1 });
  await db.collection('evaluation_entries').createIndex({ year: 1 });
  await db.collection('evaluation_entries').createIndex({ batchId: 1, merchantNumber: 1 });
  await db.collection('evaluation_specialScore').createIndex({ year: 1 });
  await db.collection('evaluation_specialScore').createIndex({ batchId: 1, merchantNumber: 1 });
  await db.collection('evaluation_batches').createIndex({ year: 1 });
  console.log('[indexes] 年度相关索引已创建');

  console.log('迁移完成');
} finally {
  await client.close();
}
