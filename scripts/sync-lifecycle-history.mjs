// 生命周期与历史状态同步脚本（幂等）
// 数据来源：scripts/lifecycle-history-data.json（由四个学期评分汇总表、0分商户明细、最新商户信息表、各学期商户信息采集表核对生成）
// 功能：
// 1. 点位库 locations：更新/新增点位，标记启用/停用学期、当前商户与历史商户、出现学期
// 2. 商户库 merchants：规范名称/公司名称/别名，标记 active/closed/merged 生命周期、首末学期、停业原因
// 3. 入驻关系 merchant_occupancies：按商户-点位写入起止学期、状态、出现学期，保留换商户/搬迁历史
// 4. 学期快照 merchant_years：补齐 2025春/2025秋/2026春/2026秋 名册快照，统一规范名称，保留历史叫法
// 用法：node scripts/sync-lifecycle-history.mjs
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

const plan = JSON.parse(fs.readFileSync(path.join(__dirname, 'lifecycle-history-data.json'), 'utf8'));
const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const db = client.db(process.env.MONGODB_DB || 'Evaluation_New');
const merchantsCol = db.collection('merchants');
const locationsCol = db.collection('locations');
const occupanciesCol = db.collection('merchant_occupancies');
const yearsCol = db.collection('merchant_years');

const now = new Date();
const locById = new Map(plan.locations.map(l => [l.locationId, l]));
const merchantByNumber = new Map(plan.merchants.map(m => [m.merchantNumber, m]));

function categoryOf(loc) {
  const major = loc?.majorCategory || '';
  const minor = loc?.minorCategory || '';
  return { primaryCategory: major || '服务', secondaryCategory: minor || '其他' };
}
function licenseOf(m) {
  const c = m.companyName || '';
  if (c === '免证照（便民维修类）' || c.includes('免证照')) return '免证照';
  if (c === '无照' || c === '执照异地') return c;
  if (!c) return '无照';
  return '有';
}
function foodOf(loc) {
  return loc?.majorCategory === '餐饮' ? '是' : '否';
}
function periodStatusOf(m, periodKey) {
  const periods = m.periods || [];
  const last = periods[periods.length - 1];
  if (periodKey === last) {
    if (m.status === 'active') return 'active';
    return 'closed';
  }
  return 'historical';
}

// 1. 点位库
let locInserted = 0, locUpdated = 0;
for (const l of plan.locations) {
  const doc = {
    locationId: l.locationId,
    locationKey: l.locationKey,
    name: l.name,
    address: l.address,
    building: l.building || '',
    area: l.area ?? null,
    department: l.department || '',
    pointType: l.pointType || 'room',
    status: l.status,
    openedYear: l.openedYear,
    openedSemester: l.openedSemester,
    closedYear: l.closedYear ?? null,
    closedSemester: l.closedSemester ?? null,
    currentMerchantNumbers: l.currentMerchantNumbers || [],
    historicalMerchantNumbers: l.historicalMerchantNumbers || [],
    presencePeriods: l.presencePeriods || [],
    majorCategory: l.majorCategory || '',
    minorCategory: l.minorCategory || '',
    notes: l.notes || '',
    anomalies: l.anomalies || [],
    hasAnomaly: Boolean(l.hasAnomaly || (l.anomalies && l.anomalies.length)),
    updatedAt: now,
  };
  const existing = await locationsCol.findOne({ locationId: l.locationId });
  if (existing) {
    await locationsCol.updateOne({ locationId: l.locationId }, { $set: doc });
    locUpdated++;
  } else {
    await locationsCol.insertOne({ ...doc, createdAt: now });
    locInserted++;
  }
}

// 2. 商户库
let merchantInserted = 0, merchantUpdated = 0;
for (const m of plan.merchants) {
  const loc = locById.get(m.locationId);
  const { primaryCategory, secondaryCategory } = categoryOf(loc);
  const common = {
    name: m.canonicalName,
    shortName: m.canonicalName,
    canonicalName: m.canonicalName,
    companyName: m.companyName || '',
    aliases: m.aliases || [],
    location: loc?.name || m.latestPoint || '',
    locationId: m.locationId,
    locationKey: loc?.locationKey || '',
    status: m.status === 'active' ? 'active' : 'inactive',
    lifecycleStatus: m.lifecycleStatus,
    openedYear: m.openedYear,
    openedSemester: m.openedSemester,
    closedYear: m.closedYear ?? null,
    closedSemester: m.closedSemester ?? null,
    closedReason: m.closedReason || '',
    presencePeriods: m.periods || [],
    notes: m.notes || '',
    anomalies: m.anomalies || [],
    hasAnomaly: Boolean(m.hasAnomaly || (m.anomalies && m.anomalies.length)),
    updatedAt: now,
  };
  if (m.license) common.license = m.license;
  const existing = await merchantsCol.findOne({ merchantNumber: m.merchantNumber });
  if (existing) {
    await merchantsCol.updateOne({ merchantNumber: m.merchantNumber }, { $set: common });
    merchantUpdated++;
  } else {
    const doc = {
      merchantNumber: m.merchantNumber,
      primaryCategory,
      secondaryCategory,
      foodInvolvement: foodOf(loc),
      businessScope: secondaryCategory,
      businessHours: '',
      area: loc?.area ?? null,
      license: licenseOf(m),
      department: loc?.department || '',
      phone: '',
      rating: 0,
      merchantCode: '',
      source: 'lifecycle-sync',
      ...common,
      createdAt: now,
    };
    await merchantsCol.insertOne(doc);
    merchantInserted++;
  }
}

