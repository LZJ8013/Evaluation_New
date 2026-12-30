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
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Building2,
  CalendarClock,
  Check,
  ChevronDown,
  CircleAlert,
  History,
  LayoutDashboard,
  LayoutGrid,
  RefreshCw,
  Sparkles,
  Store,
  Target,
  TrendingUp,
  Trophy,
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

// 固定大屏设计稿尺寸：1920 × 1080，按视口等比缩放，保证单屏显示且不出现页面滚动
const DESIGN_WIDTH = 1920;
const DESIGN_HEIGHT = 1080;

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
  overall: { periods: number; evaluated: number; avgScore: number; grades: Record<string, number> };
  stale?: boolean;
};

// 本地缓存：首次加载后即使接口暂时超时，也能先展示上次数据而不是一直转圈
const DASHBOARD_CACHE_KEY = 'campus_dashboard_cache_v2';

type TabKey = 'overview' | 'category' | 'rank' | 'compare';

const GRADE_KEYS = ['A', 'B', 'C', 'D'] as const;
// 等级色阶按“优秀→待提升”递进：亮金 → 翠绿 → 深蓝 → 警示红，
// 相邻等级色相、明度都拉开，保证在深色大屏上能一眼看出高低次序
const GRADE_COLORS: Record<string, { color: string; glow: string; label: string }> = {
  A: { color: '#fbbf24', glow: 'rgba(251,191,36,0.55)', label: 'A 优秀' },
  B: { color: '#10b981', glow: 'rgba(16,185,129,0.45)', label: 'B 良好' },
  C: { color: '#3b82f6', glow: 'rgba(59,130,246,0.45)', label: 'C 合格' },
  D: { color: '#f43f5e', glow: 'rgba(244,63,94,0.5)', label: 'D 待提升' },
};

function scoreColor(score: number) {
  if (score >= 90) return '#fbbf24';
  if (score >= 75) return '#10b981';
  if (score >= 60) return '#3b82f6';
  return '#f43f5e';
}

function GradePill({ grade }: { grade: string }) {
  const meta = GRADE_COLORS[grade] || GRADE_COLORS.D;
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-sm px-2 py-0.5 text-[12px] font-semibold leading-none"
      style={{ color: meta.color, backgroundColor: `${meta.color}18`, border: `1px solid ${meta.color}45` }}
    >
      {grade}
    </span>
  );
}

function Panel({
  title,
  subtitle,
  icon,
  right,
  children,
  className = '',
  contentClassName = '',
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <section
      className={`relative flex min-h-0 flex-col overflow-hidden rounded-md border border-cyan-400/20 bg-[linear-gradient(180deg,rgba(10,35,66,0.88),rgba(5,20,40,0.94))] shadow-[inset_0_0_30px_rgba(34,211,238,0.04),0_8px_24px_rgba(0,0,0,0.25)] ${className}`}
    >
      <span className="pointer-events-none absolute left-0 top-0 h-3 w-3 border-l-2 border-t-2 border-cyan-300/80" />
      <span className="pointer-events-none absolute right-0 top-0 h-3 w-3 border-r-2 border-t-2 border-cyan-300/80" />
      <span className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-cyan-300/50" />
      <span className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-cyan-300/50" />
      <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-cyan-400/10 bg-gradient-to-r from-cyan-400/10 via-transparent to-transparent px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-3.5 w-1 shrink-0 rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee]" />
          {icon && <span className="shrink-0 text-cyan-300">{icon}</span>}
          <h2 className="truncate text-[17px] font-semibold tracking-wide text-cyan-50">{title}</h2>
          {subtitle && <span className="truncate text-[12px] text-slate-400">{subtitle}</span>}
        </div>
        {right}
      </div>
      <div className={`relative min-h-0 flex-1 overflow-hidden p-3.5 ${contentClassName}`}>{children}</div>
    </section>
  );
}

function KpiCard({
  label,
  value,
  unit,
  icon,
  accent,
  sub,
}: {
  label: string;
  value: string | number;
  unit?: string;
  icon: React.ReactNode;
  accent: string;
  sub: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-0 items-center justify-between gap-3 overflow-hidden rounded-md border border-cyan-400/20 bg-[linear-gradient(135deg,rgba(12,42,78,0.92),rgba(5,20,40,0.94))] px-4 py-3 shadow-[inset_0_0_22px_rgba(34,211,238,0.04)]">
      <span className="absolute left-0 top-0 h-full w-[2px]" style={{ backgroundColor: accent, boxShadow: `0 0 10px ${accent}` }} />
      <div className="min-w-0">
        <div className="truncate text-[14px] text-slate-300">{label}</div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span
            className="font-mono text-[44px] font-bold leading-none"
            style={{ color: accent, textShadow: `0 0 18px ${accent}55` }}
          >
            {value}
          </span>
          {unit && <span className="text-[13px] text-slate-400">{unit}</span>}
        </div>
        <div className="mt-2 truncate text-[12px] text-slate-400">{sub}</div>
      </div>
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border"
        style={{ borderColor: `${accent}33`, backgroundColor: `${accent}14`, color: accent }}
      >
        {icon}
      </span>
    </div>
  );
}

