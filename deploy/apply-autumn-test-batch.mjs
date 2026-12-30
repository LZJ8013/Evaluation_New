/**
 * 2026 秋季学期数据改动（幂等，可重复执行）
 *
 * 1. 把已有的 4 个正式批次标记为「已完成」
 * 2. 解锁 2026 秋季学期评分规则，便于在线调整做对比
 * 3. 创建一个「2026年秋季学期（测试录入）」测试批次：
 *    - 不占用学期唯一名额，不锁定规则，不进入数据大屏统计
 *    - 名册沿用 2026 秋季学期 131 家商户
 *
 * 用法：
 *   本地：node --env-file=.env.local deploy/apply-autumn-test-batch.mjs
 *   容器：docker compose exec app node /app/deploy/apply-autumn-test-batch.mjs
 */
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'Evaluation_New';
if (!uri) {
  console.error('缺少 MONGODB_URI 环境变量');
  process.exit(1);
}

const TEST_BATCH_ID = 'BATCH_2026_AUTUMN_TEST';
const TEST_BATCH_NAME = '2026年秋季学期（测试录入）';

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 20000 });

try {
  await client.connect();
  const db = client.db(dbName);

  // 0. 批次唯一索引改为「仅约束正式批次」，让测试批次可以与正式批次同学期共存
  const batchColl = db.collection('evaluation_batches');
  // 先给存量批次补上 isTest: false（部分索引只支持 $eq，不支持 $exists:false）
  const flagged = await batchColl.updateMany(
    { isTest: { $exists: false } },
    { $set: { isTest: false } }
  );
  if (flagged.modifiedCount) console.log(`[0] 存量批次标记 isTest=false：${flagged.modifiedCount} 个`);
  const indexes = await batchColl.indexes();
  const periodIndex = indexes.find((i) => i.name === 'uniq_batch_period');
  if (periodIndex && !periodIndex.partialFilterExpression) {
    await batchColl.dropIndex('uniq_batch_period');
    console.log('[0] 删除旧的整表唯一索引 uniq_batch_period');
  }
  await batchColl.createIndex(
    { year: 1, semester: 1 },
    {
      unique: true,
      name: 'uniq_batch_period',
      partialFilterExpression: { isTest: false },
    }
  );
  console.log('[0] 唯一索引已限定为正式批次（isTest=false 才校验同学期唯一）');

  // 1. 正式批次统一标记为已完成（测试批次不动）
  const finished = await db.collection('evaluation_batches').updateMany(
    { isTest: { $ne: true }, status: 'active' },
    { $set: { status: 'completed', updatedAt: new Date() } }
  );
  console.log(`[1] 标记为已完成的批次：${finished.modifiedCount} 个`);

  // 2. 解锁 2026 秋季学期评分规则
  const unlocked = await db.collection('scoring_standards').updateOne(
    { year: 2026, semester: 'autumn' },
    {
      $set: { status: 'draft', updatedAt: new Date() },
      $unset: { lockedAt: '', lockedByBatchId: '', lockedByBatchName: '' },
    }
  );
  console.log(`[2] 2026 秋规则解锁：匹配 ${unlocked.matchedCount}，修改 ${unlocked.modifiedCount}`);

  // 3. 创建/更新测试批次
  const official = await db.collection('evaluation_batches').findOne({
    batchId: 'BATCH_2026_AUTUMN',
  });
  const roster = official?.targetMerchants || (await db
    .collection('merchant_years')
    .distinct('merchantNumber', { year: 2026, semester: 'autumn' }));

  const now = new Date();
  const result = await db.collection('evaluation_batches').updateOne(
    { batchId: TEST_BATCH_ID },
    {
      $set: {
        name: TEST_BATCH_NAME,
        year: 2026,
        semester: 'autumn',
        status: 'active',
        isTest: true,
        startDate: official?.startDate || now,
        description: '测试批次：按原始评分表逐条录入，用于与已导入结果对比；不锁定规则，不进入数据大屏统计。',
        evaluator: '测试',
        targetMerchants: roster,
        updatedAt: now,
      },
      $setOnInsert: { batchId: TEST_BATCH_ID, createdAt: now },
    },
    { upsert: true }
  );
  console.log(
    `[3] 测试批次：${result.upsertedCount ? '已创建' : '已存在并更新'}，名册 ${roster.length} 家，编号 ${TEST_BATCH_ID}`
  );

  const batches = await db
    .collection('evaluation_batches')
    .find({}, { projection: { batchId: 1, name: 1, year: 1, semester: 1, status: 1, isTest: 1 } })
    .sort({ year: -1, semester: 1 })
    .toArray();
  console.log('\n当前批次列表：');
  for (const b of batches) {
    console.log(
      `  ${b.year} ${b.semester === 'autumn' ? '秋' : '春'}  ${b.status.padEnd(9)} ${b.isTest ? '[测试] ' : ''}${b.name}  (${b.batchId})`
    );
  }
} finally {
  await client.close();
}
