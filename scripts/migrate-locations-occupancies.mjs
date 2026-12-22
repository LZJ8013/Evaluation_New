// 点位库 + 商户入驻关系迁移：
// - 新建 locations（点位/房屋库）：一个点位一个固定记录，同地址多摊位按业态细分点位键
// - 新建 merchant_occupancies（商户-点位入驻关系）：记录商户在某点位的起止学期
// - 商户主体补充 locationId / canonicalName / aliases，历史快照补充 locationId
// - 统一已知的同一商户/同一点位不同名称（别名保留，主名称规范化）
// 用法：node scripts/migrate-locations-occupancies.mjs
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

const merchantsCol = db.collection('merchants');
const merchantYearsCol = db.collection('merchant_years');
const locationsCol = db.collection('locations');
const occupanciesCol = db.collection('merchant_occupancies');

function cleanLocationText(location) {
  return String(location || '').trim().replace(/\s+/g, '');
}

// 与 src/lib/locations.ts 保持一致的点位细分规则
function getPointSuffix(location, merchantName = '', secondaryCategory = '') {
  const loc = cleanLocationText(location);
  const name = String(merchantName || '');
  const cat = String(secondaryCategory || '');

  if (loc.includes('西区市场')) {
    if (name.includes('口腔')) return '口腔诊所';
    if (name.includes('美发') || name.includes('美容')) return '美发';
    if (name.includes('洗衣店')) return '洗衣店';
    if (name.includes('洗衣摊位') || name.includes('后厅洗衣')) return '洗衣摊位';
    if (name.includes('修鞋')) return '修鞋';
    if (name.includes('钟表')) return '钟表维修';
    if (name.includes('电器')) return '电器维修';
    if (name.includes('数码维修（二）') || name.includes('数码维修二') || name.includes('电子设备维修（二）')) return '数码维修二';
    if (name.includes('数码维修（一）') || name.includes('数码维修一') || name.includes('电子设备维修（一）')) return '数码维修一';
    if (name.includes('裁缝') || name.includes('修衣')) return '裁缝';
    if (name.includes('配钥匙') || name.includes('修锁')) return '配钥匙';
    return cat || undefined;
  }

  if (loc.includes('蓝旗营小区底商2号楼一层')) {
    if (name.includes('诗碧曼')) return '诗碧曼美容';
    if (name.includes('蔷薇林') || name.includes('再青椿')) return '蔷薇林美容';
    if (name.includes('尤尼克斯') || name.includes('体育')) return '尤尼克斯体育用品';
    if (name.includes('花店') || name.includes('爱情海') || name.includes('鲜花')) return '爱情海花店';
    if (name.includes('酒')) return '酒美汇酒水';
    if (name.includes('洗衣店-二') || name.includes('二店')) return '智慧皮具洗衣二';
    if (name.includes('洗衣') || name.includes('翰皇') || name.includes('翰洗衣') || name.includes('汉诺') || name.includes('智慧皮具')) {
      return '智慧皮具洗衣一';
    }
    if (name.includes('燕紫') || name.includes('养生') || name.includes('按摩')) return '燕紫康养';
    return cat || undefined;
  }

  if (loc.includes('蓝旗营小区底商1号楼2层')) {
    if (name.includes('迎彩') || name.includes('小美院')) return '迎彩艺术培训';
    if (name.includes('春畦') || name.includes('钢琴')) return '春畦艺术培训';
    if (name.includes('证券')) return '首创证券';
    return cat || undefined;
  }

  if (loc.includes('照澜院商业街原澜园超市')) {
    if (name.includes('麦当劳')) return '麦当劳';
    if (name.includes('霸王茶姬') || name.includes('茶')) return '霸王茶姬';
    return cat || undefined;
  }

  if (loc.includes('西北社区西侧平房')) {
    if (name.includes('赛百味')) return '赛百味';
    if (name.includes('理发') || name.includes('美发') || name.includes('晨飞阳')) return '晨飞阳理发';
    if (name.includes('好邻居') || name.includes('便利店')) return '好邻居便利店';
    return cat || undefined;
  }

  if (loc.includes('荷清苑') && loc.includes('二层')) {
    if (name.includes('理发') || name.includes('美发')) return '理发店';
    if (name.includes('艾灸') || name.includes('养生') || name.includes('保健')) return '保健养生馆';
    return cat || undefined;
  }

  return undefined;
}

function buildPointKey(location, merchantName, secondaryCategory) {
  const loc = cleanLocationText(location);
  if (!loc) return undefined;
  const suffix = getPointSuffix(loc, merchantName, secondaryCategory);
  const base = `LOC:${loc}`;
  return suffix ? `${base}#${suffix}` : base;
}

