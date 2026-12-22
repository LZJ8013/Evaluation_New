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

  const [batchesRaw, scoresRaw, yearsRaw] = await Promise.all([
    db.collection('evaluation_batches').find({}).toArray(),
    db.collection('evaluation_scores').find({}, { projection: { breakdown: 0 } }).toArray(),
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

  const scoresByPeriod = new Map<string, any[]>();
  for (const s of scoresRaw as any[]) {
    const key = periodKey(s.year, s.semester);
    if (!scoresByPeriod.has(key)) scoresByPeriod.set(key, []);
    scoresByPeriod.get(key)!.push(s);
  }

  const buildPeriodStats = (year: number, semester: string, batch?: any) => {
    const key = periodKey(year, semester);
    const scores = scoresByPeriod.get(key) || [];
    const grades = emptyGrades();
    let sum = 0;
    const ranges = [
      { range: '90-100', count: 0 },
      { range: '80-89', count: 0 },
      { range: '70-79', count: 0 },
      { range: '60-69', count: 0 },
      { range: '0-59', count: 0 },
    ];
    const catMap = new Map<string, { name: string; count: number; sum: number; grades: Record<string, number> }>();
    const merchantRows: any[] = [];

    for (const s of scores) {
      const score = Number(s.totalScore) || 0;
      sum += score;
      const grade = (GRADES as readonly string[]).includes(s.finalGrade) ? s.finalGrade : 'D';
      grades[grade] += 1;
      if (score >= 90) ranges[0].count++;
      else if (score >= 80) ranges[1].count++;
      else if (score >= 70) ranges[2].count++;
      else if (score >= 60) ranges[3].count++;
      else ranges[4].count++;

      const snap: any = yearMap.get(`${key}:${s.merchantNumber}`) || {};
      const category = snap.secondaryCategory || snap.primaryCategory || '其他';
      if (!catMap.has(category)) {
        catMap.set(category, { name: category, count: 0, sum: 0, grades: emptyGrades() });
      }
      const cat = catMap.get(category)!;
      cat.count += 1;
      cat.sum += score;
      cat.grades[grade] += 1;

      merchantRows.push({
        merchantNumber: s.merchantNumber,
        name: s.merchantName || snap.name || snap.shortName || s.merchantNumber,
        score: Number(score.toFixed(2)),
        grade,
        category,
        location: snap.location || '',
        department: snap.department || '',
      });
    }

    const evaluated = scores.length;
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
      zeroCount: scores.filter((s: any) => Number(s.totalScore) === 0).length,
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
