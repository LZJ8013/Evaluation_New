#!/usr/bin/env node
/**
 * 数据导出脚本：把当前 MongoDB 的全部集合导出为可迁移的 JSON 快照
 * 用法（在项目根目录执行，需先在 .env.local 中配置 MONGODB_URI / MONGODB_DB）：
 *   node --env-file=.env.local deploy/seed-export.mjs
 * 输出目录：deploy/seed/
 */
import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient, ObjectId } from 'mongodb';

// 可选：指定 DNS，避免 SRV 解析超时（例如连接 MongoDB Atlas）
if (process.env.MONGODB_DNS_SERVERS) {
  dns.setServers(process.env.MONGODB_DNS_SERVERS.split(',').map(s => s.trim()).filter(Boolean));
}

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'Evaluation_New';
if (!uri) {
  console.error('缺少 MONGODB_URI 环境变量');
  process.exit(1);
}

// 把 BSON 特殊类型转成可读写的 JSON 标记，导入时再还原
function encode(value) {
  if (value === null || value === undefined) return value;
  if (value instanceof ObjectId) return { $oid: value.toHexString() };
  if (value instanceof Date) return { $date: value.toISOString() };
  if (Buffer.isBuffer(value)) return { $binary: value.toString('base64') };
  if (Array.isArray(value)) return value.map(encode);
  if (typeof value === 'object') {
    // Decimal128 / Long 等驱动类型自带 _bsontype
    if (value._bsontype === 'Decimal128') return { $numberDecimal: value.toString() };
    if (value._bsontype === 'Long' || value._bsontype === 'Int32' || value._bsontype === 'Double') {
      return Number(value.toString());
    }
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = encode(v);
    return out;
  }
  return value;
}

const outDir = path.join('deploy', 'seed');
fs.mkdirSync(outDir, { recursive: true });

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 20000, family: 4 });
await client.connect();
const db = client.db(dbName);
const collections = (await db.listCollections().toArray())
  .map(c => c.name)
  .filter(name => !name.startsWith('system.'))
  .sort();

const summary = [];
for (const name of collections) {
  const docs = await db.collection(name).find({}).toArray();
  fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(encode(docs), null, 0));
  summary.push({ collection: name, count: docs.length, bytes: fs.statSync(path.join(outDir, `${name}.json`)).size });
  console.log(`${name}: ${docs.length} 条`);
}

fs.writeFileSync(
  path.join(outDir, '_manifest.json'),
  JSON.stringify({ exportedAt: new Date().toISOString(), sourceDatabase: dbName, collections: summary }, null, 2)
);
await client.close();
console.log(`\n导出完成，共 ${collections.length} 个集合，目录：${outDir}`);
