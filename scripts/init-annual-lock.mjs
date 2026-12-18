// 初始化年度评价规则锁定与归档索引：
// - 为已经处于 active/completed 的批次锁定对应年度评分规则
// - 创建 evaluation_archives 相关索引
// 用法：node scripts/init-annual-lock.mjs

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

try {
  const now = new Date();
  const batches = await db.collection('evaluation_batches').find({ status: { $in: ['active', 'completed'] } }).toArray();
  for (const batch of batches) {
    const year = batch.year;
    if (!year) continue;
    const standardsCol = db.collection('scoring_standards');
    let standard = await standardsCol.findOne({ year });
    if (!standard) {
      const file = path.join(root, 'src', 'lib', 'scoring', 'standards', `${year}.json`);
      if (!fs.existsSync(file)) {
        console.warn(`[skip] ${year} 年度没有算法文件，批次 ${batch.batchId} 无法锁定规则`);
        continue;
      }
      const builtin = JSON.parse(fs.readFileSync(file, 'utf8'));
      await standardsCol.updateOne(
        { year },
        {
          $set: {
            ...builtin,
            status: 'locked',
            lockedAt: now.toISOString(),
            lockedByBatchId: batch.batchId,
            lockedByBatchName: batch.name,
            updatedAt: now,
          },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true }
      );
      console.log(`[lock] ${year} 年度规则已写入并锁定（批次 ${batch.batchId}）`);
    } else if (standard.status !== 'locked') {
      await standardsCol.updateOne(
        { year },
        {
          $set: {
            status: 'locked',
            lockedAt: now.toISOString(),
            lockedByBatchId: batch.batchId,
            lockedByBatchName: batch.name,
            updatedAt: now,
          },
        }
      );
      console.log(`[lock] ${year} 年度规则已锁定（批次 ${batch.batchId}）`);
    } else {
      console.log(`[ok] ${year} 年度规则已锁定（${standard.lockedByBatchId || '-'}）`);
    }
  }

  await db.collection('evaluation_archives').createIndex(
    { batchId: 1, year: 1, merchantNumber: 1 },
    { unique: true }
  );
  await db.collection('evaluation_archives').createIndex({ year: 1 });
  await db.collection('evaluation_archives').createIndex({ merchantNumber: 1 });
  await db.collection('merchant_years').createIndex({ year: 1, archived: 1 });
  console.log('[indexes] evaluation_archives 归档索引已创建');
} finally {
  await client.close();
}