function guessBuilding(location) {
  const loc = cleanLocationText(location);
  const match = loc.match(/^(.+?(?:楼|馆|大厦|市场|社区|长廊|园区))/);
  return match ? match[1] : undefined;
}

// 已知同一商户/同一点位的不规范名称统一（主名称规范，旧名称保留为别名）
const NAME_NORMALIZATION = {
  M25050027: { canonicalName: 'C楼地下一层U洗铺洗衣', aliases: ['C楼地下一层洗衣-翰皇', 'C楼地下翰皇洗衣', 'C楼地下优洗铺洗衣'] },
  M25050097: { canonicalName: '蓝旗营智慧皮具洗衣店', aliases: ['蓝旗营洗衣店', '蓝旗营翰洗衣1', '蓝旗营翰洗衣2', '蓝旗营汉诺洗衣', '蓝旗营翰皇'] },
  M25050015: { canonicalName: '蓝旗营蔷薇林美容店', aliases: ['蓝旗营美容店-蔷薇林', '蓝旗营再青椿'] },
  M25050003: { canonicalName: '蓝旗营迎彩艺术培训', aliases: ['蓝旗营艺术培训-迎彩', '五道口小美院'] },
  M25050004: { canonicalName: '蓝旗营艺术培训-春畦', aliases: ['蓝旗营艺术培训-春耕', '蓝旗营钢琴培训'] },
  M25050021: { canonicalName: '医学楼天伦佳印打印店', aliases: ['医学楼复印室', '医学楼文印'] },
  M25050064: { canonicalName: 'C楼地下一层福奈特干洗店', aliases: ['C楼干洗店', 'C楼地下福奈特干洗店'] },
  M25050042: { canonicalName: '清华园文化创意园门口B-05打印店', aliases: ['园区打印店'] },
  M25050088: { canonicalName: '生物医学馆打印店', aliases: ['生物医学馆复印室', '生物医学馆复印'] },
  M25050056: { canonicalName: '荷清苑超市', aliases: ['荷清苑物美超市'] },
  M25050014: { canonicalName: '荷清苑二层保健养生馆', aliases: ['荷清苑艾灸馆'] },
  M25050137: { canonicalName: '观畴园地下书店', aliases: ['观畴园地下书咖'] },
  M25050149: { canonicalName: '蒙楼咖啡新学堂店', aliases: ['国际交流中心咖啡'] },
  M25050133: { canonicalName: '人文社科图书馆咖啡厅', aliases: ['人文社科安家小厨'] },
  M25050135: { canonicalName: '生物医学馆咖啡厅', aliases: ['生物医学馆咖啡'] },
  M25050139: { canonicalName: '蓝旗营一层咖啡厅（双风车）', aliases: ['蓝旗营一层咖啡厅-双风车', '蓝旗营双风车咖啡'] },
  M25050151: { canonicalName: '经管学院咖啡厅', aliases: ['经管学院咖啡'] },
  M25050032: { canonicalName: 'C楼一层打印店', aliases: ['C楼一层文印', 'C楼一层美立特打印店'] },
  M25050034: { canonicalName: 'C楼113卡迪普摄影', aliases: ['C楼113照相馆', 'C楼咔咔摄影'] },
  M25050038: { canonicalName: 'C楼地下一层咔咔摄影', aliases: ['C楼地下摄影'] },
  M25050039: { canonicalName: 'C楼地下一层格格快剪', aliases: ['C楼地下格格快剪', 'C楼格格快剪'] },
  M25050077: { canonicalName: 'C楼一层美发', aliases: ['C楼一层理发店'] },
  M25050059: { canonicalName: 'C楼邮政', aliases: ['紫荆服务楼邮局'] },
  M25050016: { canonicalName: '照澜院邮政支局', aliases: ['照澜院邮局'] },
  M25050036: { canonicalName: 'C楼移动', aliases: ['C楼一层中国移动点位'] },
  M25050148: { canonicalName: '照澜院麦咖啡', aliases: [] },
};

const merchants = await merchantsCol.find({}).toArray();
const snapshots = await merchantYearsCol.find({}).toArray();
const existingLocations = await locationsCol.find({}).toArray();
const existingOccupancies = await occupanciesCol.find({}).toArray();
const now = new Date();

const locationMap = new Map(existingLocations.map(l => [l.locationKey, l]));
let maxLocationSeq = existingLocations.reduce((max, l) => {
  const m = /^P(\d+)$/.exec(l.locationId || '');
  return m ? Math.max(max, parseInt(m[1], 10)) : max;
}, 0);
const nextLocationId = () => `P${String(++maxLocationSeq).padStart(4, '0')}`;

