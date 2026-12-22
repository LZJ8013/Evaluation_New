// 评价批次补齐脚本（幂等）
// 目标：按四个学期（2025春/2025秋/2026春/2026秋）补齐 evaluation_batches，
// 按商户 presencePeriods 写入各学期 targetMerchants，并锁定对应学期评分规则。
// 用法：node scripts/sync-evaluation-batches.mjs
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
    if (!process.env[key]) process.env[key] = line.slice(i + 1).trim().replace(/^"|"$/g, '');
  }
}

const PERIODS = [
  { year: 2025, semester: 'spring', name: '2025年春季学期', startDate: '2025-01-01T00:00:00.000Z', endDate: '2025-06-30T00:00:00.000Z' },
  { year: 2025, semester: 'autumn', name: '2025年秋季学期', startDate: '2025-07-01T00:00:00.000Z', endDate: '2025-12-31T00:00:00.000Z' },
  { year: 2026, semester: 'spring', name: '2026年春季学期', startDate: '2026-01-01T00:00:00.000Z', endDate: '2026-06-30T00:00:00.000Z' },
  { year: 2026, semester: 'autumn', name: '2026年秋季学期', startDate: '2026-07-01T00:00:00.000Z', endDate: '2026-12-31T00:00:00.000Z' },
];

function batchIdOf(year, semester) {
  if (year === 2025 && semester === 'spring') return 'BATCH_2025_352084'; // 兼容已有批次编号及历史数据
  return `BATCH_${year}_${semester === 'autumn' ? 'AUTUMN' : 'SPRING'}`;
}

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const db = client.db(process.env.MONGODB_DB || 'Evaluation_New');
const batchesCol = db.collection('evaluation_batches');
const standardsCol = db.collection('scoring_standards');
const merchantsCol = db.collection('merchants');
const now = new Date();

let inserted = 0, updated = 0, locked = 0;
for (const period of PERIODS) {
  const periodKey = `${period.year}-${period.semester}`;
  const merchants = await merchantsCol
    .find({ presencePeriods: periodKey }, { projection: { _id: 1, merchantNumber: 1 } })
    .sort({ merchantNumber: 1 })
    .toArray();
  const targetMerchants = merchants.map(m => String(m._id));
  const batchId = batchIdOf(period.year, period.semester);
  const existing = await batchesCol.findOne({ year: period.year, semester: period.semester });
  if (existing) {
    await batchesCol.updateOne(
      { _id: existing._id },
      { $set: { name: existing.name || period.name, targetMerchants, updatedAt: now } }
    );
    updated++;
  } else {
    await batchesCol.insertOne({
      batchId,
      name: period.name,
      year: period.year,
      semester: period.semester,
      startDate: new Date(period.startDate),
      endDate: new Date(period.endDate),
      description: '按学期商户名册自动补齐',
      evaluator: '1',
      status: 'active',
      targetMerchants,
      createdAt: now,
      updatedAt: now,
    });
    inserted++;
  }
  // 锁定对应学期评分规则，保证批次状态与规则状态一致
  const batchName = existing?.name || period.name;
  const std = await standardsCol.findOne({ year: period.year, semester: period.semester });
  if (std) {
    await standardsCol.updateOne(
      { _id: std._id },
      {
        $set: {
          status: 'locked',
          lockedAt: std.lockedAt || now.toISOString(),
          lockedByBatchId: batchId,
          lockedByBatchName: batchName,
          updatedAt: now,
        },
      }
    );
    locked++;
  } else {
    console.warn(`未找到 ${period.year} 年${period.semester === 'autumn' ? '秋' : '春'}季评分标准，跳过锁定`);
  }
  console.log(`${period.year} ${period.semester}: 批次 ${existing ? '已存在' : '新增'}，名册商户 ${targetMerchants.length} 家`);
}

console.log('批次：新增', inserted, '更新', updated, '总计', await batchesCol.countDocuments());
console.log('评分规则：锁定', locked, '已锁定总数', await standardsCol.countDocuments({ status: 'locked' }));
await client.close();
