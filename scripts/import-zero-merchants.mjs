// 导入 2025 春/秋 0分商户明细：未出现在评分表中的商户按 0 分录入系统
// 用法：node scripts/import-zero-merchants.mjs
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

const std2025 = JSON.parse(fs.readFileSync(path.join(root, 'src/lib/scoring/standards/2025.json'), 'utf8'));

// 0分商户明细（2025春、2025秋两份名单相同）
const ZERO_MERCHANTS = [
  ['南区7号楼水果店', 'M25050065'],
  ['C楼地下友林便利店', 'M25050011'],
  ['C楼地下鲜果便利店', 'M25050026'],
  ['南区7号楼奶茶店', 'M25050066'],
  ['南区快递服务站', 'M25050060'],
  ['C楼一层美发', 'M25050077'],
  ['南区7号楼理发', 'M25050062'],
  ['休闲长廊摄影', 'M25050081'],
  ['休闲长廊电信', 'M25050140'],
  ['C楼电信', 'M26050006'],
  ['C楼联通', 'M26050007'],
  ['南区15号楼修车1', 'M25050072'],
  ['南区15号楼修车2', 'M25050071'],
  ['紫荆10号楼修车', 'M25050092'],
  ['照澜院纪念品店', 'M25050008'],
  ['C楼纪念品店', 'M25050028'],
  ['明理楼复印店', 'M25050086'],
  ['生物医学馆复印室', 'M25050088'],
  ['蓝旗营助老餐厅', 'M26050029'],
];

const now = new Date();
const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const db = client.db(process.env.MONGODB_DB || 'Evaluation_New');

const gradeLabel = std2025.gradeThresholds.find(g => g.grade === 'D')?.label || '亟待提升商户';
let inserted = 0, skipped = 0;

for (const semester of ['spring', 'autumn']) {
  const periodKey = `2025-${semester}`;
  const batch = await db.collection('evaluation_batches').findOne({ year: 2025, semester });
  if (!batch) throw new Error(`缺少批次 2025 ${semester}`);
  const snapshots = await db.collection('merchant_years').find({ year: 2025, semester }).toArray();
  const snapMap = new Map(snapshots.map(s => [s.merchantNumber, s]));

  for (const [zeroName, merchantNumber] of ZERO_MERCHANTS) {
    const existingScore = await db.collection('evaluation_scores').findOne({ merchantNumber, year: 2025, semester });
    if (existingScore) {
      skipped++;
      continue;
    }
    const snap = snapMap.get(merchantNumber) || {};
    const entryId = `ENTRY-${periodKey}-${merchantNumber}`;
    const merchantName = snap.name || zeroName;
    const breakdown = {
      standardVersion: std2025.version,
      standardName: std2025.name,
      totalBaseScore: std2025.totalBaseScore,
      baseScore: 0,
      dimensions: {
        enterpriseStrength: { key: 'enterpriseStrength', name: '企业实力', maxScore: 22, subtotal: 0, items: [] },
        hardwareFacilities: { key: 'hardwareFacilities', name: '硬件设施', maxScore: 10, subtotal: 0, items: [] },
        operationStatus: { key: 'operationStatus', name: '运营状况', maxScore: 68, subtotal: 0, items: [] },
      },
      special: { scoreItems: [], totalBonus: 0, totalDeduction: 0, netScore: 0, downgradeLevel: 0, downgradeReason: '' },
      totalScore: 0,
      baseGrade: 'D',
      finalGrade: 'D',
      gradeLabel,
      calculatedAt: now.toISOString(),
      referenceDate: '2026-12-22T00:00:00+08:00',
    };

    await db.collection('evaluation_entries').updateOne(
      { merchantNumber, year: 2025, semester },
      {
        $set: {
          entryId,
          batchId: String(batch._id),
          year: 2025,
          semester,
          merchantNumber,
          merchantShortName: snap.shortName || snap.name || zeroName,
          brandName: snap.name || zeroName,
          merchantSnapshot: snap && snap._id ? { ...snap, _id: undefined } : snap,
          remarks: `0分商户明细导入（未评分，按0分计，原名称：${zeroName}）`,
          status: 'completed',
          entryInfo: { entryPerson: '系统导入', entryDate: now },
          isZeroScore: true,
          zeroScoreReason: '0分商户明细（未评分）',
          officialSummaryScore: 0,
          officialSummaryGrade: 'D',
          totalScore: 0,
          grade: 'D',
          scoreCalculationDetails: breakdown,
          completedAt: now,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );

    await db.collection('evaluation_scores').updateOne(
      { merchantNumber, year: 2025, semester },
      {
        $set: {
          merchantNumber,
          merchantName,
          year: 2025,
          semester,
          batchId: String(batch._id),
          entryId,
          standardVersion: std2025.version,
          standardName: std2025.name,
          dimensionScores: {
            enterpriseStrength: { subtotal: 0, maxScore: 22 },
            hardwareFacilities: { subtotal: 0, maxScore: 10 },
            operationStatus: { subtotal: 0, maxScore: 68 },
          },
          baseScore: 0,
          specialPoints: 0,
          totalScore: 0,
          baseGrade: 'D',
          downgradeLevel: 0,
          finalGrade: 'D',
          gradeLabel,
          isZeroScore: true,
          zeroScoreReason: '0分商户明细（未评分）',
          breakdown,
          calculatedAt: now,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );
    inserted++;
    console.log(`${periodKey} 0分录入：${merchantName}（${merchantNumber}）`);
  }
}

console.log(`完成：新增 0 分记录 ${inserted} 条，已有评分跳过 ${skipped} 条`);
await client.close();