const merchantLocationMap = new Map();
const newLocations = [];
const merchantOps = [];
const nameChanges = [];

for (const merchant of merchants) {
  if (!merchant.location) continue;
  const norm = NAME_NORMALIZATION[merchant.merchantNumber];
  const displayName = norm?.canonicalName || merchant.name || '';
  const locationKey = buildPointKey(merchant.location, displayName, merchant.secondaryCategory);
  if (!locationKey) continue;

  let location = locationMap.get(locationKey);
  if (!location) {
    const suffix = getPointSuffix(merchant.location, displayName, merchant.secondaryCategory);
    location = {
      locationId: nextLocationId(),
      locationKey,
      name: suffix ? `${String(merchant.location).trim()}·${suffix}` : String(merchant.location).trim(),
      address: String(merchant.location).trim(),
      building: guessBuilding(merchant.location),
      area: merchant.area,
      department: merchant.department,
      pointType: suffix ? 'stall' : 'room',
      status: 'active',
      openedYear: merchant.openedYear ?? 2025,
      currentMerchantNumbers: [],
      createdAt: now,
      updatedAt: now,
    };
    locationMap.set(locationKey, location);
    newLocations.push(location);
  }
  merchantLocationMap.set(merchant.merchantNumber, location);

  const merchantUpdates = {
    locationKey,
    locationId: location.locationId,
    updatedAt: now,
  };
  if (norm) {
    if (merchant.name !== norm.canonicalName) {
      nameChanges.push(`${merchant.merchantNumber}: ${merchant.name} -> ${norm.canonicalName}`);
      merchantUpdates.name = norm.canonicalName;
      if (!merchant.shortName || merchant.shortName === merchant.name) {
        merchantUpdates.shortName = norm.canonicalName;
      }
    }
    merchantUpdates.canonicalName = norm.canonicalName;
    merchantUpdates.aliases = Array.from(
      new Set([...(merchant.aliases || []), ...norm.aliases, ...(merchant.name ? [merchant.name] : [])].filter(n => n && n !== norm.canonicalName))
    );
  }
  merchantOps.push({ updateOne: { filter: { _id: merchant._id }, update: { $set: merchantUpdates } } });
}

if (newLocations.length > 0) {
  await locationsCol.insertMany(newLocations);
}
if (merchantOps.length > 0) {
  await merchantsCol.bulkWrite(merchantOps);
}

// 更新学期快照中的点位关联
const snapshotOps = snapshots
  .map(snapshot => {
    const location = merchantLocationMap.get(snapshot.merchantNumber);
    if (!location) return null;
    return {
      updateOne: {
        filter: { _id: snapshot._id },
        update: { $set: { locationId: location.locationId, locationKey: location.locationKey } },
      },
    };
  })
  .filter(Boolean);
if (snapshotOps.length > 0) {
  await merchantYearsCol.bulkWrite(snapshotOps);
}

// 商户点位键调整后，修正存量入驻关系中的点位关联（同商户同期间跟随到新点位）
const occRelocateOps = existingOccupancies
  .map(occ => {
    const location = merchantLocationMap.get(occ.merchantNumber);
    if (!location || occ.locationId === location.locationId) return null;
    return {
      updateOne: {
        filter: { _id: occ._id },
        update: { $set: { locationId: location.locationId, locationKey: location.locationKey, updatedAt: now } },
      },
    };
  })
  .filter(Boolean);
if (occRelocateOps.length > 0) {
  await occupanciesCol.bulkWrite(occRelocateOps);
  existingOccupancies.forEach(occ => {
    const location = merchantLocationMap.get(occ.merchantNumber);
    if (location && occ.locationId !== location.locationId) {
      occ.locationId = location.locationId;
      occ.locationKey = location.locationKey;
    }
  });
}

// 建立入驻关系：优先按快照，再补当前主体
const occupancyKey = (merchantNumber, locationId, year, semester) =>
  `${merchantNumber}|${locationId}|${year}|${semester}`;
const existingOccupancyKeys = new Set(
  existingOccupancies.map(o => occupancyKey(o.merchantNumber, o.locationId, o.startYear, o.startSemester))
);
const newOccupancies = [];
const addOccupancy = (merchantNumber, location, year, semester, name, companyName, ended, source) => {
  const key = occupancyKey(merchantNumber, location.locationId, year, semester);
  if (existingOccupancyKeys.has(key)) return false;
  existingOccupancyKeys.add(key);
  newOccupancies.push({
    merchantNumber,
    locationId: location.locationId,
    locationKey: location.locationKey,
    startYear: year,
    startSemester: semester,
    ...(ended ? { endYear: year, endSemester: semester } : {}),
    status: ended ? 'ended' : 'active',
    merchantName: name || '',
    companyName: companyName || '',
    source,
    createdAt: now,
    updatedAt: now,
  });
  return true;
};

