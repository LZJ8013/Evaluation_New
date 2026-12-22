'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Menu, MenuButton, MenuItems, MenuItem } from '@headlessui/react';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler,
} from 'chart.js';
import {
  ArrowUpRight,
  ArrowDownRight,
  Award,
  Building2,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  History,
  LayoutGrid,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

type PeriodSummary = {
  key: string;
  name: string;
  shortName: string;
  year: number;
  semester: string;
  evaluated: number;
  totalMerchants: number;
  avgScore: number;
  excellentRate: number;
  grades: Record<string, number>;
};

type CategoryStat = {
  name: string;
  count: number;
  avgScore: number;
  grades: Record<string, number>;
};

type MerchantRow = {
  merchantNumber: string;
  name: string;
  score: number;
  grade: string;
  category: string;
  location: string;
  department: string;
};

type PeriodDetail = PeriodSummary & {
  zeroCount: number;
  ranges: { range: string; count: number }[];
  categories: CategoryStat[];
  topMerchants: MerchantRow[];
  bottomMerchants: MerchantRow[];
};

type DashboardData = {
  updatedAt: string;
  periods: PeriodSummary[];
  details: Record<string, PeriodDetail>;
  latestKey: string;
  selected: PeriodDetail;
  previous: { key: string; name: string; avgScore: number; evaluated: number } | null;
  overall: { periods: number; evaluated: number; avgScore: number; grades: Record<string, number> };
};

const GRADE_COLORS: Record<string, { color: string; glow: string; label: string }> = {
  A: { color: '#22d3ee', glow: 'rgba(34,211,238,0.45)', label: 'A 优秀' },
  B: { color: '#60a5fa', glow: 'rgba(96,165,250,0.45)', label: 'B 良好' },
  C: { color: '#c084fc', glow: 'rgba(192,132,252,0.45)', label: 'C 合格' },
  D: { color: '#fb7185', glow: 'rgba(251,113,133,0.45)', label: 'D 待提升' },
};

function scoreColor(score: number) {
  if (score >= 90) return '#22d3ee';
  if (score >= 75) return '#60a5fa';
  if (score >= 60) return '#c084fc';
  return '#fb7185';
}

function GradePill({ grade }: { grade: string }) {
  const meta = GRADE_COLORS[grade] || GRADE_COLORS.D;
  return (
    <span
      className="inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide"
      style={{ color: meta.color, backgroundColor: `${meta.color}1a`, border: `1px solid ${meta.color}55` }}
    >
      {grade}级
    </span>
  );
}

function GlassCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <section
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.045] backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.28)] ${className}`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent" />
      {children}
    </section>
  );
}

function SectionHeader({
  icon,
  title,
  subtitle,
  right,
}: {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
      <div className="flex items-center gap-2.5">
        {icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-300/20">
            {icon}
          </span>
        )}
        <div>
          <h2 className="text-[15px] font-semibold tracking-wide text-slate-100">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

export default function Home() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [selectedKey, setSelectedKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setCurrentDate(now.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }));
      setCurrentTime(now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  const loadDashboard = useCallback(async (preferredKey?: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/dashboard', { cache: 'no-store' });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || '加载失败');
      setData(json.data);
      setSelectedKey(prev => preferredKey || prev || json.data.selected?.key || '');
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载数据大屏失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const selected = (data?.details?.[selectedKey] || data?.selected) as PeriodDetail | undefined;
  const previous = useMemo(() => {
    const periods = data?.periods || [];
    const idx = periods.findIndex(p => p.key === selectedKey);
    if (idx <= 0) return null;
    const prev = periods[idx - 1];
    return { key: prev.key, name: prev.name, avgScore: prev.avgScore, evaluated: prev.evaluated };
  }, [data, selectedKey]);

  const trendChartData = useMemo(() => {
    const periods = data?.periods || [];
    return {
      labels: periods.map(p => p.shortName.replace('年', ' ').replace('季', '')),
      datasets: [
        {
          label: '平均得分',
          data: periods.map(p => p.avgScore),
          borderColor: '#22d3ee',
          backgroundColor: (ctx: any) => {
            const chart = ctx.chart;
            const { ctx: c, chartArea } = chart;
            if (!chartArea) return 'rgba(34,211,238,0.12)';
            const gradient = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            gradient.addColorStop(0, 'rgba(34,211,238,0.35)');
            gradient.addColorStop(1, 'rgba(34,211,238,0.01)');
            return gradient;
          },
          fill: true,
          tension: 0.42,
          borderWidth: 3,
          pointRadius: 5,
          pointHoverRadius: 8,
          pointBackgroundColor: '#0b1220',
          pointBorderColor: '#22d3ee',
          pointBorderWidth: 3,
        },
      ],
    };
  }, [data]);

  const trendOptions: any = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(8,15,30,0.94)',
          borderColor: 'rgba(34,211,238,0.35)',
          borderWidth: 1,
          titleColor: '#e2e8f0',
          bodyColor: '#67e8f9',
          padding: 12,
          displayColors: false,
          callbacks: {
            label: (ctx: any) => ` 平均分 ${Number(ctx.raw).toFixed(2)}`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: '#94a3b8', font: { size: 11 } },
          grid: { display: false },
          border: { display: false },
        },
        y: {
          suggestedMin: 50,
          suggestedMax: 100,
          ticks: { color: '#64748b', font: { size: 10 }, stepSize: 10 },
          grid: { color: 'rgba(148,163,184,0.10)' },
          border: { display: false },
        },
      },
    }),
    []
  );

  const doughnutData = useMemo(() => {
    const grades = selected?.grades || { A: 0, B: 0, C: 0, D: 0 };
    return {
      labels: ['A级 优秀', 'B级 良好', 'C级 合格', 'D级 待提升'],
      datasets: [
        {
          data: [grades.A || 0, grades.B || 0, grades.C || 0, grades.D || 0],
          backgroundColor: ['#22d3ee', '#60a5fa', '#c084fc', '#fb7185'],
          borderColor: 'rgba(6,11,26,0.9)',
          borderWidth: 4,
          hoverOffset: 6,
        },
      ],
    };
  }, [selected]);

  const doughnutOptions: any = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: '74%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(8,15,30,0.94)',
          borderColor: 'rgba(96,165,250,0.35)',
          borderWidth: 1,
          titleColor: '#e2e8f0',
          bodyColor: '#e2e8f0',
          padding: 10,
          callbacks: {
            label: (ctx: any) => ` ${ctx.label}：${ctx.raw} 家`,
          },
        },
      },
    }),
    []
  );

  const maxRangeCount = Math.max(1, ...(selected?.ranges || []).map(r => r.count));
  const avgDelta = selected && previous ? Number((selected.avgScore - previous.avgScore).toFixed(2)) : 0;
  const gradeTotal = selected ? Object.values(selected.grades || {}).reduce((a, b) => a + b, 0) : 0;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050914] text-slate-100">
      {/* 背景光效与网格 */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-cyan-500/15 blur-[120px]" />
        <div className="absolute -right-40 top-1/3 h-[520px] w-[520px] rounded-full bg-violet-600/15 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 h-[420px] w-[420px] rounded-full bg-blue-600/10 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 85%)',
          }}
        />
      </div>

      {/* 顶部导航 */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050914]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-5 py-3.5 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-500 shadow-[0_0_28px_rgba(34,211,238,0.35)]">
              <Sparkles className="h-5 w-5 text-white" />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#050914]" />
            </div>
            <div>
              <h1 className="bg-gradient-to-r from-white via-cyan-100 to-blue-200 bg-clip-text text-lg font-bold tracking-wide text-transparent sm:text-xl">
                校园商贸评价数据大屏
              </h1>
              <p className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  </span>
                  实时数据
                </span>
                <span className="text-slate-600">·</span>
                默认展示最新评价批次 · 按各业态评分表口径统计
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300 md:flex">
              <CalendarClock className="h-3.5 w-3.5 text-cyan-300" />
              <span>{currentDate}</span>
              <span className="font-mono text-cyan-300">{currentTime}</span>
            </div>
            <Link
              href="/merchants-list"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-300/40 hover:bg-cyan-400/10 hover:text-cyan-200"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              商户列表
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.28)] transition hover:brightness-110"
            >
              管理后台
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-[1600px] px-5 pb-10 pt-5 lg:px-8">
        {/* 批次菜单：默认最新批次，可切换历史批次 */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.035] px-4 py-3 backdrop-blur-xl">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <History className="h-3.5 w-3.5 text-cyan-300" />
              评价批次
            </span>
            <Menu as="div" className="relative">
              <MenuButton className="inline-flex min-w-[220px] items-center justify-between gap-2 rounded-xl border border-cyan-300/35 bg-cyan-400/10 px-3.5 py-2 text-xs font-medium text-cyan-50 shadow-[0_0_22px_rgba(34,211,238,0.12)] outline-none transition hover:border-cyan-300/60 hover:bg-cyan-400/15 data-[open]:border-cyan-300/70">
                <span className="flex items-center gap-2">
                  <span className="font-semibold">{selected?.shortName || '选择批次'}</span>
                  {selectedKey && selectedKey === data?.latestKey && (
                    <span className="rounded-md bg-cyan-300/20 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-200">最新</span>
                  )}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="font-mono text-[11px] text-cyan-200/90">
                    {selected ? `${selected.avgScore.toFixed(1)} 分` : ''}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-cyan-200" />
                </span>
              </MenuButton>
              <MenuItems className="absolute left-0 z-50 mt-2 w-[320px] origin-top-left rounded-2xl border border-white/10 bg-[#0a1326]/95 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl focus:outline-none">
                <div className="px-3 pb-1.5 pt-1 text-[10px] text-slate-500">选择要查看的评价批次</div>
                {[...(data?.periods || [])].reverse().map(p => {
                  const active = p.key === selectedKey;
                  return (
                    <MenuItem key={p.key}>
                      {({ focus }) => (
                        <button
                          type="button"
                          onClick={() => setSelectedKey(p.key)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-xs transition ${
                            active
                              ? 'bg-cyan-400/15 text-cyan-100'
                              : focus
                                ? 'bg-white/[0.07] text-slate-100'
                                : 'text-slate-300'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                              active ? 'border-cyan-300 bg-cyan-300 text-slate-950' : 'border-white/20'
                            }`}>
                              {active && <Check className="h-3 w-3" />}
                            </span>
                            <span className="font-medium">{p.shortName}</span>
                            {p.key === data?.latestKey && (
                              <span className="rounded-md bg-cyan-300/15 px-1.5 py-0.5 text-[10px] text-cyan-200">最新</span>
                            )}
                          </span>
                          <span className="flex items-center gap-2 font-mono text-[11px]">
                            <span className="text-slate-500">{p.evaluated}/{p.totalMerchants}家</span>
                            <span className={active ? 'text-cyan-200' : 'text-slate-300'}>{p.avgScore.toFixed(1)}分</span>
                          </span>
                        </button>
                      )}
                    </MenuItem>
                  );
                })}
              </MenuItems>
            </Menu>
            <span className="text-[11px] text-slate-500">默认显示最后一次评价数据，可通过菜单切换历史批次</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-[11px] text-slate-500 sm:inline">
              当前：{selected?.evaluated || 0}/{selected?.totalMerchants || 0} 家已评价
            </span>
            <button
              type="button"
              onClick={() => loadDashboard(selectedKey)}
              disabled={loading}
              aria-label="刷新数据"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300 transition hover:border-cyan-300/30 hover:text-cyan-200 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              刷新数据
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            <CircleAlert className="h-4 w-4" />
            {error}
            <button type="button" onClick={() => loadDashboard(selectedKey)} className="ml-auto underline underline-offset-4">
              重试
            </button>
          </div>
        )}

        {!data || !selected ? (
          <div>
            <div className="mb-4 flex items-center gap-2 text-xs text-slate-400">
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-cyan-300" />
              正在加载各学期评价数据...
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-32 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04] lg:col-span-1" />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* KPI 卡片 */}
            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
              <GlassCard className="p-4">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>批次平均得分</span>
                  <TrendingUp className="h-4 w-4 text-cyan-300" />
                </div>
                <div className="mt-3 flex items-end gap-2">
                  <span className="font-mono text-4xl font-bold tracking-tight text-white">{selected.avgScore.toFixed(2)}</span>
                  <span className="mb-1 text-xs text-slate-500">分</span>
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-[11px]">
                  {previous ? (
                    <>
                      {avgDelta >= 0 ? (
                        <span className="inline-flex items-center text-emerald-300">
                          <ArrowUpRight className="h-3.5 w-3.5" /> {Math.abs(avgDelta).toFixed(2)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-rose-300">
                          <ArrowDownRight className="h-3.5 w-3.5" /> {Math.abs(avgDelta).toFixed(2)}
                        </span>
                      )}
                      <span className="text-slate-500">较{previous.name}</span>
                    </>
                  ) : (
                    <span className="text-slate-500">当前批次</span>
                  )}
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>已评价商户</span>
                  <Users className="h-4 w-4 text-blue-300" />
                </div>
                <div className="mt-3 flex items-end gap-2">
                  <span className="font-mono text-4xl font-bold tracking-tight text-white">{selected.evaluated}</span>
                  <span className="mb-1 text-xs text-slate-500">/ {selected.totalMerchants} 家</span>
                </div>
                <div className="mt-2 text-[11px] text-slate-500">
                  覆盖 {selected.categories.length} 个业态 · 0分 {selected.zeroCount} 家
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>优良率（A+B）</span>
                  <Award className="h-4 w-4 text-emerald-300" />
                </div>
                <div className="mt-3 flex items-end gap-2">
                  <span className="font-mono text-4xl font-bold tracking-tight text-emerald-300">{selected.excellentRate.toFixed(1)}</span>
                  <span className="mb-1 text-xs text-slate-500">%</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300"
                    style={{ width: `${Math.min(100, selected.excellentRate)}%` }}
                  />
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>A级优秀商户</span>
                  <Sparkles className="h-4 w-4 text-cyan-300" />
                </div>
                <div className="mt-3 flex items-end gap-2">
                  <span className="font-mono text-4xl font-bold tracking-tight text-cyan-300">{selected.grades.A || 0}</span>
                  <span className="mb-1 text-xs text-slate-500">家</span>
                </div>
                <div className="mt-2 text-[11px] text-slate-500">
                  占已评价 {gradeTotal ? (((selected.grades.A || 0) / gradeTotal) * 100).toFixed(1) : '0.0'}%
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>四学期累计评价</span>
                  <Building2 className="h-4 w-4 text-violet-300" />
                </div>
                <div className="mt-3 flex items-end gap-2">
                  <span className="font-mono text-4xl font-bold tracking-tight text-violet-300">{data.overall.evaluated}</span>
                  <span className="mb-1 text-xs text-slate-500">条记录</span>
                </div>
                <div className="mt-2 text-[11px] text-slate-500">
                  累计平均 {data.overall.avgScore.toFixed(2)} 分 · {data.overall.periods} 个批次
                </div>
              </GlassCard>
            </div>

            {/* 趋势图 + 等级分布 */}
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <GlassCard className="lg:col-span-8">
                <SectionHeader
                  icon={<TrendingUp className="h-4 w-4" />}
                  title="学期平均得分趋势"
                  subtitle="2025春—2026秋四个批次平均得分变化"
                  right={
                    <span className="rounded-full border border-cyan-300/25 bg-cyan-400/10 px-2.5 py-1 text-[10px] text-cyan-200">
                      当前：{selected.shortName}
                    </span>
                  }
                />
                <div className="h-[260px] px-3 pb-3">
                  <Line data={trendChartData} options={trendOptions} />
                </div>
              </GlassCard>

              <GlassCard className="lg:col-span-4">
                <SectionHeader
                  icon={<Award className="h-4 w-4" />}
                  title="评价等级分布"
                  subtitle={`${selected.shortName} · 共 ${gradeTotal} 家`}
                />
                <div className="flex items-center gap-4 px-5 pb-5">
                  <div className="relative h-[170px] w-[170px] shrink-0">
                    <Doughnut data={doughnutData} options={doughnutOptions} />
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-mono text-2xl font-bold text-white">{selected.evaluated}</span>
                      <span className="text-[10px] text-slate-400">已评价</span>
                    </div>
                  </div>
                  <div className="flex-1 space-y-2.5">
                    {(['A', 'B', 'C', 'D'] as const).map(g => {
                      const count = selected.grades[g] || 0;
                      const pct = gradeTotal ? (count / gradeTotal) * 100 : 0;
                      const meta = GRADE_COLORS[g];
                      return (
                        <div key={g} className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.color, boxShadow: `0 0 8px ${meta.glow}` }} />
                          <span className="w-12 text-[11px] text-slate-300">{meta.label}</span>
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                            <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: meta.color }} />
                          </div>
                          <span className="w-10 text-right font-mono text-[11px] text-slate-200">{count}家</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </GlassCard>
            </div>

            {/* 业态排行 + 分数段 */}
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <GlassCard className="lg:col-span-7">
                <SectionHeader
                  icon={<LayoutGrid className="h-4 w-4" />}
                  title="业态平均得分排行"
                  subtitle="按二级业态统计平均得分（取前 8 个）"
                />
                <div className="space-y-3 px-5 pb-5">
                  {selected.categories.slice(0, 8).map((cat, index) => {
                    const color = scoreColor(cat.avgScore);
                    const width = Math.max(8, Math.min(100, cat.avgScore));
                    return (
                      <div key={cat.name} className="group">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${
                              index < 3 ? 'bg-cyan-400/20 text-cyan-200' : 'bg-white/5 text-slate-400'
                            }`}>
                              {index + 1}
                            </span>
                            <span className="truncate text-slate-200">{cat.name}</span>
                            <span className="shrink-0 rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-400">{cat.count}家</span>
                          </div>
                          <span className="font-mono text-sm font-semibold" style={{ color }}>{cat.avgScore.toFixed(1)}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full transition-all duration-700 ease-out"
                            style={{
                              width: `${width}%`,
                              background: `linear-gradient(90deg, ${color}55, ${color})`,
                              boxShadow: `0 0 14px ${color}55`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {selected.categories.length === 0 && (
                    <div className="py-10 text-center text-sm text-slate-500">暂无业态数据</div>
                  )}
                </div>
              </GlassCard>

              <GlassCard className="lg:col-span-5">
                <SectionHeader
                  icon={<Sparkles className="h-4 w-4" />}
                  title="评分区间分布"
                  subtitle={`${selected.shortName} · 各分数段商户数量`}
                />
                <div className="flex h-[240px] items-end gap-4 px-5 pb-5">
                  {selected.ranges.map((r, i) => {
                    const height = Math.max(6, (r.count / maxRangeCount) * 100);
                    const colors = ['#22d3ee', '#60a5fa', '#c084fc', '#fb7185', '#f43f5e'];
                    const color = colors[i] || '#60a5fa';
                    return (
                      <div key={r.range} className="flex flex-1 flex-col items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-slate-100">{r.count}</span>
                        <div className="flex h-[150px] w-full items-end justify-center">
                          <div
                            className="w-full max-w-[42px] rounded-t-xl transition-all duration-700 ease-out"
                            style={{
                              height: `${height}%`,
                              background: `linear-gradient(180deg, ${color}, ${color}33)`,
                              boxShadow: `0 0 18px ${color}33`,
                            }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-400">{r.range}</span>
                      </div>
                    );
                  })}
                </div>
              </GlassCard>
            </div>

            {/* 红黑榜 */}
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <GlassCard>
                <SectionHeader
                  icon={<Award className="h-4 w-4" />}
                  title="优秀商户榜"
                  subtitle={`${selected.shortName} 平均得分前 6 名`}
                  right={<span className="text-[10px] text-cyan-300">TOP 6</span>}
                />
                <div className="space-y-1.5 px-4 pb-5">
                  {selected.topMerchants.map((m, i) => (
                    <div
                      key={m.merchantNumber}
                      className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.025] px-3 py-2.5 transition hover:border-cyan-300/25 hover:bg-cyan-400/[0.06]"
                    >
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                        i === 0
                          ? 'bg-gradient-to-br from-cyan-300 to-blue-500 text-slate-950'
                          : i === 1
                            ? 'bg-cyan-400/20 text-cyan-200'
                            : i === 2
                              ? 'bg-blue-400/20 text-blue-200'
                              : 'bg-white/5 text-slate-400'
                      }`}>
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-100">{m.name}</p>
                        <p className="mt-0.5 truncate text-[10px] text-slate-500">
                          {m.category}{m.location ? ` · ${m.location}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold" style={{ color: scoreColor(m.score) }}>
                          {m.score.toFixed(1)}
                        </span>
                        <GradePill grade={m.grade} />
                      </div>
                    </div>
                  ))}
                  {selected.topMerchants.length === 0 && (
                    <div className="py-8 text-center text-sm text-slate-500">暂无数据</div>
                  )}
                </div>
              </GlassCard>

              <GlassCard>
                <SectionHeader
                  icon={<CircleAlert className="h-4 w-4" />}
                  title="待提升商户榜"
                  subtitle={`${selected.shortName} 平均得分后 6 名`}
                  right={<span className="text-[10px] text-rose-300">重点关注</span>}
                />
                <div className="space-y-1.5 px-4 pb-5">
                  {selected.bottomMerchants.map((m, i) => (
                    <div
                      key={m.merchantNumber}
                      className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.025] px-3 py-2.5 transition hover:border-rose-300/25 hover:bg-rose-400/[0.05]"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-400/10 font-mono text-xs font-bold text-rose-300">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-100">{m.name}</p>
                        <p className="mt-0.5 truncate text-[10px] text-slate-500">
                          {m.category}{m.location ? ` · ${m.location}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold" style={{ color: scoreColor(m.score) }}>
                          {m.score.toFixed(1)}
                        </span>
                        <GradePill grade={m.grade} />
                      </div>
                    </div>
                  ))}
                  {selected.bottomMerchants.length === 0 && (
                    <div className="py-8 text-center text-sm text-slate-500">暂无数据</div>
                  )}
                </div>
              </GlassCard>
            </div>

            {/* 底部说明 */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
              <span>数据口径：各业态评分表评分结果（含 0 分商户）· 最近更新 {new Date(data.updatedAt).toLocaleString('zh-CN')}</span>
              <span>© 2026 清华大学校园商贸评价系统</span>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
