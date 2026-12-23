// 将四个学期评分表中的评价基础数据导入数据库，并按当前公式算分、与官方评分表/汇总表对比
// 用法：TS_NODE_COMPILER_OPTIONS='{"module":"commonjs"}' npx ts-node --transpile-only scripts/import-eval-data.ts
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient } from 'mongodb';
import { calculateMerchantScore } from '../src/lib/scoring/calculate';

const root = process.cwd();
const envFile = path.join(root, '.env.local');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    if (!line.includes('=') || line.trim().startsWith('#')) continue;
    const i = line.indexOf('=');
    const key = line.slice(0, i).trim();
    if (!process.env[key]) process.env[key] = line.slice(i + 1).trim().replace(/^"|"$/g, '');
  }
}

const parsed = JSON.parse(fs.readFileSync(path.join(root, 'scripts/eval-import-data.json'), 'utf8'));
const std2025 = JSON.parse(fs.readFileSync(path.join(root, 'src/lib/scoring/standards/2025.json'), 'utf8'));
const std2026Autumn = JSON.parse(fs.readFileSync(path.join(root, 'src/lib/scoring/standards/2026-autumn.json'), 'utf8'));

// 同事核对确认：以下 17 条评分表差异按评分表分数合计为准（其余按系统统一公式计算）
const OFFICIAL_OVERRIDE_KEYS = new Set([
  '2025-spring:M25050044',
  '2025-autumn:M25050081',
  '2025-autumn:M25050044',
  '2026-spring:M25050126',
  '2026-spring:M26050005',
  '2026-spring:M25050081',
  '2026-spring:M25050028',
  '2026-spring:M25050045',
  '2026-spring:M25050044',
  '2026-spring:M26050003',
  '2026-autumn:M25050087',
  '2026-autumn:M25050032',
  '2026-autumn:M26050018',
  '2026-autumn:M25050041',
  '2026-autumn:M25050088',
  '2026-autumn:M25050042',
  '2026-autumn:M26050016',
]);