function MerchantList({ rows, tone }: { rows: MerchantRow[]; tone: 'top' | 'bottom' }) {
  if (!rows.length) {
    return <div className="flex h-full items-center justify-center text-sm text-slate-500">暂无数据</div>;
  }
  return (
    <div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden">
      {rows.map((m, i) => (
        <div
          key={`${m.merchantNumber}-${i}`}
          className={`flex min-h-0 flex-1 items-center gap-2.5 rounded border px-3 transition ${
            tone === 'top'
              ? 'border-cyan-400/10 bg-cyan-400/[0.035] hover:border-cyan-300/30'
              : 'border-rose-400/10 bg-rose-400/[0.035] hover:border-rose-300/30'
          }`}
        >
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded font-mono text-[13px] font-bold ${
              tone === 'top'
                ? i === 0
                  ? 'bg-gradient-to-br from-cyan-300 to-blue-500 text-slate-950'
                  : 'bg-cyan-400/15 text-cyan-200'
                : 'bg-rose-400/15 text-rose-300'
            }`}
          >
            {i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-medium text-slate-100">{m.name}</p>
            <p className="truncate text-[12px] text-slate-400">
              {m.category}
              {m.location ? ` · ${m.location}` : ''}
            </p>
          </div>
          <span className="shrink-0 font-mono text-[15px] font-bold" style={{ color: scoreColor(m.score) }}>
            {m.score.toFixed(1)}
          </span>
          <GradePill grade={m.grade} />
        </div>
      ))}
    </div>
  );
}

// 趋势图点位数值标签：为平均分、优良率两条折线补上具体数值，提升单图信息密度
const trendValuePlugin = {
  id: 'trendValueLabels',
  afterDatasetsDraw(chart: any) {
    const { ctx } = chart;
    const series = [
      { index: 0, suffix: '', last: '#67e8f9', normal: '#a5f3fc', size: 13, lastSize: 15, offset: 14 },
      { index: 1, suffix: '%', last: '#fcd34d', normal: '#f4c96b', size: 12, lastSize: 14, offset: 13 },
    ];
    for (const s of series) {
      const dataset = chart.data.datasets[s.index];
      if (!dataset) continue;
      const meta = chart.getDatasetMeta(s.index);
      meta.data.forEach((point: any, i: number) => {
        const value = dataset.data[i];
        if (value == null) return;
        const isLast = i === dataset.data.length - 1;
        ctx.save();
        ctx.font = `600 ${isLast ? s.lastSize : s.size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillStyle = isLast ? s.last : s.normal;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.shadowColor = 'rgba(3,11,26,0.92)';
        ctx.shadowBlur = 6;
        ctx.fillText(`${Number(value).toFixed(1)}${s.suffix}`, point.x, point.y - s.offset);
        ctx.restore();
      });
    }
  },
};

export default function Home() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [selectedKey, setSelectedKey] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [currentTime, setCurrentTime] = useState('');
  const [currentWeekday, setCurrentWeekday] = useState('');
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setCurrentDate(now.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }));
      setCurrentTime(now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
      setCurrentWeekday(now.toLocaleDateString('zh-CN', { weekday: 'long' }));
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  // 固定 1920×1080 大屏等比适配当前视口
  useEffect(() => {
    const fit = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const s = Math.min(vw / DESIGN_WIDTH, vh / DESIGN_HEIGHT);
      setScale(s);
      setOffset({
        x: Math.max(0, (vw - DESIGN_WIDTH * s) / 2),
        y: Math.max(0, (vh - DESIGN_HEIGHT * s) / 2),
      });
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  const loadDashboard = useCallback(async (preferredKey?: string, forceRefresh = false) => {
    setLoading(true);
    setError('');
    const controller = new AbortController();
    // 云端数据库跨国访问较慢时首次加载可能超过 20 秒，这里放宽到 45 秒；
    // 迁移到服务器本地数据库后通常 1 秒内返回
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      const res = await fetch(`/api/dashboard${forceRefresh ? '?refresh=1' : ''}`, { cache: 'no-store', signal: controller.signal });
      let json: any = null;
      try {
        json = await res.json();
      } catch {
        json = null;
      }
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || '数据服务暂时不可用，请稍后重试');
      }
      setData(json.data);
      setSelectedKey(prev => preferredKey || prev || json.data.latestKey || json.data.selected?.key || '');
      if (json.data.stale) {
        setError('数据服务暂时不可用，当前显示缓存数据');
      }
      try {
        localStorage.setItem(DASHBOARD_CACHE_KEY, JSON.stringify(json.data));
      } catch {
        // 忽略本地缓存写入失败
      }
    } catch (e: any) {
      const message = e?.name === 'AbortError'
        ? '加载超时，请检查网络后重试'
        : (e?.message || '加载数据大屏失败');
      setError(message);
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DASHBOARD_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        if (cached?.periods?.length && cached?.details && cached?.selected) {
          setData(cached);
          setSelectedKey(cached.latestKey || cached.selected?.key || '');
        }
      }
    } catch {
      // 忽略缓存解析失败
    }
    loadDashboard();
  }, [loadDashboard]);

  const selected = (data?.details?.[selectedKey] || data?.selected) as PeriodDetail | undefined;
  const periods = data?.periods || [];

  const previous = useMemo(() => {
    const idx = periods.findIndex(p => p.key === selectedKey);
    if (idx <= 0) return null;
    return periods[idx - 1];
  }, [periods, selectedKey]);

  const periodsDesc = useMemo(() => [...periods].reverse(), [periods]);
  const gradeTotal = selected ? Object.values(selected.grades || {}).reduce((a, b) => a + b, 0) : 0;
  const avgDelta = selected && previous ? Number((selected.avgScore - previous.avgScore).toFixed(2)) : 0;
  const maxRangeCount = Math.max(1, ...(selected?.ranges || []).map(r => r.count));

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: '综合总览', icon: <LayoutGrid className="h-4 w-4" /> },
    { key: 'category', label: '业态分析', icon: <BarChart3 className="h-4 w-4" /> },
    { key: 'rank', label: '商户红黑榜', icon: <Trophy className="h-4 w-4" /> },
    { key: 'compare', label: '批次对比', icon: <TrendingUp className="h-4 w-4" /> },
  ];

  const periodRangeLabel = useMemo(() => {
    if (!periods.length) return '';
    const first = periods[0].shortName;
    const last = periods[periods.length - 1].shortName;
    return first === last ? first : `${first} — ${last}`;
  }, [periods]);

  // 历史全部批次加权均分，作为趋势图的水平参考线，避免只看折线不知道整体水位
  const overallAvg = data?.overall?.avgScore || 0;

  const trendChartData = useMemo(() => ({
    labels: periods.map(p => p.shortName.replace('年', ' ').replace('季', '')),
    datasets: [
      {
        label: '平均分',
        data: periods.map(p => p.avgScore),
        yAxisID: 'y',
        borderColor: '#22d3ee',
        backgroundColor: (ctx: any) => {
          const chart = ctx.chart;
          const { ctx: c, chartArea } = chart;
          if (!chartArea) return 'rgba(34,211,238,0.12)';
          const gradient = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, 'rgba(34,211,238,0.34)');
          gradient.addColorStop(1, 'rgba(34,211,238,0.01)');
          return gradient;
        },
        fill: true,
        tension: 0.4,
        borderWidth: 3,
        pointRadius: periods.map((_, i) => (i === periods.length - 1 ? 7 : 5)),
        pointHoverRadius: 9,
        pointBackgroundColor: periods.map((_, i) => (i === periods.length - 1 ? '#22d3ee' : '#071a33')),
        pointBorderColor: '#22d3ee',
        pointBorderWidth: 3,
      },
      {
        label: '优良率',
        data: periods.map(p => p.excellentRate),
        yAxisID: 'y1',
        borderColor: '#fbbf24',
        backgroundColor: 'transparent',
        borderDash: [6, 4],
        fill: false,
        tension: 0.35,
        borderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 7,
        pointStyle: 'rectRot',
        pointBackgroundColor: '#fbbf24',
        pointBorderColor: '#fbbf24',
        pointBorderWidth: 1,
      },
      {
        // 历史均值参考线：只做背景基准，不参与 tooltip
        label: '历史均值',
        data: periods.map(() => overallAvg),
        yAxisID: 'y',
        borderColor: 'rgba(148,163,184,0.5)',
        borderDash: [3, 5],
        borderWidth: 1.5,
        fill: false,
        tension: 0,
        pointRadius: 0,
        pointHoverRadius: 0,
      },
    ],
  }), [periods, overallAvg]);

  const trendOptions: any = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 600 },
    layout: { padding: { top: 18, right: 6 } },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(4,14,30,0.95)',
        borderColor: 'rgba(34,211,238,0.4)',
        borderWidth: 1,
        titleColor: '#e2e8f0',
        bodyColor: '#e2e8f0',
        padding: 12,
        displayColors: true,
        filter: (item: any) => item.datasetIndex < 2,
        callbacks: {
          label: (ctx: any) =>
            ctx.datasetIndex === 0
              ? ` 平均分 ${Number(ctx.raw).toFixed(2)}`
              : ` 优良率 ${Number(ctx.raw).toFixed(1)}%`,
        },
      },
    },
    scales: {
      x: {
        ticks: { color: '#dbe7f5', font: { size: 14, weight: 500 } },
        grid: { display: false },
        border: { display: false },
      },
      y: {
        suggestedMin: 50,
        suggestedMax: 100,
        ticks: { color: '#9ad8e6', font: { size: 13 }, stepSize: 10 },
        grid: { color: 'rgba(148,163,184,0.1)' },
        border: { display: false },
      },
      y1: {
        position: 'right',
        min: 0,
        max: 100,
        ticks: {
          color: '#e0b968',
          font: { size: 13, weight: 600 },
          stepSize: 25,
          callback: (value: any) => `${value}%`,
        },
        grid: { display: false },
        border: { display: false },
      },
    },
  }), []);

  const doughnutData = useMemo(() => {
    const grades = selected?.grades || { A: 0, B: 0, C: 0, D: 0 };
    return {
      labels: ['A级 优秀', 'B级 良好', 'C级 合格', 'D级 待提升'],
      datasets: [
        {
          data: GRADE_KEYS.map(g => grades[g] || 0),
          backgroundColor: GRADE_KEYS.map(g => GRADE_COLORS[g].color),
          borderColor: 'rgba(5,20,40,0.9)',
          borderWidth: 3,
          hoverOffset: 5,
          // A 级扇区外扩，视觉上第一时间突出“优秀”
          offset: GRADE_KEYS.map(g => (g === 'A' ? 7 : 0)),
        },
      ],
    };
  }, [selected]);

  const doughnutOptions: any = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    cutout: '72%',
    animation: { duration: 600 },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(4,14,30,0.95)',
        borderColor: 'rgba(96,165,250,0.4)',
        borderWidth: 1,
        titleColor: '#e2e8f0',
        bodyColor: '#e2e8f0',
        padding: 10,
        callbacks: { label: (ctx: any) => ` ${ctx.label}：${ctx.raw} 家` },
      },
    },
  }), []);

  const renderTrendLegend = () => (
    <div className="flex shrink-0 items-center gap-3">
      <span className="inline-flex items-center gap-1.5 text-[12px] text-cyan-200">
        <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee]" />平均分
      </span>
      <span className="inline-flex items-center gap-1.5 text-[12px] text-amber-300">
        <span className="h-2 w-2 rotate-45 bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.6)]" />优良率
      </span>
      <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-400">
        <span className="h-px w-4 border-t border-dashed border-slate-400" />历史均值 {overallAvg.toFixed(1)}
      </span>
    </div>
  );

  const renderGradeLegend = () => (
    <div className="flex min-w-0 flex-1 flex-col justify-center gap-2.5">
      {GRADE_KEYS.map(g => {
        const count = selected?.grades[g] || 0;
        const pct = gradeTotal ? (count / gradeTotal) * 100 : 0;
        const meta = GRADE_COLORS[g];
        return (
          <div
            key={g}
            className={`flex items-center gap-2 ${g === 'A' ? '-mx-1.5 rounded bg-amber-400/[0.08] px-1.5 py-1' : ''}`}
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: meta.color, boxShadow: `0 0 8px ${meta.glow}` }} />
            <span
              className={`w-14 shrink-0 text-[13px] ${g === 'A' ? 'font-semibold' : ''}`}
              style={{ color: g === 'A' ? meta.color : '#cbd5e1' }}
            >
              {meta.label}
            </span>
            <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: meta.color, boxShadow: g === 'A' ? `0 0 8px ${meta.glow}` : undefined }} />
            </div>
            <span className={`w-14 shrink-0 text-right font-mono text-[13px] ${g === 'A' ? 'font-semibold text-amber-200' : 'text-slate-100'}`}>{count}家</span>
            <span className="w-11 shrink-0 text-right font-mono text-[12px] text-slate-400">{pct.toFixed(0)}%</span>
          </div>
        );
      })}
    </div>
  );

  const renderRangeBars = () => (
    <div className="flex h-full min-h-0 items-end gap-3">
      {(selected?.ranges || []).map((r, i) => {
        const height = Math.max(5, (r.count / maxRangeCount) * 100);
        // 与等级色阶保持一致：高分段金色、低分段用更深的警示红
        const colors = ['#fbbf24', '#10b981', '#3b82f6', '#f43f5e', '#9f1239'];
        const color = colors[i] || '#3b82f6';
        return (
          <div key={r.range} className="flex h-full min-h-0 flex-1 flex-col items-center justify-end gap-1.5">
            <span className="font-mono text-[14px] font-semibold text-slate-100">{r.count}</span>
            <div className="flex min-h-0 w-full flex-1 items-end justify-center">
              <div
                className="w-full max-w-[44px] rounded-t transition-all duration-700"
                style={{
                  height: `${height}%`,
                  background: `linear-gradient(180deg, ${color}, ${color}33)`,
                  boxShadow: `0 0 14px ${color}33`,
                }}
              />
            </div>
            <span className="text-[12px] text-slate-300">{r.range}</span>
          </div>
        );
      })}
    </div>
  );

  const renderOverview = () => {
    if (!selected) return null;
    return (
      <div className="flex h-full min-h-0 flex-col gap-3">
        <div className="grid h-[108px] shrink-0 grid-cols-5 gap-3">
          <KpiCard
            label="批次平均得分"
            value={selected.avgScore.toFixed(2)}
            unit="分"
            icon={<TrendingUp className="h-5 w-5" />}
            accent="#22d3ee"
            sub={
              previous ? (
                <span className="inline-flex items-center gap-1">
                  {avgDelta >= 0 ? (
                    <span className="inline-flex items-center text-emerald-300">
                      <ArrowUpRight className="h-3.5 w-3.5" /> {Math.abs(avgDelta).toFixed(2)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-rose-300">
                      <ArrowDownRight className="h-3.5 w-3.5" /> {Math.abs(avgDelta).toFixed(2)}
                    </span>
                  )}
                  <span className="text-slate-500">较{previous.shortName}</span>
                </span>
              ) : (
                '当前最新评价批次'
              )
            }
          />
          <KpiCard
            label="已评价商户"
            value={selected.evaluated}
            unit={`/ ${selected.totalMerchants} 家`}
            icon={<Users className="h-5 w-5" />}
            accent="#60a5fa"
            sub={`覆盖率 ${selected.totalMerchants ? ((selected.evaluated / selected.totalMerchants) * 100).toFixed(1) : '0.0'}% · 覆盖 ${selected.categories.length} 个业态`}
          />
          <KpiCard
            label="优良率（A+B）"
            value={selected.excellentRate.toFixed(1)}
            unit="%"
            icon={<Award className="h-5 w-5" />}
            accent="#34d399"
            sub={
              <span className="block">
                <span className="mb-1 block h-1.5 overflow-hidden rounded-full bg-white/10">
                  <span className="block h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300" style={{ width: `${Math.min(100, selected.excellentRate)}%` }} />
                </span>
                A级 {selected.grades.A || 0} 家 · B级 {selected.grades.B || 0} 家
              </span>
            }
          />
          <KpiCard
            label="A级优秀商户"
            value={selected.grades.A || 0}
            unit="家"
            icon={<Sparkles className="h-5 w-5" />}
            accent="#fbbf24"
            sub={`占已评价商户 ${gradeTotal ? (((selected.grades.A || 0) / gradeTotal) * 100).toFixed(1) : '0.0'}%`}
          />
          <KpiCard
            label="0分商户"
            value={selected.zeroCount}
            unit="家"
            icon={<CircleAlert className="h-5 w-5" />}
            accent="#f43f5e"
            sub={`D级待提升 ${selected.grades.D || 0} 家 · 累计 ${data?.overall.evaluated || 0} 条评价`}
          />
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-12 gap-3">
          {/* 左侧辅助区 */}
          <div className="col-span-3 flex min-h-0 flex-col gap-3">
            <Panel title="评价等级分布" subtitle={`${selected.shortName} · 共 ${gradeTotal} 家`} icon={<Award className="h-4 w-4" />} className="flex-[5]">
              <div className="flex h-full min-h-0 items-center gap-4">
                <div className="relative h-[190px] w-[190px] shrink-0">
                  <Doughnut data={doughnutData} options={doughnutOptions} />
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-[32px] font-bold leading-none text-white">{selected.evaluated}</span>
                    <span className="mt-1 text-[12px] text-slate-400">已评价</span>
                  </div>
                </div>
                {renderGradeLegend()}
              </div>
            </Panel>

            <Panel title="评分区间分布" subtitle="各分数段商户数量" icon={<BarChart3 className="h-4 w-4" />} className="flex-[4]">
              {renderRangeBars()}
            </Panel>
          </div>

          {/* 中间核心区 */}
          <div className="col-span-6 flex min-h-0 flex-col gap-3">
            <Panel
              title="学期平均得分趋势"
              subtitle={periodRangeLabel}
              icon={<TrendingUp className="h-4 w-4" />}
              className="flex-[6]"
              right={
                <div className="flex shrink-0 items-center gap-3">
                  {renderTrendLegend()}
                  <span className="rounded-sm border border-cyan-300/25 bg-cyan-400/10 px-2 py-0.5 text-[12px] text-cyan-200">
                    当前：{selected.shortName}
                  </span>
                </div>
              }
            >
              <div className="h-full min-h-0 w-full">
                <Line data={trendChartData} options={trendOptions} plugins={[trendValuePlugin]} />
              </div>
            </Panel>

            <Panel
              title="业态平均得分排行"
              subtitle="按二级业态 · 前 7 名"
              icon={<LayoutGrid className="h-4 w-4" />}
              className="flex-[4]"
            >
              <div className="flex h-full min-h-0 flex-col justify-between gap-1.5">
                {selected.categories.slice(0, 7).map((cat, index) => {
                  const color = scoreColor(cat.avgScore);
                  return (
                    <div key={cat.name} className="flex min-h-0 flex-1 items-center gap-3">
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm font-mono text-[12px] font-bold ${
                        index < 3 ? 'bg-cyan-400/20 text-cyan-200' : 'bg-white/5 text-slate-400'
                      }`}>
                        {index + 1}
                      </span>
                      <span className="w-[170px] shrink-0 truncate text-[14px] text-slate-200">{cat.name}</span>
                      <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            width: `${Math.max(6, Math.min(100, cat.avgScore))}%`,
                            background: `linear-gradient(90deg, ${color}55, ${color})`,
                            boxShadow: `0 0 10px ${color}44`,
                          }}
                        />
                      </div>
                      <span className="w-11 shrink-0 text-right text-[12px] text-slate-400">{cat.count}家</span>
                      <span className="w-12 shrink-0 text-right font-mono text-[14px] font-semibold" style={{ color }}>
                        {cat.avgScore.toFixed(1)}
                      </span>
                    </div>
                  );
                })}
                {selected.categories.length === 0 && (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500">暂无业态数据</div>
                )}
              </div>
            </Panel>
          </div>

          {/* 右侧榜单区 */}
          <div className="col-span-3 flex min-h-0 flex-col gap-3">
            <Panel title="优秀商户榜" subtitle="TOP 5" icon={<Trophy className="h-4 w-4" />} className="flex-1">
              <MerchantList rows={selected.topMerchants.slice(0, 5)} tone="top" />
            </Panel>
            <Panel title="待提升商户榜" subtitle="BOTTOM 5" icon={<Target className="h-4 w-4" />} className="flex-1">
              <MerchantList rows={selected.bottomMerchants.slice(0, 5)} tone="bottom" />
            </Panel>
          </div>
        </div>
      </div>
    );
  };

  const renderCategory = () => {
    if (!selected) return null;
    const topCategories = selected.categories.slice(0, 12);
    const stackedCategories = selected.categories.slice(0, 8);
    const best = selected.categories[0];
    const worst = selected.categories[selected.categories.length - 1];
    return (
      <div className="grid h-full min-h-0 grid-cols-12 gap-3">
        <Panel title="业态平均得分排行" subtitle="TOP 12" icon={<LayoutGrid className="h-4 w-4" />} className="col-span-5">
          <div className="flex h-full min-h-0 flex-col justify-between gap-1.5">
            {topCategories.map((cat, index) => {
              const color = scoreColor(cat.avgScore);
              return (
                <div key={cat.name} className="flex min-h-0 flex-1 items-center gap-3">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm font-mono text-[12px] font-bold ${
                    index < 3 ? 'bg-cyan-400/20 text-cyan-200' : 'bg-white/5 text-slate-400'
                  }`}>
                    {index + 1}
                  </span>
                  <span className="w-[180px] shrink-0 truncate text-[14px] text-slate-200">{cat.name}</span>
                  <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.max(6, Math.min(100, cat.avgScore))}%`,
                        background: `linear-gradient(90deg, ${color}55, ${color})`,
                        boxShadow: `0 0 10px ${color}44`,
                      }}
                    />
                  </div>
                  <span className="w-11 shrink-0 text-right text-[12px] text-slate-400">{cat.count}家</span>
                  <span className="w-12 shrink-0 text-right font-mono text-[14px] font-semibold" style={{ color }}>
                    {cat.avgScore.toFixed(1)}
                  </span>
                </div>
              );
            })}
            {topCategories.length === 0 && (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">暂无业态数据</div>
            )}
          </div>
        </Panel>

        <Panel
          title="业态等级构成"
          subtitle="A / B / C / D 占比"
          icon={<BarChart3 className="h-4 w-4" />}
          className="col-span-4"
          right={
            <span className="flex shrink-0 items-center gap-2 text-[12px] text-slate-300">
              {GRADE_KEYS.map(g => (
                <span key={g} className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: GRADE_COLORS[g].color }} />
                  {g}
                </span>
              ))}
            </span>
          }
        >
          <div className="flex h-full min-h-0 flex-col justify-between gap-2.5">
            {stackedCategories.map(cat => {
              const total = GRADE_KEYS.reduce((sum, g) => sum + (cat.grades[g] || 0), 0) || 1;
              return (
                <div key={cat.name} className="flex min-h-0 flex-1 flex-col justify-center gap-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="truncate text-slate-200">{cat.name}</span>
                    <span className="ml-2 shrink-0 font-mono text-slate-400">{total}家</span>
                  </div>
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    {GRADE_KEYS.map(g => {
                      const count = cat.grades[g] || 0;
                      if (!count) return null;
                      return (
                        <span
                          key={g}
                          title={`${g}级 ${count} 家`}
                          style={{ width: `${(count / total) * 100}%`, backgroundColor: GRADE_COLORS[g].color }}
                          className="h-full"
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {stackedCategories.length === 0 && (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">暂无业态数据</div>
            )}
          </div>
        </Panel>

        <div className="col-span-3 flex min-h-0 flex-col gap-3">
          <Panel title="评分区间分布" icon={<BarChart3 className="h-4 w-4" />} className="flex-[5]">
            {renderRangeBars()}
          </Panel>
          <Panel title="业态概览" icon={<Building2 className="h-4 w-4" />} className="flex-[4]">
            <div className="grid h-full grid-cols-2 grid-rows-2 gap-3">
              <div className="flex min-h-0 flex-col justify-center rounded border border-cyan-400/10 bg-white/[0.025] px-3">
                <span className="whitespace-nowrap text-[12px] text-slate-400">覆盖业态</span>
                <span className="mt-1.5 font-mono text-[28px] font-bold leading-none text-cyan-300">{selected.categories.length}</span>
              </div>
              <div className="flex min-h-0 flex-col justify-center rounded border border-cyan-400/10 bg-white/[0.025] px-3">
                <span className="whitespace-nowrap text-[12px] text-slate-400">平均每业态</span>
                <span className="mt-1.5 font-mono text-[28px] font-bold leading-none text-blue-300">
                  {selected.categories.length ? (selected.evaluated / selected.categories.length).toFixed(1) : '0'}
                  <span className="ml-1 text-[12px] font-normal text-slate-400">家</span>
                </span>
              </div>
              <div className="flex min-h-0 flex-col justify-center rounded border border-cyan-400/10 bg-white/[0.025] px-3">
                <span className="whitespace-nowrap text-[12px] text-slate-400">最高分业态</span>
                <span className="mt-1 truncate text-[13px] text-slate-200">{best ? best.name : '-'}</span>
                <span className="font-mono text-[16px] font-bold text-cyan-300">{best ? best.avgScore.toFixed(1) : '-'}</span>
              </div>
              <div className="flex min-h-0 flex-col justify-center rounded border border-rose-400/10 bg-white/[0.025] px-3">
                <span className="whitespace-nowrap text-[12px] text-slate-400">最低分业态</span>
                <span className="mt-1 truncate text-[13px] text-slate-200">{worst ? worst.name : '-'}</span>
                <span className="font-mono text-[16px] font-bold text-rose-300">{worst ? worst.avgScore.toFixed(1) : '-'}</span>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    );
  };

  const renderRank = () => {
    if (!selected) return null;
    return (
      <div className="grid h-full min-h-0 grid-cols-12 gap-3">
        <Panel
          title="优秀商户榜"
          subtitle={`${selected.shortName} · 平均得分前 10 名`}
          icon={<Trophy className="h-4 w-4" />}
          className="col-span-6"
          right={<span className="rounded-sm border border-cyan-300/25 bg-cyan-400/10 px-2 py-0.5 text-[12px] text-cyan-200">TOP 10</span>}
        >
          <MerchantList rows={selected.topMerchants.slice(0, 10)} tone="top" />
        </Panel>
        <Panel
          title="待提升商户榜"
          subtitle={`${selected.shortName} · 平均得分后 10 名`}
          icon={<Target className="h-4 w-4" />}
          className="col-span-6"
          right={<span className="rounded-sm border border-rose-300/25 bg-rose-400/10 px-2 py-0.5 text-[12px] text-rose-200">重点关注</span>}
        >
          <MerchantList rows={selected.bottomMerchants.slice(0, 10)} tone="bottom" />
        </Panel>
      </div>
    );
  };

  const renderCompare = () => {
    if (!selected) return null;
    return (
      <div className="grid h-full min-h-0 grid-cols-12 gap-3">
        <div className="col-span-7 flex min-h-0 flex-col gap-3">
          <Panel
            title="学期平均得分趋势"
            subtitle={periodRangeLabel}
            icon={<TrendingUp className="h-4 w-4" />}
            className="flex-[6]"
            right={renderTrendLegend()}
          >
            <div className="h-full min-h-0 w-full">
              <Line data={trendChartData} options={trendOptions} plugins={[trendValuePlugin]} />
            </div>
          </Panel>
          <Panel title="各批次等级构成" subtitle="A / B / C / D 家数占比" icon={<BarChart3 className="h-4 w-4" />} className="flex-[5]">
            <div className="flex h-full min-h-0 flex-col justify-between gap-3">
              {periods.map(p => {
                const total = GRADE_KEYS.reduce((sum, g) => sum + (p.grades[g] || 0), 0) || 1;
                return (
                  <div key={p.key} className="flex min-h-0 flex-1 items-center gap-4">
                    <span className={`w-[110px] shrink-0 text-[14px] ${p.key === selectedKey ? 'font-semibold text-cyan-200' : 'text-slate-400'}`}>
                      {p.shortName}
                    </span>
                    <div className="flex h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                      {GRADE_KEYS.map(g => {
                        const count = p.grades[g] || 0;
                        if (!count) return null;
                        return (
                          <span
                            key={g}
                            title={`${g}级 ${count} 家`}
                            style={{ width: `${(count / total) * 100}%`, backgroundColor: GRADE_COLORS[g].color }}
                            className="h-full"
                          />
                        );
                      })}
                    </div>
                    <span className="w-16 shrink-0 text-right font-mono text-[13px] text-slate-400">{p.evaluated}家</span>
                    <span className="w-16 shrink-0 text-right font-mono text-[15px] font-semibold text-cyan-200">
                      {p.avgScore.toFixed(1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>

        <Panel
          title="批次对比明细"
          subtitle="点击任意批次行可切换查看"
          icon={<History className="h-4 w-4" />}
          className="col-span-5"
        >
          <div className="flex h-full min-h-0 flex-col gap-3">
            {periodsDesc.map(p => {
              const active = p.key === selectedKey;
              const total = GRADE_KEYS.reduce((sum, g) => sum + (p.grades[g] || 0), 0) || 1;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setSelectedKey(p.key)}
                  className={`flex min-h-0 flex-1 flex-col justify-center gap-2.5 rounded-md border px-4 py-3 text-left transition ${
                    active
                      ? 'border-cyan-300/50 bg-cyan-400/10 shadow-[0_0_18px_rgba(34,211,238,0.12)]'
                      : 'border-white/8 bg-white/[0.025] hover:border-cyan-300/25 hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span className={`text-[15px] font-semibold ${active ? 'text-cyan-100' : 'text-slate-200'}`}>
                        {p.shortName}
                      </span>
                      {p.key === data?.latestKey && (
                        <span className="rounded-sm bg-cyan-300/15 px-1.5 py-0.5 text-[12px] text-cyan-200">最新</span>
                      )}
                      {active && <Check className="h-4 w-4 text-cyan-300" />}
                    </span>
                    <span className="font-mono text-[26px] font-bold text-cyan-300">{p.avgScore.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center gap-4 text-[13px] text-slate-400">
                    <span>已评价 <span className="font-mono text-slate-300">{p.evaluated}/{p.totalMerchants}</span></span>
                    <span>优良率 <span className="font-mono text-emerald-300">{p.excellentRate.toFixed(1)}%</span></span>
                    <span>A级 <span className="font-mono text-cyan-300">{p.grades.A || 0}</span></span>
                    <span>D级 <span className="font-mono text-rose-300">{p.grades.D || 0}</span></span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    {GRADE_KEYS.map(g => {
                      const count = p.grades[g] || 0;
                      if (!count) return null;
                      return (
                        <span
                          key={g}
                          style={{ width: `${(count / total) * 100}%`, backgroundColor: GRADE_COLORS[g].color }}
                          className="h-full"
                        />
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </Panel>
      </div>
    );
  };

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#030b1a] text-slate-100">
      {/* 科技大屏背景 */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(12,74,140,0.42),transparent_62%)]" />
        <div
          className="absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'linear-gradient(rgba(56,189,248,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.05) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse at center, black 28%, transparent 88%)',
            WebkitMaskImage: 'radial-gradient(ellipse at center, black 28%, transparent 88%)',
          }}
        />
        <div className="absolute left-1/2 top-0 h-[300px] w-[900px] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[110px]" />
        <div className="absolute bottom-0 left-0 h-[260px] w-[460px] rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute bottom-0 right-0 h-[260px] w-[460px] rounded-full bg-violet-600/10 blur-[120px]" />
      </div>

      {/* 固定 1920×1080 画布，等比缩放适配，保证单屏不滚动 */}
      <div
        className="absolute origin-top-left"
        style={{
          width: DESIGN_WIDTH,
          height: DESIGN_HEIGHT,
          transform: `scale(${scale})`,
          left: offset.x,
          top: offset.y,
        }}
      >
        <div className="relative z-10 flex h-full min-h-0 flex-col">
          {/* 顶部标题栏 */}
          <header className="relative flex h-[78px] shrink-0 items-center justify-between gap-4 border-b border-cyan-400/15 bg-[linear-gradient(180deg,rgba(7,28,54,0.92),rgba(4,16,34,0.55))] px-6">
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent" />

            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-cyan-300/30 bg-cyan-400/10 text-cyan-300">
                <CalendarClock className="h-5 w-5" />
              </span>
              <div className="min-w-0 leading-tight">
                <div className="font-mono text-[22px] font-semibold tracking-wider text-cyan-100">{currentTime}</div>
                <div className="truncate text-[13px] text-slate-400">{currentDate} · {currentWeekday}</div>
              </div>
              <span className="ml-2 inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-emerald-300/25 bg-emerald-400/10 px-2 py-1 text-[12px] text-emerald-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                实时数据
              </span>
            </div>

            <div className="flex shrink-0 flex-col items-center justify-center leading-none">
              <div className="flex items-center gap-4">
                <span className="h-px w-[120px] bg-gradient-to-r from-transparent to-cyan-300/60" />
                <span className="h-2 w-2 rotate-45 border border-cyan-300/70 bg-cyan-400/30" />
                <h1 className="whitespace-nowrap bg-gradient-to-b from-white via-cyan-100 to-cyan-300 bg-clip-text text-[32px] font-bold tracking-[0.16em] text-transparent drop-shadow-[0_0_18px_rgba(34,211,238,0.35)]">
                  校园商贸评价数据大屏
                </h1>
                <span className="h-2 w-2 rotate-45 border border-cyan-300/70 bg-cyan-400/30" />
                <span className="h-px w-[120px] bg-gradient-to-l from-transparent to-cyan-300/60" />
              </div>
              <p className="mt-1.5 text-[12px] tracking-[0.28em] text-cyan-200/60">
                CAMPUS COMMERCE EVALUATION · DATA CENTER
              </p>
            </div>

            <div className="flex min-w-0 flex-1 items-center justify-end gap-2.5">
              <Menu as="div" className="relative">
                <MenuButton className="inline-flex min-w-[210px] items-center justify-between gap-3 whitespace-nowrap rounded-md border border-cyan-300/35 bg-cyan-400/10 px-3 py-2 text-[13px] font-medium text-cyan-50 shadow-[0_0_18px_rgba(34,211,238,0.10)] outline-none transition hover:border-cyan-300/60 hover:bg-cyan-400/15 data-[open]:border-cyan-300/70">
                  <span className="flex items-center gap-2">
                    <span className="font-semibold">{selected?.shortName || '选择批次'}</span>
                    {selectedKey && selectedKey === data?.latestKey && (
                      <span className="rounded-sm bg-cyan-300/20 px-1.5 py-0.5 text-[12px] font-semibold text-cyan-200">最新</span>
                    )}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="font-mono text-[12px] text-cyan-200/90">{selected ? `${selected.avgScore.toFixed(1)}分` : ''}</span>
                    <ChevronDown className="h-4 w-4 text-cyan-200" />
                  </span>
                </MenuButton>
                <MenuItems className="absolute right-0 z-50 mt-2 w-[330px] origin-top-right rounded-lg border border-cyan-400/25 bg-[#071a33]/95 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.6)] backdrop-blur-xl focus:outline-none">
                  <div className="px-3 pb-1.5 pt-1 text-[12px] text-slate-400">选择要查看的评价批次</div>
                  {periodsDesc.map(p => {
                    const active = p.key === selectedKey;
                    return (
                      <MenuItem key={p.key}>
                        {({ focus }) => (
                          <button
                            type="button"
                            onClick={() => setSelectedKey(p.key)}
                            className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left text-[13px] transition ${
                              active ? 'bg-cyan-400/15 text-cyan-100' : focus ? 'bg-white/[0.07] text-slate-100' : 'text-slate-300'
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
                                <span className="rounded-sm bg-cyan-300/15 px-1.5 py-0.5 text-[12px] text-cyan-200">最新</span>
                              )}
                            </span>
                            <span className="flex items-center gap-2 font-mono text-[12px]">
                              <span className="text-slate-400">{p.evaluated}/{p.totalMerchants}家</span>
                              <span className={active ? 'text-cyan-200' : 'text-slate-300'}>{p.avgScore.toFixed(1)}分</span>
                            </span>
                          </button>
                        )}
                      </MenuItem>
                    );
                  })}
                </MenuItems>
              </Menu>
              <button
                type="button"
                onClick={() => loadDashboard(selectedKey, true)}
                disabled={loading}
                title="刷新数据"
                aria-label="刷新数据"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-cyan-400/20 bg-white/[0.04] text-slate-300 transition hover:border-cyan-300/40 hover:text-cyan-200 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <Link
                href="/merchants-list"
                title="商户列表"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-cyan-400/20 bg-white/[0.04] px-3 text-[13px] font-medium text-slate-300 transition hover:border-cyan-300/40 hover:text-cyan-200"
              >
                <Store className="h-4 w-4" />
                商户列表
              </Link>
              <Link
                href="/admin"
                title="进入管理后台"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-cyan-300/50 bg-cyan-400/15 px-3 text-[13px] font-semibold text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,0.18)] transition hover:border-cyan-300/80 hover:bg-cyan-400/25"
              >
                <LayoutDashboard className="h-4 w-4" />
                管理后台
              </Link>
            </div>
          </header>

          {/* 标签切换栏 */}
          <div className="flex h-[46px] shrink-0 items-center justify-between gap-4 border-b border-cyan-400/10 bg-[#041226]/60 px-6">
            <div className="flex h-full items-center gap-1">
              {tabs.map(tab => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`relative flex h-full shrink-0 items-center gap-2 whitespace-nowrap px-5 text-[15px] font-medium transition ${
                      active ? 'text-cyan-100' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span className={active ? 'text-cyan-300' : 'text-slate-500'}>{tab.icon}</span>
                    {tab.label}
                    {active && (
                      <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_10px_#22d3ee]" />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="flex shrink-0 items-center gap-2 text-[13px] text-slate-400">
              <span>当前批次</span>
              <span className="font-medium text-cyan-200">{selected?.shortName}</span>
              <span>·</span>
              <span>{selected?.evaluated || 0}/{selected?.totalMerchants || 0} 家</span>
              <span>·</span>
              <span>平均 <span className="font-mono text-cyan-200">{selected?.avgScore.toFixed(2) || '-'}</span> 分</span>
            </div>
          </div>

          {/* 接口失败但已有缓存数据时，顶部给出提示，不阻断大屏显示 */}
          {error && data && selected && (
            <div className="pointer-events-auto absolute left-1/2 top-[88px] z-40 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-md border border-amber-400/40 bg-[#3a2a08]/95 px-4 py-2 text-[12px] text-amber-200 shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
              <CircleAlert className="h-4 w-4 shrink-0" />
              实时数据加载失败（{error}），当前显示上次缓存数据
              <button
                type="button"
                onClick={() => loadDashboard(selectedKey, true)}
                disabled={loading}
                className="ml-1 rounded border border-amber-300/40 px-2 py-0.5 text-[12px] text-amber-100 hover:bg-amber-300/10 disabled:opacity-50"
              >
                {loading ? '加载中...' : '重试'}
              </button>
            </div>
          )}

          {/* 主体内容区：固定高度，不产生页面滚动 */}
          <main className="min-h-0 flex-1 overflow-hidden p-3">
            {error && (
              <div className="flex h-full items-center justify-center">
                <div className="flex items-center gap-2 rounded-md border border-rose-400/30 bg-rose-500/10 px-5 py-3 text-sm text-rose-200">
                  <CircleAlert className="h-4 w-4" />
                  {error}
                  <button type="button" onClick={() => loadDashboard(selectedKey)} className="ml-2 underline underline-offset-4">
                    重试
                  </button>
                </div>
              </div>
            )}

            {!error && (!data || !selected) && (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-slate-400">
                <RefreshCw className="h-6 w-6 animate-spin text-cyan-300" />
                正在加载各学期评价数据...
              </div>
            )}

            {!error && data && selected && (
              <div className="h-full min-h-0">
                {activeTab === 'overview' && renderOverview()}
                {activeTab === 'category' && renderCategory()}
                {activeTab === 'rank' && renderRank()}
                {activeTab === 'compare' && renderCompare()}
              </div>
            )}
          </main>

          {/* 底部信息栏 */}
          <footer className="flex h-[30px] shrink-0 items-center justify-between border-t border-cyan-400/10 bg-[#03101f]/70 px-6 text-[12px] text-slate-400">
            <span>数据口径：各业态评分表评分结果（含 0 分商户）</span>
            <span>
              最近更新：{data ? new Date(data.updatedAt).toLocaleString('zh-CN', { hour12: false }) : '-'} · © 2026 清华大学校园商贸评价系统
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
}
