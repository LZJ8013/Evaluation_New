// 商户学期名册迁移：
// - merchant_years 增加 semester（存量数据默认 spring）并建立 (merchantNumber, year, semester) 唯一索引
// - evaluation_entries 增加 semester（默认 spring）
// - 移除旧唯一索引，保留历史
// 用法：node scripts/migrate-merchant-period.mjs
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

async function dropMatchingIndexes(collection, predicate) {
  try {
    const indexes = await collection.indexes();
    for (const idx of indexes) {
      if (idx.name === '_id_') continue;
      if (predicate(idx)) {
        await collection.dropIndex(idx.name);
        console.log(`[index] drop ${collection.collectionName}.${idx.name}`);
      }
    }
  } catch (e) {
    console.warn('[index] skip:', e.message);
  }
}

try {
  const merchantYears = db.collection('merchant_years');
  // 旧索引可能是 merchantNumber_1_year_1（唯一）或类似
  await dropMatchingIndexes(
    merchantYears,
    idx =>
      idx.unique &&
      idx.key &&
      idx.key.merchantNumber === 1 &&
      idx.key.year === 1 &&
      idx.key.semester === undefined
  );
  const yearsRes = await merchantYears.updateMany(
    { semester: { $exists: false } },
    { $set: { semester: 'spring' } }
  );
  await merchantYears.createIndex(
    { merchantNumber: 1, year: 1, semester: 1 },
    { unique: true, name: 'merchant_period_unique' }
  );
  console.log(`[merchant_years] set semester spring: ${yearsRes.modifiedCount}`);

  const entries = db.collection('evaluation_entries');
  const entryRes = await entries.updateMany(
    { semester: { $exists: false } },
    { $set: { semester: 'spring' } }
  );
  console.log(`[evaluation_entries] set semester spring: ${entryRes.modifiedCount}`);
} finally {
  await client.close();
}
