import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

const SEM_ORDER: Record<string, number> = { spring: 0, autumn: 1 };
const SEM_LABEL: Record<string, string> = { spring: '春', autumn: '秋' };
const GRADES = ['A', 'B', 'C', 'D'] as const;

// 大屏数据缓存：降低数据库压力，避免短时间内重复慢查询
const CACHE_TTL_MS = 30_000;
type DashboardBase = {
  updatedAt: string;
  periods: any[];
  details: Record<string, any>;
  latestKey: string;
  overall: { periods: number; evaluated: number; avgScore: number; grades: Record<string, number> };
};
let dashboardCache: { data: DashboardBase; expiresAt: number } | null = null;
let dashboardInflight: Promise<DashboardBase> | null = null;

function periodKey(year: number, semester: string) {
  return `${year}-${semester}`;
}

function periodLabel(year: number, semester: string) {
  return `${year}年${SEM_LABEL[semester] || semester}季`;
}

function emptyGrades(): Record<string, number> {
  return { A: 0, B: 0, C: 0, D: 0 };
}

async function buildDashboardData(): Promise<DashboardBase> {
  const { db } = await connectToDatabase();

  // 统计全部在数据库端聚合完成，只回传少量汇总数据，
  // 避免把整张评分表（含 breakdown）拉到应用端造成几十秒的传输耗时
  // 测试批次不参与大屏统计：先取正式批次，再用其 batchId 限定评分范围
  const batchesRaw = await db
    .collection('evaluation_batches')
    .find({ isTest: { $ne: true } })
    .toArray();
  const officialBatchIds = new Set<string>();
  for (const b of batchesRaw as any[]) {
    if (b?._id) officialBatchIds.add(String(b._id));
    if (b?.batchId) officialBatchIds.add(String(b.batchId));
  }

  const [facetRaw, yearsRaw] = await Promise.all([
    db.collection('evaluation_scores').aggregate([
      {
        $match: {
          $or: [
            { batchId: { $in: Array.from(officialBatchIds) } },
            { batchId: { $exists: false } },
            { batchId: null },
          ],
        },
      },
      {
        $facet: {
          stats: [
            {
              $group: {
                _id: { y: '$year', s: '$semester' },
                // 历史 0 分占位（未评分）不计入评价数、均分、等级分布
                n: { $sum: { $cond: [{ $ne: ['$isZeroScore', true] }, 1, 0] } },
                sum: {
                  $sum: {
                    $cond: [{ $ne: ['$isZeroScore', true] }, { $ifNull: ['$totalScore', 0] }, 0],
                  },
                },
                zero: { $sum: { $cond: [{ $eq: ['$isZeroScore', true] }, 1, 0] } },
                A: {
                  $sum: {
                    $cond: [
                      { $and: [{ $ne: ['$isZeroScore', true] }, { $eq: ['$finalGrade', 'A'] }] },
                      1,
                      0,
                    ],
                  },
                },
                B: {
                  $sum: {
                    $cond: [
                      { $and: [{ $ne: ['$isZeroScore', true] }, { $eq: ['$finalGrade', 'B'] }] },
                      1,
                      0,
                    ],
                  },
                },
                C: {
                  $sum: {
                    $cond: [
                      { $and: [{ $ne: ['$isZeroScore', true] }, { $eq: ['$finalGrade', 'C'] }] },
                      1,
                      0,
                    ],
                  },
                },
                r90: {
                  $sum: {
                    $cond: [
                      { $and: [{ $ne: ['$isZeroScore', true] }, { $gte: ['$totalScore', 90] }] },
                      1,
                      0,
                    ],
                  },
                },
                r80: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$isZeroScore', true] },
                          { $gte: ['$totalScore', 80] },
                          { $lt: ['$totalScore', 90] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
                r70: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$isZeroScore', true] },
                          { $gte: ['$totalScore', 70] },
                          { $lt: ['$totalScore', 80] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
                r60: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$isZeroScore', true] },
                          { $gte: ['$totalScore', 60] },
                          { $lt: ['$totalScore', 70] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
                r0: {
                  $sum: {
                    $cond: [
                      { $and: [{ $ne: ['$isZeroScore', true] }, { $lt: ['$totalScore', 60] }] },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
          merchants: [
            { $sort: { totalScore: -1 } },
            {
              $group: {
                _id: { y: '$year', s: '$semester' },
                list: {
                  $push: {
                    mn: '$merchantNumber',
                    name: '$merchantName',
                    score: '$totalScore',
                    grade: '$finalGrade',
                    zero: '$isZeroScore',
                  },
                },
              },
            },
          ],
        },
      },
    ]).toArray(),
    db.collection('merchant_years').find({}, {
      projection: {
        merchantNumber: 1, year: 1, semester: 1, name: 1, shortName: 1,
        primaryCategory: 1, secondaryCategory: 1, location: 1, department: 1,
      },
    }).toArray(),
  ]);

  const batches = batchesRaw
    .filter((b: any) => b && b.year)
    .sort((a: any, b: any) => a.year - b.year || (SEM_ORDER[a.semester] ?? 0) - (SEM_ORDER[b.semester] ?? 0));

  const yearMap = new Map<string, any>();
  for (const y of yearsRaw as any[]) {
    yearMap.set(`${periodKey(y.year, y.semester)}:${y.merchantNumber}`, y);
  }

  const facet = (facetRaw[0] as any) || { stats: [], merchants: [] };
  const statsByPeriod = new Map<string, any>();
  for (const s of facet.stats as any[]) {
    statsByPeriod.set(periodKey(s._id.y, s._id.s), s);
  }
  const merchantsByPeriod = new Map<string, any[]>();
  for (const m of facet.merchants as any[]) {
    merchantsByPeriod.set(periodKey(m._id.y, m._id.s), m.list || []);
  }

  const buildPeriodStats = (year: number, semester: string, batch?: any) => {
    const key = periodKey(year, semester);
    const stats = statsByPeriod.get(key) || { n: 0, sum: 0, zero: 0, A: 0, B: 0, C: 0, r90: 0, r80: 0, r70: 0, r60: 0, r0: 0 };
    const list = merchantsByPeriod.get(key) || [];
    const evaluated = Number(stats.n) || 0;
    const sum = Number(stats.sum) || 0;
    const grades = {
      A: Number(stats.A) || 0,
      B: Number(stats.B) || 0,
      C: Number(stats.C) || 0,
      D: Math.max(0, evaluated - (Number(stats.A) || 0) - (Number(stats.B) || 0) - (Number(stats.C) || 0)),
    };
    const ranges = [
      { range: '90-100', count: Number(stats.r90) || 0 },
      { range: '80-89', count: Number(stats.r80) || 0 },
      { range: '70-79', count: Number(stats.r70) || 0 },
      { range: '60-69', count: Number(stats.r60) || 0 },
      { range: '0-59', count: Number(stats.r0) || 0 },
    ];

    const catMap = new Map<string, { name: string; count: number; sum: number; grades: Record<string, number> }>();
    const merchantRows: any[] = [];

    for (const s of list as any[]) {
      // 历史 0 分占位（未评分）不进榜单与分类统计
      if (s.zero === true) continue;
      const score = Number(s.score) || 0;
      const grade = (GRADES as readonly string[]).includes(s.grade) ? s.grade : 'D';
      const snap: any = yearMap.get(`${key}:${s.mn}`) || {};
      const category = snap.secondaryCategory || snap.primaryCategory || '其他';
      if (!catMap.has(category)) {
        catMap.set(category, { name: category, count: 0, sum: 0, grades: emptyGrades() });
      }
      const cat = catMap.get(category)!;
      cat.count += 1;
      cat.sum += score;
      cat.grades[grade] += 1;

      merchantRows.push({
        merchantNumber: s.mn,
        name: s.name || snap.name || snap.shortName || s.mn,
        score: Number(score.toFixed(2)),
        grade,
        category,
        location: snap.location || '',
        department: snap.department || '',
      });
    }

    const avgScore = evaluated ? sum / evaluated : 0;
    const categories = Array.from(catMap.values())
      .map(c => ({
        name: c.name,
        count: c.count,
        avgScore: Number((c.sum / Math.max(1, c.count)).toFixed(2)),
        grades: c.grades,
      }))
      .sort((a, b) => b.avgScore - a.avgScore);

    const sortedMerchants = [...merchantRows].sort((a, b) => b.score - a.score);
    return {
      key,
      name: batch?.name || periodLabel(year, semester),
      shortName: periodLabel(year, semester),
      year,
      semester,
      status: batch?.status || 'active',
      batchId: batch?.batchId || '',
      totalMerchants: batch?.targetMerchants?.length || evaluated,
      evaluated,
      avgScore: Number(avgScore.toFixed(2)),
      excellentRate: evaluated ? Number((((grades.A + grades.B) / evaluated) * 100).toFixed(1)) : 0,
      zeroCount: Number(stats.zero) || 0,
      grades,
      ranges,
      categories,
      topMerchants: sortedMerchants.slice(0, 12),
      bottomMerchants: sortedMerchants.slice(-12).reverse(),
    };
  };

  const periodStats = batches.map((b: any) => buildPeriodStats(b.year, b.semester, b));
  // 默认定位到最后有评价数据的批次；若都为空则回退最后一个批次
  const latestPeriod = [...periodStats].reverse().find(p => p.evaluated > 0) || periodStats[periodStats.length - 1] || null;
  const latestKey = latestPeriod?.key || '';
  const details = Object.fromEntries(periodStats.map(p => [p.key, p]));

  const totals = periodStats.reduce(
    (acc, p) => {
      acc.evaluated += p.evaluated;
      acc.sum += p.avgScore * p.evaluated;
      acc.grades.A += p.grades.A;
      acc.grades.B += p.grades.B;
      acc.grades.C += p.grades.C;
      acc.grades.D += p.grades.D;
      return acc;
    },
    { evaluated: 0, sum: 0, grades: emptyGrades() }
  );

  return {
    updatedAt: new Date().toISOString(),
    periods: periodStats.map(p => ({
      key: p.key,
      name: p.name,
      shortName: p.shortName,
      year: p.year,
      semester: p.semester,
      evaluated: p.evaluated,
      totalMerchants: p.totalMerchants,
      avgScore: p.avgScore,
      excellentRate: p.excellentRate,
      grades: p.grades,
    })),
    details,
    latestKey,
    overall: {
      periods: periodStats.length,
      evaluated: totals.evaluated,
      avgScore: Number((totals.sum / Math.max(1, totals.evaluated)).toFixed(2)),
      grades: totals.grades,
    },
  };
}

async function getDashboardData(forceRefresh = false): Promise<{ data: DashboardBase; stale: boolean }> {
  const now = Date.now();
  if (!forceRefresh && dashboardCache && dashboardCache.expiresAt > now) {
    return { data: dashboardCache.data, stale: false };
  }

  try {
    if (!dashboardInflight) {
      dashboardInflight = buildDashboardData()
        .then(data => {
          dashboardCache = { data, expiresAt: Date.now() + CACHE_TTL_MS };
          return data;
        })
        .finally(() => {
          dashboardInflight = null;
        });
    }
    const data = await dashboardInflight;
    return { data, stale: false };
  } catch (error) {
    // 数据库暂时不可用时，若存在旧缓存则先返回旧数据，避免大屏完全不可用
    if (dashboardCache) {
      console.error('获取数据大屏失败，返回缓存数据:', error);
      return { data: dashboardCache.data, stale: true };
    }
    throw error;
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = new URL(request.url).searchParams;
    const yearParam = searchParams.get('year');
    const semesterParam = searchParams.get('semester');

    const forceRefresh = searchParams.get('refresh') === '1';
    const { data: base, stale } = await getDashboardData(forceRefresh);
    const periodStats = Object.values(base.details);
    const requestedKey = yearParam && semesterParam ? periodKey(Number(yearParam), semesterParam) : '';
    const selectedKey = requestedKey && base.details[requestedKey] ? requestedKey : base.latestKey;
    const selected = base.details[selectedKey] || periodStats[periodStats.length - 1] || null;
    const selectedIndex = periodStats.findIndex((p: any) => p.key === selected?.key);
    const previous = selectedIndex > 0 ? periodStats[selectedIndex - 1] : null;

    return NextResponse.json({
      success: true,
      data: {
        updatedAt: base.updatedAt,
        periods: base.periods,
        details: base.details,
        latestKey: base.latestKey,
        selected,
        previous: previous ? { key: previous.key, name: previous.name, avgScore: previous.avgScore, evaluated: previous.evaluated } : null,
        overall: base.overall,
        stale,
      },
    });
  } catch (error) {
    console.error('获取数据大屏失败:', error);
    return NextResponse.json(
      { success: false, error: '数据服务暂时不可用，请稍后重试' },
      { status: 503 }
    );
  }
}
