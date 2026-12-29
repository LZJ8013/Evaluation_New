#!/usr/bin/env node
/**
 * 数据导入脚本：把 deploy/seed/ 下的 JSON 快照导入目标 MongoDB
 * 用法（在 app 容器内执行）：
 *   docker compose exec app node /app/deploy/seed-import.mjs
 * 可选参数：--dir=/app/deploy/seed  --drop（先清空目标集合再导入）
 */
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient, ObjectId } from 'mongodb';

const args = process.argv.slice(2);
const dirArg = args.find(a => a.startsWith('--dir='));
const drop = args.includes('--drop');
const seedDir = dirArg ? dirArg.split('=')[1] : '/app/deploy/seed';

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'Evaluation_New';
if (!uri) {
  console.error('缺少 MONGODB_URI 环境变量');
  process.exit(1);
}
if (!fs.existsSync(seedDir)) {
  console.error(`未找到种子目录：${seedDir}`);
  process.exit(1);
}

// 还原导出时标记的 BSON 特殊类型
function decode(value) {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(decode);
  if (typeof value === 'object') {
    if (typeof value.$oid === 'string') return new ObjectId(value.$oid);
    if (typeof value.$date === 'string') return new Date(value.$date);
    if (typeof value.$binary === 'string') return Buffer.from(value.$binary, 'base64');
    if (value.$numberDecimal !== undefined) return value.$numberDecimal;
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = decode(v);
    return out;
  }
  return value;
}

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 20000 });
await client.connect();
const db = client.db(dbName);

const files = fs.readdirSync(seedDir).filter(f => f.endsWith('.json') && !f.startsWith('_'));
let total = 0;
for (const file of files) {
  const collection = path.basename(file, '.json');
  const docs = decode(JSON.parse(fs.readFileSync(path.join(seedDir, file), 'utf8')));
  if (!Array.isArray(docs) || docs.length === 0) {
    console.log(`${collection}: 跳过（无数据）`);
    continue;
  }
  if (drop) {
    await db.collection(collection).deleteMany({});
  }
  // 按 _id 覆盖写入，可重复执行
  await db.collection(collection).bulkWrite(
    docs.map(doc => ({
      replaceOne: {
        filter: doc._id ? { _id: doc._id } : { _id: doc.id },
        replacement: doc,
        upsert: true,
      },
    })),
    { ordered: false }
  );
  // 没有 _id 的文档无法 upsert，单独插入兜底
  const withoutId = docs.filter(d => !d._id);
  if (withoutId.length) await db.collection(collection).insertMany(withoutId);

  total += docs.length;
  console.log(`${collection}: 导入 ${docs.length} 条`);
}

console.log(`\n导入完成，共 ${total} 条文档，数据库：${dbName}`);
await client.close();
