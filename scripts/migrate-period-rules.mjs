// 迁移规则/分值到“年度 + 学期”周期：
// - scoring_standards 改为 (year, semester) 唯一
// - 存量 2025 规则归入 2025 春季；补齐 2025 秋季、2026 春季、2026 秋季规则草稿
// - evaluation_scores 增加 semester 并改为 (merchantNumber, year, semester) 唯一
// - 批次缺少 semester 时补 spring
// 用法：node scripts/migrate-period-rules.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const envFile = path.join(root, '.env.local');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    if (!line.includes('=') || line.trim().startsWith('#')) continue;
    const i = line.indexOf('=');
    const key = line.slice(0, i).trim();
    if (!process.env[key]) process.env[key] = line.slice(i + 1).trim();
  }
}

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const db = client.db(process.env.MONGODB_DB);
const now = new Date();

async function dropIndexIfExists(collection, key) {
  try {
    const indexes = await collection.indexes();
    for (const idx of indexes) {
      if (idx.name === '_id_') continue;
      const same = JSON.stringify(idx.key) === JSON.stringify(key);
      if (same) {
        await collection.dropIndex(idx.name);
        console.log(`[index] drop ${collection.collectionName}.${idx.name}`);
      }
    }
  } catch (e) {
    console.warn('[index] drop skip:', e.message);
  }
}

try {
  const standards = db.collection('scoring_standards');

  // 1) 旧版按年唯一索引迁移为 (year, semester)
  await dropIndexIfExists(standards, { year: 1 });

  // 2) 存量无 semester 规则默认归为春季
  const legacyDocs = await standards.find({ semester: { $exists: false } }).toArray();
  for (const doc of legacyDocs) {
    await standards.updateOne({ _id: doc._id }, { $set: { semester: 'spring', calculatorVersion: doc.calculatorVersion || 'v2025' } });
  }
  console.log(`[standards] legacy -> spring: ${legacyDocs.length}`);

  const spring2025 = await standards.findOne({ year: 2025, semester: 'spring' });
  const baseRules = spring2025 || JSON.parse(fs.readFileSync(path.join(root, 'src/lib/scoring/standards/2025.json'), 'utf8'));

  const strip = (doc) => {
    const { _id, createdAt, updatedAt, ...rest } = doc || {};
    return rest;
  };
  const editableBase = strip(baseRules);

  const ensureDraft = async (year, semester, extra) => {
    const existing = await standards.findOne({ year, semester });
    if (existing) {
      console.log(`[standards] exists ${year}-${semester} (${existing.status || 'draft'})`);
      return;
    }
    await standards.insertOne({
      ...editableBase,
      ...extra,
      year,
      semester,
      status: 'draft',
      calculatorVersion: extra.calculatorVersion || 'v2025',
      createdAt: now,
      updatedAt: now,
    });
    console.log(`[standards] created ${year}-${semester}`);
  };

  await ensureDraft(2025, 'autumn', {
    version: '2025-autumn.1',
    name: '2025年秋季学期校园商贸服务项目考核评定标准',
    effectiveFrom: '2025-09-01',
    calculatorVersion: 'v2025',
  });
  await ensureDraft(2026, 'spring', {
    version: '2026-spring.1',
    name: '2026年春季学期校园商贸服务项目考核评定标准',
    effectiveFrom: '2026-02-01',
    calculatorVersion: 'v2025',
  });

  const autumn2026 = JSON.parse(
    fs.readFileSync(path.join(root, 'src/lib/scoring/standards/2026-autumn.json'), 'utf8')
  );
  if (!(await standards.findOne({ year: 2026, semester: 'autumn' }))) {
    await standards.insertOne({
      ...autumn2026,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    });
    console.log('[standards] created 2026-autumn');
  } else {
    console.log('[standards] exists 2026-autumn');
  }

  await standards.createIndex({ year: 1, semester: 1 }, { unique: true });
  console.log('[index] scoring_standards (year, semester) unique');

  // 3) 分值表增加 semester
  const scores = db.collection('evaluation_scores');
  await dropIndexIfExists(scores, { merchantNumber: 1, year: 1 });
  const scoreRes = await scores.updateMany(
    { semester: { $exists: false } },
    { $set: { semester: 'spring' } }
  );
  await scores.createIndex({ merchantNumber: 1, year: 1, semester: 1 }, { unique: true });
  console.log(`[scores] semester set spring: ${scoreRes.modifiedCount}; index (merchantNumber, year, semester) unique`);

  // 4) 批次补 semester
  const batchRes = await db.collection('evaluation_batches').updateMany(
    { semester: { $exists: false } },
    { $set: { semester: 'spring' } }
  );
  console.log(`[batches] semester set spring: ${batchRes.modifiedCount}`);

  // 5) 归档索引增加 semester 维度（保持批次唯一）
  const archives = db.collection('evaluation_archives');
  await dropIndexIfExists(archives, { batchId: 1, year: 1, merchantNumber: 1 });
  await archives.createIndex({ batchId: 1, year: 1, semester: 1, merchantNumber: 1 }, { unique: true });
  console.log('[index] evaluation_archives (batchId, year, semester, merchantNumber) unique');
} finally {
  await client.close();
}