for (const snapshot of snapshots) {
  const location = merchantLocationMap.get(snapshot.merchantNumber);
  if (!location) continue;
  const semester = snapshot.semester === 'autumn' ? 'autumn' : 'spring';
  addOccupancy(
    snapshot.merchantNumber,
    location,
    snapshot.year,
    semester,
    snapshot.name,
    snapshot.companyName,
    snapshot.annualStatus === 'closed',
    'migration-snapshot'
  );
}

for (const merchant of merchants) {
  const location = merchantLocationMap.get(merchant.merchantNumber);
  if (!location) continue;
  const hasOccupancy = existingOccupancies.some(
    o => o.merchantNumber === merchant.merchantNumber && o.locationId === location.locationId
  ) || newOccupancies.some(
    o => o.merchantNumber === merchant.merchantNumber && o.locationId === location.locationId
  );
  if (hasOccupancy) continue;
  const year = merchant.openedYear ?? 2025;
  const isClosed = merchant.lifecycleStatus === 'closed' || merchant.lifecycleStatus === 'archived' || merchant.status === 'inactive';
  addOccupancy(
    merchant.merchantNumber,
    location,
    year,
    'spring',
    NAME_NORMALIZATION[merchant.merchantNumber]?.canonicalName || merchant.name,
    merchant.companyName,
    isClosed,
    'migration-master'
  );
}

if (newOccupancies.length > 0) {
  await occupanciesCol.insertMany(newOccupancies);
}

// 批量刷新点位当前在点商户与状态
const allOccupancies = await occupanciesCol.find({}).toArray();
const activeByLocation = new Map();
const maxEndYearByLocation = new Map();
for (const occ of allOccupancies) {
  if (occ.status === 'active') {
    if (!activeByLocation.has(occ.locationId)) activeByLocation.set(occ.locationId, new Set());
    activeByLocation.get(occ.locationId).add(occ.merchantNumber);
  } else {
    maxEndYearByLocation.set(
      occ.locationId,
      Math.max(maxEndYearByLocation.get(occ.locationId) || 0, Number(occ.endYear || 0))
    );
  }
}
const allLocations = await locationsCol.find({}).toArray();
const locationOps = allLocations.map(location => {
  const currentMerchantNumbers = Array.from(activeByLocation.get(location.locationId) || []);
  const maxEndYear = maxEndYearByLocation.get(location.locationId) || 0;
  return {
    updateOne: {
      filter: { _id: location._id },
      update: {
        $set: {
          currentMerchantNumbers,
          status: currentMerchantNumbers.length > 0 ? 'active' : 'inactive',
          ...(currentMerchantNumbers.length > 0 ? {} : { closedYear: maxEndYear || location.closedYear }),
          updatedAt: now,
        },
      },
    },
  };
});
if (locationOps.length > 0) {
  await locationsCol.bulkWrite(locationOps);
}

// 索引
await locationsCol.createIndex({ locationKey: 1 }, { unique: true, name: 'uniq_location_key' });
await locationsCol.createIndex({ locationId: 1 }, { unique: true, name: 'uniq_location_id' });
await locationsCol.createIndex({ status: 1, building: 1 }, { name: 'idx_location_status_building' });
await occupanciesCol.createIndex(
  { merchantNumber: 1, locationId: 1, startYear: 1, startSemester: 1 },
  { unique: true, name: 'uniq_occupancy_merchant_location_period' }
);
await occupanciesCol.createIndex({ locationId: 1, status: 1 }, { name: 'idx_occupancy_location_status' });
await occupanciesCol.createIndex({ merchantNumber: 1, status: 1 }, { name: 'idx_occupancy_merchant_status' });

console.log('迁移完成：');
console.log(`  点位库 locations：本次新增 ${newLocations.length} 个，总 ${await locationsCol.countDocuments()} 个`);
console.log(`  商户主体更新：${merchantOps.length} 家`);
console.log(`  入驻关系 merchant_occupancies：本次新增 ${newOccupancies.length} 条，总 ${await occupanciesCol.countDocuments()} 条`);
console.log(`  名称规范化：${nameChanges.length} 家`);
nameChanges.slice(0, 30).forEach(n => console.log('   -', n));

await client.close();