// 3. 入驻关系
let occInserted = 0, occUpdated = 0;
for (const m of plan.merchants) {
  for (const occ of m.occupancies || []) {
    const loc = locById.get(occ.locationId);
    if (!loc) continue;
    const filter = {
      merchantNumber: m.merchantNumber,
      locationId: occ.locationId,
      startYear: occ.startYear,
      startSemester: occ.startSemester,
    };
    const update = {
      $set: {
        merchantNumber: m.merchantNumber,
        locationId: occ.locationId,
        locationKey: loc.locationKey,
        startYear: occ.startYear,
        startSemester: occ.startSemester,
        endYear: occ.endYear ?? null,
        endSemester: occ.endSemester ?? null,
        status: occ.status === 'active' ? 'active' : 'ended',
        periods: occ.periods || [],
        merchantName: m.canonicalName,
        companyName: m.companyName || '',
        source: 'lifecycle-sync',
        notes: m.status === 'merged' ? '重复记录合并' : (m.notes || ''),
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now },
    };
    const r = await occupanciesCol.updateOne(filter, update, { upsert: true });
    if (r.upsertedCount) occInserted++; else occUpdated++;
  }
}

// 4. 学期快照
// 先更新原有 2025 春快照（保留其已有营业时间/电话等字段）
let yearUpdated = 0, yearInserted = 0;
for (const m of plan.merchants) {
  const loc = locById.get(m.locationId);
  if (!loc) continue;
  const periodKey = '2025-spring';
  const res = await yearsCol.updateOne(
    { merchantNumber: m.merchantNumber, year: 2025, semester: 'spring' },
    {
      $set: {
        name: m.canonicalName,
        shortName: m.canonicalName,
        canonicalName: m.canonicalName,
        companyName: m.companyName || '',
        aliases: m.aliases || [],
        locationId: m.locationId,
        locationKey: loc.locationKey,
        location: loc.name,
        lifecycleStatus: m.lifecycleStatus,
        periodStatus: periodStatusOf(m, periodKey),
        updatedAt: now,
      },
    }
  );
  if (res.matchedCount) yearUpdated++;
}

for (const s of plan.snapshots) {
  const periodKey = `${s.year}-${s.semester}`;
  const m = merchantByNumber.get(s.merchantNumber);
  const loc = locById.get(s.locationId);
  if (!m || !loc) continue;
  const { primaryCategory, secondaryCategory } = categoryOf(loc);
  const filter = { merchantNumber: s.merchantNumber, year: s.year, semester: s.semester };
  const existing = await yearsCol.findOne(filter);
  if (existing) {
    await yearsCol.updateOne(filter, {
      $set: {
        name: s.name,
        shortName: s.shortName,
        canonicalName: s.canonicalName,
        historicalName: s.historicalName,
        rawName: s.rawName,
        companyName: s.companyName || '',
        aliases: s.aliases || [],
        locationId: s.locationId,
        locationKey: loc.locationKey,
        location: loc.name,
        lifecycleStatus: m.lifecycleStatus,
        periodStatus: periodStatusOf(m, periodKey),
        ...(s.score !== null && s.score !== undefined ? { score: s.score } : {}),
        ...(s.grade ? { grade: s.grade } : {}),
        ...(s.category ? { evaluationCategory: s.category } : {}),
        updatedAt: now,
      },
    });
  } else {
    await yearsCol.insertOne({
      merchantNumber: s.merchantNumber,
      year: s.year,
      semester: s.semester,
      annualStatus: 'active',
      name: s.name,
      shortName: s.shortName,
      canonicalName: s.canonicalName,
      historicalName: s.historicalName,
      rawName: s.rawName,
      companyName: s.companyName || '',
      aliases: s.aliases || [],
      location: loc.name,
      locationId: s.locationId,
      locationKey: loc.locationKey,
      area: loc.area ?? null,
      department: loc.department || '',
      primaryCategory,
      secondaryCategory,
      businessScope: secondaryCategory,
      foodInvolvement: foodOf(loc),
      businessHours: '',
      phone: '',
      license: licenseOf(m),
      notes: m.notes || '',
      rating: 0,
      score: s.score ?? null,
      grade: s.grade ?? null,
      evaluationCategory: s.category || '',
      lifecycleStatus: m.lifecycleStatus,
      periodStatus: periodStatusOf(m, periodKey),
      snapshotLocked: false,
      source: 'lifecycle-sync',
      createdAt: now,
      updatedAt: now,
    });
    yearInserted++;
  }
}

console.log('点位库 locations：新增', locInserted, '更新', locUpdated, '总计', await locationsCol.countDocuments());
console.log('商户库 merchants：新增', merchantInserted, '更新', merchantUpdated, '总计', await merchantsCol.countDocuments());
console.log('入驻关系 merchant_occupancies：新增', occInserted, '更新', occUpdated, '总计', await occupanciesCol.countDocuments());
console.log('学期快照 merchant_years：更新2025春', yearUpdated, '新增', yearInserted, '总计', await yearsCol.countDocuments());
await client.close();