async function main() {
const now = new Date();
const client = new MongoClient(process.env.MONGODB_URI as string);
await client.connect();
const db = client.db(process.env.MONGODB_DB || 'Evaluation_New');

// 同步数据库中的评分标准（满意度口径、基础投入基准等）
for (const period of parsed) {
  const stdJson = period.periodKey === '2026-autumn' ? std2026Autumn : std2025;
  const set: Record<string, any> = {
    'operationStatus.satisfaction': stdJson.operationStatus.satisfaction,
    'baselines.totalInvestment': stdJson.baselines.totalInvestment,
    'baselines.unitInvestment': stdJson.baselines.unitInvestment,
    'enterpriseStrength.socialInsurance': stdJson.enterpriseStrength.socialInsurance,
    updatedAt: now,
  };
  await db.collection('scoring_standards').updateOne(
    { year: period.year, semester: period.semester },
    { $set: set }
  );
}

const report: any[] = [];

for (const period of parsed) {
  const { periodKey, year, semester, records } = period;
  const batch = await db.collection('evaluation_batches').findOne({ year, semester });
  if (!batch) throw new Error(`缺少评价批次 ${year} ${semester}`);
  const snapshots = await db.collection('merchant_years').find({ year, semester }).toArray();
  const snapMap = new Map(snapshots.map((s: any) => [s.merchantNumber, s]));
  const standard: any = periodKey === '2026-autumn' ? std2026Autumn : std2025;

  const entryOps: any[] = [];
  const specialOps: any[] = [];
  const scoreOps: any[] = [];
  const specialCleanup: any[] = [];
  const diffsSheet: any[] = [];
  const diffsSummary: any[] = [];
  const gradeDiffs: any[] = [];

  for (const rec of records) {
    if (!rec.merchantNumber) continue;
    const snap: any = snapMap.get(rec.merchantNumber) || {};
    const entryId = `ENTRY-${periodKey}-${rec.merchantNumber}`;
    const specialInput = {
      scoreItems: rec.specials.map((s: any) => ({
        ruleName: s.ruleName,
        points: s.points,
        status: 'active',
      })),
    };
    let result = calculateMerchantScore(rec.inputs, standard, specialInput, { referenceDate: new Date('2026-12-22T00:00:00+08:00') });

    // 按核对意见：17 条评分表差异商户以评分表分数合计为准
    if (OFFICIAL_OVERRIDE_KEYS.has(`${periodKey}:${rec.merchantNumber}`)) {
      const officialScore = Number(Number(rec.officialTotal).toFixed(2));
      // 89.5 分（含）以上统一标注为 90 分
      const adjustedScore = officialScore >= 89.5 && officialScore < 90 ? 90 : officialScore;
      const sortedThresholds = [...standard.gradeThresholds].sort((a: any, b: any) => b.minScore - a.minScore);
      const grade = (sortedThresholds.find((t: any) => adjustedScore >= t.minScore)?.grade ?? 'D') as any;
      const threshold = standard.gradeThresholds.find((t: any) => t.grade === grade);
      result = {
        ...result,
        totalScore: adjustedScore,
        baseGrade: grade,
        finalGrade: grade,
        grade,
        gradeLabel: threshold?.label ?? grade,
        gradeColor: threshold?.color ?? '#52c41a',
        scoreAdjustNote: `按核对意见以评分表分数为准（评分表 ${officialScore} 分）`,
      };
    }

    const entryDoc: Record<string, any> = {
      entryId,
      batchId: String(batch._id),
      year,
      semester,
      merchantNumber: rec.merchantNumber,
      merchantShortName: snap.shortName || snap.name || rec.sheetName,
      brandName: snap.name || rec.sheetName,
      merchantSnapshot: snap && snap._id ? { ...snap, _id: undefined } : snap,
      ...rec.inputs,
      remarks: `由 ${periodKey} 评分表导入（${rec.file}）`,
      status: 'completed',
      entryInfo: { entryPerson: '系统导入', entryDate: now },
      officialSheetTotal: rec.officialTotal,
      officialSheetItems: rec.officialItems,
      officialSummaryScore: rec.summaryScore ?? null,
      officialSummaryGrade: rec.summaryGrade ?? null,
      importSource: rec.file,
      totalScore: result.totalScore,
      grade: result.finalGrade,
      scoreCalculationDetails: {
        year,
        semester,
        standardVersion: result.standardVersion,
        standardName: result.standardName,
        baseScore: result.baseScore,
        dimensions: result.dimensions,
        special: result.special,
        totalScore: result.totalScore,
        baseGrade: result.baseGrade,
        finalGrade: result.finalGrade,
        gradeLabel: result.gradeLabel,
      },
      completedAt: result.calculatedAt,
      updatedAt: now,
    };
    entryOps.push({
      updateOne: {
        filter: { merchantNumber: rec.merchantNumber, year, semester },
        update: { $set: entryDoc, $setOnInsert: { createdAt: now } },
        upsert: true,
      },
    });

    if (rec.specials.length > 0) {
      const scoreItems = rec.specials.map((s: any) => ({
        ruleId: '',
        ruleName: s.ruleName,
        ruleType: s.points >= 0 ? 'bonus' : 'deduction',
        points: s.points,
        description: '评分表导入',
        evidence: '',
        status: 'active',
      }));
      const totalDeductionPoints = scoreItems.filter((x: any) => x.points < 0).reduce((s: number, x: any) => s + Math.abs(x.points), 0);
      const totalBonusPoints = scoreItems.filter((x: any) => x.points > 0).reduce((s: number, x: any) => s + x.points, 0);
      const specialDoc = {
        entryId: `SSE-${periodKey}-${rec.merchantNumber}`,
        batchId: batch.batchId,
        year,
        semester,
        merchantNumber: rec.merchantNumber,
        merchantName: snap.name || rec.sheetName,
        evaluationDate: now,
        evaluationPeriod: batch.name,
        scoreItems,
        totalDeductionPoints,
        totalBonusPoints,
        netPoints: totalBonusPoints - totalDeductionPoints,
        status: 'approved',
        entryInfo: { entryPerson: '系统导入', entryDate: now },
        remarks: '评分表导入',
        updatedAt: now,
      };
      specialOps.push({
        updateOne: {
          filter: { merchantNumber: rec.merchantNumber, batchId: batch.batchId, year, semester },
          update: { $set: specialDoc, $setOnInsert: { createdAt: now } },
          upsert: true,
        },
      });
    } else {
      specialCleanup.push({
        deleteMany: {
          filter: {
            merchantNumber: rec.merchantNumber,
            batchId: batch.batchId,
            year,
            semester,
            'entryInfo.entryPerson': '系统导入',
          },
        },
      });
    }

    const scoreDoc = {
      merchantNumber: rec.merchantNumber,
      merchantName: snap.name || rec.sheetName,
      year,
      semester,
      batchId: String(batch._id),
      entryId,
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
    scoreOps.push({
      updateOne: {
        filter: { merchantNumber: rec.merchantNumber, year, semester },
        update: { $set: scoreDoc, $setOnInsert: { createdAt: now } },
        upsert: true,
      },
    });

    const sheetDiff = Number((result.totalScore - rec.officialTotal).toFixed(2));
    if (Math.abs(sheetDiff) > 0.011) {
      diffsSheet.push({
        merchantNumber: rec.merchantNumber,
        name: snap.name || rec.sheetName,
        computed: result.totalScore,
        officialSheet: rec.officialTotal,
        diff: sheetDiff,
        grade: result.finalGrade,
        officialGrade: rec.summaryGrade,
      });
    }
    if (rec.summaryScore !== undefined) {
      const sumDiff = Number((result.totalScore - rec.summaryScore).toFixed(2));
      if (Math.abs(sumDiff) > 0.011) {
        diffsSummary.push({
          merchantNumber: rec.merchantNumber,
          name: snap.name || rec.sheetName,
          computed: result.totalScore,
          officialSummary: rec.summaryScore,
          diff: sumDiff,
        });
      }
      if (result.finalGrade !== rec.summaryGrade) {
        gradeDiffs.push({
          merchantNumber: rec.merchantNumber,
          name: snap.name || rec.sheetName,
          computedScore: result.totalScore,
          computedGrade: result.finalGrade,
          officialScore: rec.summaryScore,
          officialGrade: rec.summaryGrade,
        });
      }
    }
  }

  if (entryOps.length) await db.collection('evaluation_entries').bulkWrite(entryOps);
  if (specialOps.length) await db.collection('evaluation_specialScore').bulkWrite(specialOps);
  if (specialCleanup.length) await db.collection('evaluation_specialScore').bulkWrite(specialCleanup);
  if (scoreOps.length) await db.collection('evaluation_scores').bulkWrite(scoreOps);

  const summary = {
    periodKey,
    year,
    semester,
    batchId: batch.batchId,
    imported: records.length,
    matchedSheet: records.length - diffsSheet.length,
    matchedSummary: records.filter((r: any) => r.summaryScore !== undefined).length - diffsSummary.length,
    summaryTotal: records.filter((r: any) => r.summaryScore !== undefined).length,
    diffsSheet,
    diffsSummary,
    gradeDiffs,
  };
  report.push(summary);
  console.log(`\n=== ${periodKey} 导入 ${records.length} 家`);
  console.log(`  与评分表总分一致：${summary.matchedSheet}/${summary.imported}`);
  console.log(`  与汇总表结果一致：${summary.matchedSummary}/${summary.summaryTotal}，等级不一致 ${gradeDiffs.length}`);
  if (diffsSheet.length) console.log('  评分表差异：', diffsSheet.slice(0, 10));
  if (diffsSummary.length) console.log('  汇总表差异前5：', diffsSummary.slice(0, 5));
}

fs.writeFileSync('/tmp/eval-compare-report.json', JSON.stringify(report, null, 1));
console.log('\n对比报告已写入 /tmp/eval-compare-report.json');
await client.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
