'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import AdminNav from '@/components/admin-nav';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Settings,
  Save,
  Lock,
  Unlock,
  Plus,
  Trash2,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ScoringStandard, Grade } from '@/lib/scoring/types';

type RuleDraft = ScoringStandard & { [key: string]: any };

interface StandardSummary {
  year: number;
  semester: 'spring' | 'autumn';
  variant: 'formal' | 'test';
  version: string;
  name: string;
  effectiveFrom: string;
  status?: 'draft' | 'locked';
  lockedAt?: string;
  lockedByBatchName?: string;
  unlockedAt?: string;
  unlockedBy?: string;
  calculatorVersion?: string;
  inherited?: boolean;
  batchName?: string;
}

const SEMESTER_LABEL: Record<'spring' | 'autumn', string> = { spring: '春季', autumn: '秋季' };
const VARIANT_LABEL: Record<'formal' | 'test', string> = { formal: '正式规则', test: '测试批次规则' };
const GRADE_OPTIONS: Grade[] = ['A', 'B', 'C', 'D', 'E'];

const BASELINE_FIELDS: Array<{ key: string; label: string; hint?: string; step?: number }> = [
  { key: 'registeredCapitalCap', label: '注册资金基准值', hint: '达到该值即得满分' },
  { key: 'socialInsuranceCap', label: '社保缴纳人数基准值', hint: '单位：人' },
  { key: 'businessYearsCap', label: '经营年限基准值', hint: '单位：年' },
  { key: 'brandScore', label: '品牌基准分', hint: '品牌项直接得分' },
  { key: 'area', label: '经营面积基准值', hint: '单位：㎡' },
  { key: 'totalInvestment', label: '总投入基准值', hint: '单位：万元' },
  { key: 'unitInvestment', label: '单位投入基准值', step: 0.1 },
  { key: 'categoryVarietySku', label: '品类/SKU 基准数量' },
  { key: 'areaEfficiency', label: '坪效基准值' },
];

function NumberInput({
  value,
  onChange,
  disabled,
  step = 1,
  width = 'w-24',
}: {
  value: number | undefined;
  onChange: (v: number) => void;
  disabled?: boolean;
  step?: number;
  width?: string;
}) {
  return (
    <Input
      type="number"
      step={step}
      disabled={disabled}
      className={cn('h-8 text-right', width)}
      value={Number.isFinite(Number(value)) ? Number(value) : ''}
      onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
    />
  );
}

function TextInput({
  value,
  onChange,
  disabled,
  placeholder,
  width = 'w-48',
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
  width?: string;
}) {
  return (
    <Input
      className={cn('h-8', width)}
      value={value ?? ''}
      disabled={disabled}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function ParamRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 border-b border-dashed border-gray-200 last:border-0">
      <div className="min-w-0">
        <div className="text-sm text-gray-800">{label}</div>
        {hint && <div className="text-xs text-gray-500 mt-0.5">{hint}</div>}
      </div>
      <div className="flex items-center gap-2 shrink-0">{children}</div>
    </div>
  );
}

function SectionCard({
  title,
  description,
  badge,
  children,
  collapsible = false,
  defaultOpen = true,
}: {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
}) {
  const body = <CardContent className="pt-2">{children}</CardContent>;
  if (collapsible) {
    return (
      <Card>
        <details open={defaultOpen} className="group">
          <summary className="cursor-pointer list-none px-6 py-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-semibold flex items-center gap-2">
                  {title}
                  {badge}
                </div>
                {description && <div className="text-sm text-gray-500 mt-1">{description}</div>}
              </div>
              <span className="text-xs text-gray-400 group-open:hidden">展开</span>
              <span className="text-xs text-gray-400 hidden group-open:inline">收起</span>
            </div>
          </summary>
          {body}
        </details>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          {title}
          {badge}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      {body}
    </Card>
  );
}

export default function AnnualRulesPage() {
  const [summaries, setSummaries] = useState<StandardSummary[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [draft, setDraft] = useState<RuleDraft | null>(null);
  const [savedJson, setSavedJson] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [lockBusy, setLockBusy] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [unlockReason, setUnlockReason] = useState('');
  const [unlockConfirmed, setUnlockConfirmed] = useState(false);
  const [newYear, setNewYear] = useState('');
  const [newSemester, setNewSemester] = useState<'spring' | 'autumn'>('spring');
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);

  const periodKey = (
    year: number,
    semester: 'spring' | 'autumn',
    variant: 'formal' | 'test' = 'formal'
  ) => `${year}-${semester}-${variant}`;
  const parseKey = (key: string) => {
    const [yearStr, semester, variant] = key.split('-');
    return {
      year: Number(yearStr),
      semester: (semester === 'autumn' ? 'autumn' : 'spring') as 'spring' | 'autumn',
      variant: (variant === 'test' ? 'test' : 'formal') as 'formal' | 'test',
    };
  };
  const isLocked = draft?.status === 'locked';
  const editable = !!draft && !isLocked;
  const dirty = !!draft && savedJson !== JSON.stringify(draft);
  const draftVariant = (draft?.variant === 'test' ? 'test' : 'formal') as 'formal' | 'test';

  const update = useCallback((fn: (d: RuleDraft) => void) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = JSON.parse(JSON.stringify(prev)) as RuleDraft;
      fn(next);
      return next;
    });
  }, []);

  const loadSummaries = useCallback(async (preferred?: string) => {
    const res = await fetch('/api/evaluations/standards');
    const json = await res.json();
    if (!json.success) return;
    const list: StandardSummary[] = json.data?.standards || [];
    setSummaries(list);
    const target = preferred ?? selectedPeriod;
    const found = list.find((s) => periodKey(s.year, s.semester, s.variant) === target);
    const next = found
      ? target
      : list[0]
        ? periodKey(list[0].year, list[0].semester, list[0].variant)
        : '';
    if (next) setSelectedPeriod(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPeriod]);

  const loadStandard = useCallback(async (period: string) => {
    if (!period) return;
    const { year, semester, variant } = parseKey(period);
    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `/api/evaluations/standards?year=${year}&semester=${semester}&variant=${variant}`
      );
      const json = await res.json();
      if (!json.success) throw new Error(json.error || '加载学期规则失败');
      const data = json.data as RuleDraft;
      setDraft(data);
      setSavedJson(JSON.stringify(data));
      setCopiedTarget(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载学期规则失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => setIsAdmin(me?.role === 'admin'))
      .catch(() => setIsAdmin(false));

    const params = new URLSearchParams(window.location.search);
    const y = params.get('year');
    const sem = params.get('semester');
    const variant = params.get('variant') === 'test' ? 'test' : 'formal';
    if (y && sem) {
      const key = periodKey(Number(y), sem === 'autumn' ? 'autumn' : 'spring', variant);
      setSelectedPeriod(key);
      loadSummaries(key);
    } else {
      loadSummaries();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedPeriod) loadStandard(selectedPeriod);
  }, [selectedPeriod, loadStandard]);

  const handlePeriodChange = (next: string) => {
    if (next === selectedPeriod) return;
    if (dirty && !confirm('当前修改尚未保存，切换规则后修改会丢失，确定切换吗？')) return;
    setSelectedPeriod(next);
  };

  const handleSave = async () => {
    if (!draft) return;
    if (isLocked) {
      alert('该学期评价规则已锁定，如需调整请由最高管理员先解锁');
      return;
    }
    if (!draft.name?.trim() || !draft.version?.trim()) {
      alert('请填写规则名称与版本号');
      return;
    }
    try {
      setSaving(true);
      const { _id, createdAt, updatedAt, status, lockedAt, lockedByBatchId, lockedByBatchName, unlockedAt, unlockedBy, auditLog, inherited, ...editablePart } = draft as any;
      const res = await fetch('/api/evaluations/standards', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editablePart, variant: draftVariant }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || '保存失败');
      const key = periodKey(draft.year, draft.semester === 'autumn' ? 'autumn' : 'spring', draftVariant);
      await loadSummaries(key);
      setSelectedPeriod(key);
      await loadStandard(key);
      alert('评价规则已保存');
    } catch (e) {
      alert('保存失败：' + (e instanceof Error ? e.message : '未知错误'));
    } finally {
      setSaving(false);
    }
  };

  const handleLock = async () => {
    if (!draft) return;
    if (!confirm(`确定锁定 ${draft.year} 年${SEMESTER_LABEL[draft.semester === 'autumn' ? 'autumn' : 'spring']}学期${VARIANT_LABEL[draftVariant]}吗？锁定后录入期间不可修改。`)) {
      return;
    }
    try {
      setLockBusy(true);
      const res = await fetch('/api/evaluations/standards/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'lock',
          year: draft.year,
          semester: draft.semester,
          variant: draftVariant,
          reason: '管理员在规则设置页手动锁定',
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || '锁定失败');
      await loadStandard(periodKey(draft.year, draft.semester === 'autumn' ? 'autumn' : 'spring', draftVariant));
      alert('评价规则已锁定');
    } catch (e) {
      alert('锁定失败：' + (e instanceof Error ? e.message : '未知错误'));
    } finally {
      setLockBusy(false);
    }
  };

  const handleUnlock = async () => {
    if (!draft) return;
    if (unlockReason.trim().length < 5) {
      alert('请填写至少 5 个字的解锁原因');
      return;
    }
    if (!unlockConfirmed) {
      alert('请先勾选确认：已了解解锁会影响正在进行的评价');
      return;
    }
    try {
      setLockBusy(true);
      const res = await fetch('/api/evaluations/standards/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'unlock',
          year: draft.year,
          semester: draft.semester,
          variant: draftVariant,
          reason: unlockReason.trim(),
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || '解锁失败');
      setUnlockOpen(false);
      setUnlockReason('');
      setUnlockConfirmed(false);
      await loadStandard(periodKey(draft.year, draft.semester === 'autumn' ? 'autumn' : 'spring', draftVariant));
      await loadSummaries(selectedPeriod);
      alert('评价规则已解锁，调整完成后请重新锁定');
    } catch (e) {
      alert('解锁失败：' + (e instanceof Error ? e.message : '未知错误'));
    } finally {
      setLockBusy(false);
    }
  };

  const handleCopyToNewYear = () => {
    const y = Number(newYear);
    if (!Number.isInteger(y) || y < 2000 || y > 2100) {
      alert('请输入有效的新年度（如 2027）');
      return;
    }
    if (!draft) return;
    const key = periodKey(y, newSemester, draftVariant);
    if (summaries.some((s) => periodKey(s.year, s.semester, s.variant) === key)) {
      alert(`${y} 年${SEMESTER_LABEL[newSemester]}季${VARIANT_LABEL[draftVariant]}已存在，请直接选择编辑`);
      setSelectedPeriod(key);
      return;
    }
    const copy: RuleDraft = JSON.parse(JSON.stringify(draft));
    copy.year = y;
    copy.semester = newSemester;
    copy.variant = draftVariant;
    copy.status = 'draft';
    copy.inherited = false;
    copy.version = `${y}-${newSemester}.1`;
    copy.name = String(copy.name || '').replace(String(draft.year), String(y));
    setDraft(copy);
    setCopiedTarget(key);
    alert(`已复制为 ${y} 年${SEMESTER_LABEL[newSemester]}季草稿，请按新学期要求调整后点击“保存规则”`);
  };

  /**
   * 一键重置：照抄上一批次（或同批次正式规则）的全部参数，覆盖当前草稿。
   * 只改当前页面草稿，不点保存不会落库；名称、版本、生效日期保持当前学期不变。
   */
  const handleResetFromPrevious = async () => {
    if (!draft) return;
    const currentSemester = draft.semester === 'autumn' ? 'autumn' : 'spring';
    const seq = (s: { year: number; semester: string }) =>
      s.year * 2 + (s.semester === 'autumn' ? 1 : 0);

    let source: StandardSummary | undefined;
    if (draftVariant === 'test') {
      // 测试规则优先照抄同批次正式规则
      source = summaries.find(
        (s) => s.variant === 'formal' && s.year === draft.year && s.semester === currentSemester
      );
    }
    if (!source) {
      const currentSeq = seq({ year: draft.year, semester: currentSemester });
      const candidates = summaries
        .filter((s) => s.variant === 'formal' && seq(s) < currentSeq)
        .sort((a, b) => seq(b) - seq(a));
      source = candidates[0];
    }
    if (!source) {
      alert('没有找到可照抄的上一批次规则');
      return;
    }
    const sourceLabel = `${source.year} 年${SEMESTER_LABEL[source.semester]}学期${VARIANT_LABEL[source.variant]}`;
    if (
      !confirm(
        `将把「${sourceLabel}（${source.version}）」的全部参数照抄到当前规则，覆盖当前页面上的未保存修改。\n名称、版本号、生效日期保持当前学期不变；照抄后请检查并点击“保存规则”才会生效。\n确定重置吗？`
      )
    ) {
      return;
    }
    try {
      setLoading(true);
      const res = await fetch(
        `/api/evaluations/standards?year=${source.year}&semester=${source.semester}&variant=${source.variant}`
      );
      const json = await res.json();
      if (!json.success) throw new Error(json.error || '读取上一批次规则失败');
      const src = json.data as RuleDraft;
      const next: RuleDraft = {
        ...src,
        year: draft.year,
        semester: currentSemester,
        variant: draftVariant,
        name: draft.name,
        version: draft.version,
        effectiveFrom: draft.effectiveFrom,
        status: 'draft',
        inherited: false,
      };
      delete (next as any)._id;
      delete (next as any).createdAt;
      delete (next as any).updatedAt;
      delete (next as any).auditLog;
      delete (next as any).lockedAt;
      delete (next as any).lockedByBatchId;
      delete (next as any).lockedByBatchName;
      delete (next as any).unlockedAt;
      delete (next as any).unlockedBy;
      setDraft(next);
      alert(`已照抄「${sourceLabel}」的参数，请检查后保存`);
    } catch (e) {
      alert('重置失败：' + (e instanceof Error ? e.message : '未知错误'));
    } finally {
      setLoading(false);
    }
  };

  // 三大维度合计
  const dimensionTotal = useMemo(() => {
    if (!draft) return 0;
    return (
      Number(draft.enterpriseStrength?.maxScore || 0) +
      Number(draft.hardwareFacilities?.maxScore || 0) +
      Number(draft.operationStatus?.maxScore || 0)
    );
  }, [draft]);

  // 人话版规则说明（自动生成）
  const summary = useMemo(() => {
    if (!draft) return [] as Array<{ title: string; lines: string[] }>;
    const d = draft;
    const semLabel = d.semester === 'autumn' ? '秋季' : '春季';
    const sections: Array<{ title: string; lines: string[] }> = [];

    sections.push({
      title: '适用范围',
      lines: [
        `${d.year} 年${semLabel}学期校园商贸服务项目考核`,
        `规则名称：${d.name || '未命名'}（版本 ${d.version || '-'}）`,
        `依据文件：${d.sourceDocument || '未填写'}；生效日期：${d.effectiveFrom || '未填写'}`,
      ],
    });

    sections.push({
      title: '分数构成',
      lines: [
        `总分 ${d.totalBaseScore} 分 = 企业实力 ${d.enterpriseStrength?.maxScore ?? 0} 分 + 硬件设施 ${d.hardwareFacilities?.maxScore ?? 0} 分 + 运营情况 ${d.operationStatus?.maxScore ?? 0} 分`,
        `专项加减分在此基础分之上另行加减（见“加减分与降级条款”）`,
      ],
    });

    const grades = [...(d.gradeThresholds || [])].sort((a, b) => b.minScore - a.minScore);
    sections.push({
      title: '等级划分',
      lines: grades.map((t) =>
        t.minScore <= -1000
          ? `${t.grade} 级（${t.label || '未命名'}）：其余情况（低于 ${(grades[grades.length - 2]?.minScore ?? 0)} 分或一票否决）`
          : `${t.grade} 级（${t.label || '未命名'}）：总分 ≥ ${t.minScore} 分`
      ),
    });

    const es = d.enterpriseStrength || {};
    sections.push({
      title: `企业实力（满分 ${es.maxScore ?? 0} 分）`,
      lines: [
        `注册资金：满分 ${es.registeredCapital?.maxScore ?? 0} 分，基准 ${d.baselines?.registeredCapitalCap ?? '-'}，总分权重 ${es.registeredCapital?.totalWeight ?? 0}、项目权重 ${es.registeredCapital?.projectWeight ?? 0}`,
        `经营年限：满分 ${es.businessYears?.maxScore ?? 0} 分，经营满 ${es.businessYears?.fullYears ?? 0} 年得满分`,
        `品牌：满分 ${es.brand?.maxScore ?? 0} 分`,
        `企业类型：满分 ${es.enterpriseType?.maxScore ?? 0} 分，未匹配类型得 ${es.enterpriseType?.defaultScore ?? 0} 分`,
        `社保：满分 ${es.socialInsurance?.maxScore ?? 0} 分`,
      ],
    });

    const hw = d.hardwareFacilities || {};
    sections.push({
      title: `硬件设施（满分 ${hw.maxScore ?? 0} 分）`,
      lines: [
        `经营面积：满分 ${hw.businessArea?.maxScore ?? 0} 分（室内权重 ${hw.businessArea?.indoorWeight ?? 0}，室外权重 ${hw.businessArea?.outdoorWeight ?? 0}）`,
        `基础投入：满分 ${hw.basicInvestment?.maxScore ?? 0} 分（年折旧 ${hw.basicInvestment?.annualDepreciation ?? 0}）`,
        `外部设施：满分 ${hw.externalFacilities?.maxScore ?? 0} 分（每项 ${hw.externalFacilities?.pointsPerItem ?? 0} 分）`,
      ],
    });

    const op = d.operationStatus || {};
    sections.push({
      title: `运营情况（满分 ${op.maxScore ?? 0} 分）`,
      lines: [
        `品类：满分 ${op.category?.maxScore ?? 0} 分；时效：满分 ${op.timeliness?.maxScore ?? 0} 分；坪效：满分 ${op.areaEfficiency?.maxScore ?? 0} 分`,
        `满意度：满分 ${op.satisfaction?.maxScore ?? 0} 分（${(op.satisfaction?.sources || [])
          .map((s: any) => `${s.label}满分 ${s.max} × 权重 ${s.weight}`)
          .join('；') || '未配置来源'}）`,
        `投诉：最低 ${op.complaint?.minScore ?? 0} 分，未解决每次扣 ${op.complaint?.unresolvedPenalty ?? 0} 分，已解决每次加 ${op.complaint?.resolvedBonus ?? 0} 分`,
        `价格：满分 ${op.price?.maxScore ?? 0} 分；监管：基础 ${op.regulatory?.baseScore ?? 0} 分，最低 ${op.regulatory?.minScore ?? 0} 分`,
      ],
    });

    const deductions = d.deductionRules || [];
    sections.push({
      title: `加减分与降级条款（${deductions.length} 条）`,
      lines: deductions.map(
        (r: any) =>
          `${r.code} ${r.name}：${Number(r.points) > 0 ? '+' : ''}${r.points} 分${
            r.downgradeLevel ? `，降 ${r.downgradeLevel} 级` : ''
          }${r.pointsOptions?.length ? `（可选 ${r.pointsOptions.join(' / ')} 分）` : ''}；恢复：${r.recoveryPeriod || '-'}`
      ),
    });

    if ((d.directFailRules || []).length > 0) {
      sections.push({
        title: '一票否决条款',
        lines: (d.directFailRules || []).map((r: any) => `${r.code} ${r.name}：直接判定 ${r.grade} 级${r.description ? `（${r.description}）` : ''}`),
      });
    }

    return sections.filter((s) => s.lines.length > 0);
  }, [draft]);

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 py-6 pb-24">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center">
              <Settings className="mr-2 h-6 w-6" />
              评价规则设置
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              按「年度 + 学期 + 规则归属」设置评分规则：正式批次与测试批次各用一套规则，互不影响；直接调参数即可，系统自动生成算法配置。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={selectedPeriod} onValueChange={handlePeriodChange}>
              <SelectTrigger className="w-80">
                <SelectValue placeholder="选择年度学期" />
              </SelectTrigger>
              <SelectContent>
                {summaries.map((s) => (
                  <SelectItem
                    key={periodKey(s.year, s.semester, s.variant)}
                    value={periodKey(s.year, s.semester, s.variant)}
                  >
                    {s.year} 年{SEMESTER_LABEL[s.semester]}学期 · {VARIANT_LABEL[s.variant]}
                    {s.variant === 'test' && s.batchName ? `（${s.batchName}）` : ''}
                    {s.inherited ? ' · 继承正式规则' : ''}
                    {s.status === 'locked' ? ' · 已锁定' : ' · 可编辑'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => loadStandard(selectedPeriod)} disabled={loading}>
              <RefreshCw className={cn('mr-1 h-4 w-4', loading && 'animate-spin')} />
              刷新
            </Button>
          </div>
        </div>

        {/* 使用流程提示 */}
        <Card className="mb-4 border-blue-100 bg-blue-50/60">
          <CardContent className="py-3 text-sm text-blue-900 flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="font-medium flex items-center">
              <Info className="mr-1 h-4 w-4" />使用流程
            </span>
            <span>① 评价开始前：在这里调整规则（不变也可以）</span>
            <span>② 点击批次「开始评价」：自动锁定对应规则（测试批次只锁测试规则）</span>
            <span>③ 录入期间：规则只读，不能随手改</span>
            <span>④ 特殊情况：仅最高管理员可解锁，且必须填写原因留痕</span>
          </CardContent>
        </Card>

        {error && <div className="mb-4 p-3 rounded bg-red-50 text-red-700 text-sm">{error}</div>}

        {/* 锁定/解锁状态条 */}
        {draft && isLocked && (
          <Card className="mb-4 border-amber-200 bg-amber-50">
            <CardContent className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-amber-900 flex items-start gap-2">
                <Lock className="h-4 w-4 mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium">
                    {draft.year} 年{SEMESTER_LABEL[draft.semester === 'autumn' ? 'autumn' : 'spring']}学期
                    {VARIANT_LABEL[draftVariant]}已锁定，当前只能查看
                  </div>
                  <div className="text-xs mt-1">
                    锁定批次：{draft.lockedByBatchName || draft.lockedByBatchId || '-'}；
                    锁定时间：{draft.lockedAt ? new Date(draft.lockedAt).toLocaleString() : '-'}
                  </div>
                  {draft.unlockedAt && (
                    <div className="text-xs mt-1">
                      最近解锁：{new Date(draft.unlockedAt).toLocaleString()}（{draft.unlockedBy || '-'}）
                    </div>
                  )}
                </div>
              </div>
              <Button variant="outline" onClick={() => setUnlockOpen(true)} disabled={!isAdmin || lockBusy}>
                <Unlock className="mr-1 h-4 w-4" />
                {isAdmin ? '解锁规则（最高管理员）' : '仅最高管理员可解锁'}
              </Button>
            </CardContent>
          </Card>
        )}

        {draft && !isLocked && (
          <Card className="mb-4 border-green-200 bg-green-50">
            <CardContent className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-green-900">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium">
                    {draft.inherited
                      ? `当前${VARIANT_LABEL[draftVariant]}尚未单独配置，暂按正式规则执行；修改并保存后会生成本批次专用规则，不影响正式规则`
                      : `当前为${VARIANT_LABEL[draftVariant]}草稿，可自由调整；对应批次点击「开始评价」后会自动锁定`}
                  </div>
                  {(draft.unlockedAt || draft.unlockedBy) && draft.lockedAt && (
                    <div className="text-xs mt-1 text-amber-700">
                      本次为解锁后调整：{draft.unlockedBy || '-'} 于{' '}
                      {draft.unlockedAt ? new Date(draft.unlockedAt).toLocaleString() : '-'} 解锁；调整完成后请重新锁定
                    </div>
                  )}
                </div>
              </div>
              {isAdmin && draft.lockedAt && (
                <Button variant="outline" onClick={handleLock} disabled={lockBusy}>
                  <Lock className="mr-1 h-4 w-4" />重新锁定规则
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="text-center py-10 text-gray-500">加载中...</div>
        ) : !draft ? (
          <div className="text-center py-10 text-gray-500">请选择需要设置的年度学期规则</div>
        ) : (
          <div className="space-y-4">
            {copiedTarget && (
              <div className="p-3 rounded bg-blue-50 text-blue-800 text-sm">
                正在编辑复制出的 {draft.year} 年{SEMESTER_LABEL[draft.semester === 'autumn' ? 'autumn' : 'spring']}季草稿，
                保存后才会正式生成该学期规则（目标：{copiedTarget}）。
              </div>
            )}

            {/* 规则说明：直接放在参数上方，随参数实时联动，不再单独放在页面底部 */}
            <Card className="border-slate-200 bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Info className="h-4 w-4 text-blue-600" />
                  当前规则说明（自动生成）
                </CardTitle>
                <CardDescription>随下面参数实时变化；核对无误后再保存</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-gray-700">
                <div>
                  {(summary.find((s) => s.title === '分数构成')?.lines || []).map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </div>
                <div>
                  <span className="font-medium">等级划分：</span>
                  {(draft.gradeThresholds || [])
                    .slice()
                    .sort((a, b) => b.minScore - a.minScore)
                    .map((t) =>
                      t.minScore <= -1000
                        ? `${t.grade} 级（其余情况）`
                        : `${t.grade} ≥ ${t.minScore}`
                    )
                    .join(' ｜ ')}
                </div>
                <details className="pt-1">
                  <summary className="cursor-pointer text-xs text-blue-600 select-none">
                    展开完整规则说明（含各维度明细、加减分与一票否决条款）
                  </summary>
                  <div className="mt-3 space-y-3">
                    {summary.map((section) => (
                      <div key={section.title}>
                        <div className="text-sm font-semibold text-gray-800 mb-1">{section.title}</div>
                        <ul className="list-disc pl-5 space-y-0.5 text-sm text-gray-600">
                          {section.lines.map((line, i) => <li key={i}>{line}</li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                </details>
              </CardContent>
            </Card>

            <SectionCard
              title="基本信息"
              description="对外展示的规则名称与依据，仅用于说明，不影响算分"
              badge={
                <Badge className={isLocked ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}>
                  {isLocked ? '已锁定·只读' : '草稿·可编辑'}
                </Badge>
              }
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>规则名称</Label>
                  <Input
                    className="mt-1"
                    value={draft.name || ''}
                    disabled={!editable}
                    onChange={(e) => update((d) => { d.name = e.target.value; })}
                  />
                </div>
                <div>
                  <Label>版本号</Label>
                  <Input
                    className="mt-1"
                    value={draft.version || ''}
                    disabled={!editable}
                    onChange={(e) => update((d) => { d.version = e.target.value; })}
                  />
                </div>
                <div>
                  <Label>生效日期</Label>
                  <Input
                    type="date"
                    className="mt-1"
                    value={draft.effectiveFrom || ''}
                    disabled={!editable}
                    onChange={(e) => update((d) => { d.effectiveFrom = e.target.value; })}
                  />
                </div>
                <div>
                  <Label>依据文件</Label>
                  <Input
                    className="mt-1"
                    value={draft.sourceDocument || ''}
                    disabled={!editable}
                    placeholder="如：学校年度考核办法"
                    onChange={(e) => update((d) => { d.sourceDocument = e.target.value; })}
                  />
                </div>
                <div>
                  <Label>评分算法版本</Label>
                  <Select
                    value={draft.calculatorVersion || 'v2025'}
                    onValueChange={(v) => update((d) => { d.calculatorVersion = v; })}
                    disabled={!editable}
                  >
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="v2025">v2025（2025 版算法）</SelectItem>
                      <SelectItem value="v2026-autumn">v2026-autumn（2026 秋季版算法）</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-500 mt-1">每个学期独立选择，互不影响。</p>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              title="总分与等级线"
              description="三大维度合计 100 分；按总分划定 A/B/C/D/E 等级"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-2">
                <div className="rounded border p-3">
                  <div className="text-xs text-gray-500">企业实力满分</div>
                  <NumberInput
                    value={draft.enterpriseStrength?.maxScore}
                    onChange={(v) => update((d) => { d.enterpriseStrength.maxScore = v; })}
                    disabled={!editable}
                    width="w-20"
                  />
                </div>
                <div className="rounded border p-3">
                  <div className="text-xs text-gray-500">硬件设施满分</div>
                  <NumberInput
                    value={draft.hardwareFacilities?.maxScore}
                    onChange={(v) => update((d) => { d.hardwareFacilities.maxScore = v; })}
                    disabled={!editable}
                    width="w-20"
                  />
                </div>
                <div className="rounded border p-3">
                  <div className="text-xs text-gray-500">运营情况满分</div>
                  <NumberInput
                    value={draft.operationStatus?.maxScore}
                    onChange={(v) => update((d) => { d.operationStatus.maxScore = v; })}
                    disabled={!editable}
                    width="w-20"
                  />
                </div>
              </div>
              <div
                className={cn(
                  'text-xs mb-3 flex items-center gap-1',
                  dimensionTotal === Number(draft.totalBaseScore || 100) ? 'text-green-700' : 'text-amber-700'
                )}
              >
                {dimensionTotal === Number(draft.totalBaseScore || 100) ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                当前三项合计 {dimensionTotal} 分（应等于总分 {draft.totalBaseScore} 分）
              </div>

              <div className="rounded border">
                <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-gray-50 text-xs text-gray-600">
                  <div className="col-span-2">等级</div>
                  <div className="col-span-3">最低总分</div>
                  <div className="col-span-5">等级名称</div>
                  <div className="col-span-2 text-right">操作</div>
                </div>
                {(draft.gradeThresholds || []).map((threshold, index) => (
                  <div key={`${threshold.grade}-${index}`} className="grid grid-cols-12 gap-2 px-3 py-2 items-center border-t">
                    <div className="col-span-2">
                      <Select
                        value={threshold.grade}
                        disabled={!editable}
                        onValueChange={(v) =>
                          update((d) => { d.gradeThresholds[index].grade = v as Grade; })
                        }
                      >
                        <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {GRADE_OPTIONS.map((g) => <SelectItem key={g} value={g}>{g} 级</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="col-span-3">
                      <NumberInput
                        value={threshold.minScore}
                        onChange={(v) => update((d) => { d.gradeThresholds[index].minScore = v; })}
                        disabled={!editable}
                        width="w-24"
                      />
                    </div>
                    <div className="col-span-5">
                      <TextInput
                        value={threshold.label || ''}
                        width="w-full"
                        disabled={!editable}
                        onChange={(v) => update((d) => { d.gradeThresholds[index].label = v; })}
                      />
                    </div>
                    <div className="col-span-2 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600"
                        disabled={!editable || (draft.gradeThresholds || []).length <= 1}
                        onClick={() => update((d) => { d.gradeThresholds.splice(index, 1); })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              {editable && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() =>
                    update((d) => {
                      const used = new Set((d.gradeThresholds || []).map((t) => t.grade));
                      const grade = GRADE_OPTIONS.find((g) => !used.has(g)) || 'E';
                      const min = (d.gradeThresholds || []).length
                        ? Math.min(...d.gradeThresholds.map((t) => t.minScore)) - 10
                        : 0;
                      d.gradeThresholds.push({ grade, minScore: min, label: '', color: '#999999' });
                    })
                  }
                >
                  <Plus className="mr-1 h-4 w-4" />新增等级
                </Button>
              )}
            </SectionCard>

            <SectionCard
              title="企业实力分值"
              description={`当前：注册资金 ${draft.enterpriseStrength?.registeredCapital?.maxScore ?? 0}、经营年限 ${draft.enterpriseStrength?.businessYears?.maxScore ?? 0}、品牌 ${draft.enterpriseStrength?.brand?.maxScore ?? 0}、企业类型 ${draft.enterpriseStrength?.enterpriseType?.maxScore ?? 0}、社保 ${draft.enterpriseStrength?.socialInsurance?.maxScore ?? 0}；维度满分 ${draft.enterpriseStrength?.maxScore ?? 0} 分`}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                <div>
                  <ParamRow label="注册资金 · 满分" hint="达到基准值可得分">
                    <NumberInput
                      value={draft.enterpriseStrength?.registeredCapital?.maxScore}
                      onChange={(v) => update((d) => { d.enterpriseStrength.registeredCapital.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="注册资金 · 总分权重">
                    <NumberInput
                      value={draft.enterpriseStrength?.registeredCapital?.totalWeight}
                      onChange={(v) => update((d) => { d.enterpriseStrength.registeredCapital.totalWeight = v; })}
                      disabled={!editable}
                      step={0.1}
                    />
                  </ParamRow>
                  <ParamRow label="注册资金 · 项目权重">
                    <NumberInput
                      value={draft.enterpriseStrength?.registeredCapital?.projectWeight}
                      onChange={(v) => update((d) => { d.enterpriseStrength.registeredCapital.projectWeight = v; })}
                      disabled={!editable}
                      step={0.1}
                    />
                  </ParamRow>
                  <ParamRow label="经营年限 · 满分">
                    <NumberInput
                      value={draft.enterpriseStrength?.businessYears?.maxScore}
                      onChange={(v) => update((d) => { d.enterpriseStrength.businessYears.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="经营年限 · 满分所需年数">
                    <NumberInput
                      value={draft.enterpriseStrength?.businessYears?.fullYears}
                      onChange={(v) => update((d) => { d.enterpriseStrength.businessYears.fullYears = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="品牌 · 满分">
                    <NumberInput
                      value={draft.enterpriseStrength?.brand?.maxScore}
                      onChange={(v) => update((d) => { d.enterpriseStrength.brand.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="社保 · 满分">
                    <NumberInput
                      value={draft.enterpriseStrength?.socialInsurance?.maxScore}
                      onChange={(v) => update((d) => { d.enterpriseStrength.socialInsurance.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <div className="text-sm text-gray-800">企业类型得分</div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      未匹配默认
                      <NumberInput
                        value={draft.enterpriseStrength?.enterpriseType?.defaultScore}
                        onChange={(v) => update((d) => { d.enterpriseStrength.enterpriseType.defaultScore = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                    </div>
                  </div>
                  <div className="rounded border max-h-72 overflow-auto">
                    {Object.entries(draft.enterpriseStrength?.enterpriseType?.scores || {}).map(([typeName, score]) => (
                      <div key={typeName} className="flex items-center gap-2 px-3 py-1.5 border-b last:border-0">
                        <Input
                          className="h-7 flex-1"
                          disabled={!editable}
                          value={typeName}
                          onChange={(e) =>
                            update((d) => {
                              const nextName = e.target.value;
                              const entries = Object.entries(d.enterpriseStrength.enterpriseType.scores);
                              const rebuilt: Record<string, number> = {};
                              entries.forEach(([k, v]) => {
                                if (k === typeName) rebuilt[nextName] = Number(v);
                                else rebuilt[k] = Number(v);
                              });
                              d.enterpriseStrength.enterpriseType.scores = rebuilt;
                            })
                          }
                        />
                        <NumberInput
                          value={Number(score)}
                          onChange={(v) =>
                            update((d) => { d.enterpriseStrength.enterpriseType.scores[typeName] = v; })
                          }
                          disabled={!editable}
                          width="w-20"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600"
                          disabled={!editable}
                          onClick={() =>
                            update((d) => { delete d.enterpriseStrength.enterpriseType.scores[typeName]; })
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  {editable && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() =>
                        update((d) => {
                          const scores = d.enterpriseStrength.enterpriseType.scores || {};
                          let name = '新类型';
                          let i = 1;
                          while (scores[name]) name = `新类型${++i}`;
                          scores[name] = 0;
                          d.enterpriseStrength.enterpriseType.scores = scores;
                        })
                      }
                    >
                      <Plus className="mr-1 h-4 w-4" />新增企业类型
                    </Button>
                  )}
                  <div className="mt-2 text-xs text-gray-500 flex items-center">
                    <Info className="mr-1 h-3 w-3" />
                    企业类型满分：{draft.enterpriseStrength?.enterpriseType?.maxScore ?? 0} 分（在上方“企业实力满分”中体现）
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              title="硬件设施分值"
              description={`当前：经营面积 ${draft.hardwareFacilities?.businessArea?.maxScore ?? 0}、基础投入 ${draft.hardwareFacilities?.basicInvestment?.maxScore ?? 0}、外部设施 ${draft.hardwareFacilities?.externalFacilities?.maxScore ?? 0}；维度满分 ${draft.hardwareFacilities?.maxScore ?? 0} 分`}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                <div>
                  <ParamRow label="经营面积 · 满分">
                    <NumberInput
                      value={draft.hardwareFacilities?.businessArea?.maxScore}
                      onChange={(v) => update((d) => { d.hardwareFacilities.businessArea.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="经营面积 · 室内权重">
                    <NumberInput
                      value={draft.hardwareFacilities?.businessArea?.indoorWeight}
                      onChange={(v) => update((d) => { d.hardwareFacilities.businessArea.indoorWeight = v; })}
                      disabled={!editable}
                      step={0.1}
                    />
                  </ParamRow>
                  <ParamRow label="经营面积 · 室外权重">
                    <NumberInput
                      value={draft.hardwareFacilities?.businessArea?.outdoorWeight}
                      onChange={(v) => update((d) => { d.hardwareFacilities.businessArea.outdoorWeight = v; })}
                      disabled={!editable}
                      step={0.1}
                    />
                  </ParamRow>
                </div>
                <div>
                  <ParamRow label="基础投入 · 满分">
                    <NumberInput
                      value={draft.hardwareFacilities?.basicInvestment?.maxScore}
                      onChange={(v) => update((d) => { d.hardwareFacilities.basicInvestment.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="基础投入 · 年折旧比例">
                    <NumberInput
                      value={draft.hardwareFacilities?.basicInvestment?.annualDepreciation}
                      onChange={(v) => update((d) => { d.hardwareFacilities.basicInvestment.annualDepreciation = v; })}
                      disabled={!editable}
                      step={0.1}
                    />
                  </ParamRow>
                  <ParamRow label="外部设施 · 满分">
                    <NumberInput
                      value={draft.hardwareFacilities?.externalFacilities?.maxScore}
                      onChange={(v) => update((d) => { d.hardwareFacilities.externalFacilities.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="外部设施 · 每项得分">
                    <NumberInput
                      value={draft.hardwareFacilities?.externalFacilities?.pointsPerItem}
                      onChange={(v) => update((d) => { d.hardwareFacilities.externalFacilities.pointsPerItem = v; })}
                      disabled={!editable}
                      step={0.5}
                    />
                  </ParamRow>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              title="运营情况分值"
              description={`当前：品类 ${draft.operationStatus?.category?.maxScore ?? 0}、时效 ${draft.operationStatus?.timeliness?.maxScore ?? 0}、坪效 ${draft.operationStatus?.areaEfficiency?.maxScore ?? 0}、满意度 ${draft.operationStatus?.satisfaction?.maxScore ?? 0}；维度满分 ${draft.operationStatus?.maxScore ?? 0} 分`}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                <div>
                  <ParamRow label="品类 · 满分">
                    <NumberInput
                      value={draft.operationStatus?.category?.maxScore}
                      onChange={(v) => update((d) => { d.operationStatus.category.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="时效 · 满分">
                    <NumberInput
                      value={draft.operationStatus?.timeliness?.maxScore}
                      onChange={(v) => update((d) => { d.operationStatus.timeliness.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="坪效 · 满分">
                    <NumberInput
                      value={draft.operationStatus?.areaEfficiency?.maxScore}
                      onChange={(v) => update((d) => { d.operationStatus.areaEfficiency.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="满意度 · 满分">
                    <NumberInput
                      value={draft.operationStatus?.satisfaction?.maxScore}
                      onChange={(v) => update((d) => { d.operationStatus.satisfaction.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="投诉 · 保底分" hint="扣到该分数为止">
                    <NumberInput
                      value={draft.operationStatus?.complaint?.minScore}
                      onChange={(v) => update((d) => { d.operationStatus.complaint.minScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="投诉 · 每次未解决扣分">
                    <NumberInput
                      value={draft.operationStatus?.complaint?.unresolvedPenalty}
                      onChange={(v) => update((d) => { d.operationStatus.complaint.unresolvedPenalty = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="投诉 · 每次已解决加分">
                    <NumberInput
                      value={draft.operationStatus?.complaint?.resolvedBonus}
                      onChange={(v) => update((d) => { d.operationStatus.complaint.resolvedBonus = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <div className="text-sm text-gray-800">满意度评分来源</div>
                    {editable && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          update((d) => {
                            d.operationStatus.satisfaction.sources = d.operationStatus.satisfaction.sources || [];
                            d.operationStatus.satisfaction.sources.push({ field: '', label: '新评分来源', max: 10, weight: 1 });
                          })
                        }
                      >
                        <Plus className="mr-1 h-3 w-3" />新增来源
                      </Button>
                    )}
                  </div>
                  <div className="rounded border">
                    {(draft.operationStatus?.satisfaction?.sources || []).map((source, index) => (
                      <div key={index} className="px-3 py-2 border-b last:border-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <TextInput
                            value={source.label}
                            width="flex-1"
                            disabled={!editable}
                            onChange={(v) => update((d) => { d.operationStatus.satisfaction.sources[index].label = v; })}
                          />
                          <span className="text-xs text-gray-500">满分</span>
                          <NumberInput
                            value={source.max}
                            onChange={(v) => update((d) => { d.operationStatus.satisfaction.sources[index].max = v; })}
                            disabled={!editable}
                            width="w-16"
                          />
                          <span className="text-xs text-gray-500">权重</span>
                          <NumberInput
                            value={source.weight}
                            onChange={(v) => update((d) => { d.operationStatus.satisfaction.sources[index].weight = v; })}
                            disabled={!editable}
                            width="w-16"
                            step={0.5}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600"
                            disabled={!editable}
                            onClick={() => update((d) => { d.operationStatus.satisfaction.sources.splice(index, 1); })}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          对应系统字段
                          <Input
                            className="h-6 text-xs flex-1"
                            value={source.field}
                            disabled={!editable}
                            placeholder="如 checkScore"
                            onChange={(e) => update((d) => { d.operationStatus.satisfaction.sources[index].field = e.target.value; })}
                          />
                        </div>
                      </div>
                    ))}
                    {(draft.operationStatus?.satisfaction?.sources || []).length === 0 && (
                      <div className="px-3 py-2 text-xs text-gray-500">暂未配置评分来源</div>
                    )}
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="基准值" description="各项得分换算所用的基准，一般每学期按实际情况微调">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                {BASELINE_FIELDS.map((field) => (
                  <ParamRow key={field.key} label={field.label} hint={field.hint}>
                    <NumberInput
                      value={draft.baselines?.[field.key]}
                      onChange={(v) => update((d) => { d.baselines[field.key] = v; })}
                      disabled={!editable}
                      step={field.step || 1}
                    />
                  </ParamRow>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="加减分与降级条款" description="无证无照、拖欠租金等专项条款的扣分、降级与恢复规则">
              <div className="rounded border overflow-x-auto">
                <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-gray-50 text-xs text-gray-600 min-w-[860px]">
                  <div className="col-span-1">编号</div>
                  <div className="col-span-3">条款名称</div>
                  <div className="col-span-2">分值（负数为扣分）</div>
                  <div className="col-span-2">降级级数</div>
                  <div className="col-span-3">恢复周期</div>
                  <div className="col-span-1 text-right">操作</div>
                </div>
                {(draft.deductionRules || []).map((rule, index) => (
                  <div
                    key={`${rule.code}-${index}`}
                    className="grid grid-cols-12 gap-2 px-3 py-2 items-center border-t min-w-[860px]"
                  >
                    <div className="col-span-1">
                      <TextInput
                        value={rule.code}
                        width="w-full"
                        disabled={!editable}
                        onChange={(v) => update((d) => { d.deductionRules[index].code = v; })}
                      />
                    </div>
                    <div className="col-span-3">
                      <TextInput
                        value={rule.name}
                        width="w-full"
                        disabled={!editable}
                        onChange={(v) => update((d) => { d.deductionRules[index].name = v; })}
                      />
                    </div>
                    <div className="col-span-2">
                      <NumberInput
                        value={rule.points}
                        onChange={(v) => update((d) => { d.deductionRules[index].points = v; })}
                        disabled={!editable}
                        width="w-24"
                      />
                    </div>
                    <div className="col-span-2">
                      <NumberInput
                        value={rule.downgradeLevel}
                        onChange={(v) => update((d) => { d.deductionRules[index].downgradeLevel = v; })}
                        disabled={!editable}
                        width="w-20"
                      />
                    </div>
                    <div className="col-span-3">
                      <TextInput
                        value={rule.recoveryPeriod}
                        width="w-full"
                        disabled={!editable}
                        onChange={(v) => update((d) => { d.deductionRules[index].recoveryPeriod = v; })}
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600"
                        disabled={!editable}
                        onClick={() => update((d) => { d.deductionRules.splice(index, 1); })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              {editable && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() =>
                    update((d) => {
                      d.deductionRules = d.deductionRules || [];
                      d.deductionRules.push({
                        code: String(d.deductionRules.length + 1),
                        name: '新条款',
                        points: -5,
                        downgradeLevel: 0,
                        recoveryPeriod: '整改完成后下一次评价免除',
                      });
                    })
                  }
                >
                  <Plus className="mr-1 h-4 w-4" />新增条款
                </Button>
              )}
            </SectionCard>

            <SectionCard title="一票否决条款" description="触发后不计算总分，直接判定等级" collapsible defaultOpen={false}>
              <div className="rounded border overflow-x-auto">
                <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-gray-50 text-xs text-gray-600 min-w-[760px]">
                  <div className="col-span-1">编号</div>
                  <div className="col-span-3">情形名称</div>
                  <div className="col-span-2">直接判定</div>
                  <div className="col-span-5">说明</div>
                  <div className="col-span-1 text-right">操作</div>
                </div>
                {(draft.directFailRules || []).map((rule: any, index: number) => (
                  <div
                    key={`${rule.code}-${index}`}
                    className="grid grid-cols-12 gap-2 px-3 py-2 items-center border-t min-w-[760px]"
                  >
                    <div className="col-span-1">
                      <TextInput
                        value={rule.code || ''}
                        width="w-full"
                        disabled={!editable}
                        onChange={(v) => update((d) => { d.directFailRules![index].code = v; })}
                      />
                    </div>
                    <div className="col-span-3">
                      <TextInput
                        value={rule.name || ''}
                        width="w-full"
                        disabled={!editable}
                        onChange={(v) => update((d) => { d.directFailRules![index].name = v; })}
                      />
                    </div>
                    <div className="col-span-2">
                      <Select
                        value={rule.grade || 'E'}
                        disabled={!editable}
                        onValueChange={(v) => update((d) => { d.directFailRules![index].grade = v as Grade; })}
                      >
                        <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {GRADE_OPTIONS.map((g) => <SelectItem key={g} value={g}>{g} 级</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="col-span-5">
                      <TextInput
                        value={rule.description || ''}
                        width="w-full"
                        disabled={!editable}
                        onChange={(v) => update((d) => { d.directFailRules![index].description = v; })}
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600"
                        disabled={!editable}
                        onClick={() => update((d) => { d.directFailRules!.splice(index, 1); })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              {editable && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() =>
                    update((d) => {
                      d.directFailRules = d.directFailRules || [];
                      d.directFailRules.push({
                        code: String(d.directFailRules.length + 1),
                        name: '新的一票否决情形',
                        grade: 'E',
                        description: '',
                      });
                    })
                  }
                >
                  <Plus className="mr-1 h-4 w-4" />新增一票否决条款
                </Button>
              )}
            </SectionCard>

            <SectionCard title="高级参数（管理制度、价格、监管细则）" description="不常用，默认收起；一般学期调整无需修改" collapsible defaultOpen={false}>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8">
                <div>
                  <div className="text-xs font-semibold text-gray-500 mt-1 mb-1">管理制度 · 文件资料</div>
                  <ParamRow label="文件资料 · 满分">
                    <NumberInput
                      value={draft.enterpriseStrength?.managementStandard?.documents?.maxScore}
                      onChange={(v) => update((d) => { d.enterpriseStrength.managementStandard.documents.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="连锁店满分 / 独立店满分">
                    <div className="flex items-center gap-2">
                      <NumberInput
                        value={draft.enterpriseStrength?.managementStandard?.documents?.chainFullScore}
                        onChange={(v) => update((d) => { d.enterpriseStrength.managementStandard.documents.chainFullScore = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                      <NumberInput
                        value={draft.enterpriseStrength?.managementStandard?.documents?.independentFullScore}
                        onChange={(v) => update((d) => { d.enterpriseStrength.managementStandard.documents.independentFullScore = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                    </div>
                  </ParamRow>
                  <ParamRow label="每缺一项扣分">
                    <NumberInput
                      value={draft.enterpriseStrength?.managementStandard?.documents?.perMissing}
                      onChange={(v) => update((d) => { d.enterpriseStrength.managementStandard.documents.perMissing = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <div className="text-xs font-semibold text-gray-500 mt-4 mb-1">管理制度 · 专业人员</div>
                  <ParamRow label="专业人员 · 满分">
                    <NumberInput
                      value={draft.enterpriseStrength?.managementStandard?.professionalStaff?.maxScore}
                      onChange={(v) => update((d) => { d.enterpriseStrength.managementStandard.professionalStaff.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="默认基础分 / 每缺一人扣分">
                    <div className="flex items-center gap-2">
                      <NumberInput
                        value={draft.enterpriseStrength?.managementStandard?.professionalStaff?.defaultBaseScore}
                        onChange={(v) => update((d) => { d.enterpriseStrength.managementStandard.professionalStaff.defaultBaseScore = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                      <NumberInput
                        value={draft.enterpriseStrength?.managementStandard?.professionalStaff?.perMissing}
                        onChange={(v) => update((d) => { d.enterpriseStrength.managementStandard.professionalStaff.perMissing = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                    </div>
                  </ParamRow>

                  <div className="text-xs font-semibold text-gray-500 mt-4 mb-1">价格（如启用）</div>
                  <ParamRow label="价格项 · 满分">
                    <NumberInput
                      value={draft.operationStatus?.price?.maxScore}
                      onChange={(v) => update((d) => { d.operationStatus.price.maxScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="调查 / 对比 / 其他 基础分">
                    <div className="flex items-center gap-2">
                      <NumberInput
                        value={draft.operationStatus?.price?.surveyBaseScore}
                        onChange={(v) => update((d) => { d.operationStatus.price.surveyBaseScore = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                      <NumberInput
                        value={draft.operationStatus?.price?.comparisonBaseScore}
                        onChange={(v) => update((d) => { d.operationStatus.price.comparisonBaseScore = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                      <NumberInput
                        value={draft.operationStatus?.price?.otherBaseScore}
                        onChange={(v) => update((d) => { d.operationStatus.price.otherBaseScore = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                    </div>
                  </ParamRow>
                  <ParamRow label="连锁加分 / 未明码标价扣分">
                    <div className="flex items-center gap-2">
                      <NumberInput
                        value={draft.operationStatus?.price?.chainBonus}
                        onChange={(v) => update((d) => { d.operationStatus.price.chainBonus = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                      <NumberInput
                        value={draft.operationStatus?.price?.perNoPriceTag}
                        onChange={(v) => update((d) => { d.operationStatus.price.perNoPriceTag = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                    </div>
                  </ParamRow>
                </div>

                <div>
                  <div className="text-xs font-semibold text-gray-500 mt-1 mb-1">监管情况 · 基础版</div>
                  <ParamRow label="监管 · 基础分">
                    <NumberInput
                      value={draft.operationStatus?.regulatory?.baseScore}
                      onChange={(v) => update((d) => { d.operationStatus.regulatory.baseScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="消防严重 / 消防一般 每次扣分">
                    <div className="flex items-center gap-2">
                      <NumberInput
                        value={draft.operationStatus?.regulatory?.fireSeriousPenalty}
                        onChange={(v) => update((d) => { d.operationStatus.regulatory.fireSeriousPenalty = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                      <NumberInput
                        value={draft.operationStatus?.regulatory?.fireGeneralPenalty}
                        onChange={(v) => update((d) => { d.operationStatus.regulatory.fireGeneralPenalty = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                    </div>
                  </ParamRow>
                  <ParamRow label="食品安全 · 最高扣分">
                    <NumberInput
                      value={draft.operationStatus?.regulatory?.foodSafetyMaxPenalty}
                      onChange={(v) => update((d) => { d.operationStatus.regulatory.foodSafetyMaxPenalty = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>
                  <ParamRow label="秩序严重 / 秩序一般 每次扣分">
                    <div className="flex items-center gap-2">
                      <NumberInput
                        value={draft.operationStatus?.regulatory?.orderSeriousPenalty}
                        onChange={(v) => update((d) => { d.operationStatus.regulatory.orderSeriousPenalty = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                      <NumberInput
                        value={draft.operationStatus?.regulatory?.orderGeneralPenalty}
                        onChange={(v) => update((d) => { d.operationStatus.regulatory.orderGeneralPenalty = v; })}
                        disabled={!editable}
                        width="w-16"
                      />
                    </div>
                  </ParamRow>
                  <ParamRow label="监管 · 保底分">
                    <NumberInput
                      value={draft.operationStatus?.regulatory?.minScore}
                      onChange={(v) => update((d) => { d.operationStatus.regulatory.minScore = v; })}
                      disabled={!editable}
                    />
                  </ParamRow>

                  {draft.operationStatus?.regulatory?.v2026 && (
                    <>
                      <div className="text-xs font-semibold text-gray-500 mt-4 mb-1">监管情况 · 2026 版细则</div>
                      {[
                        { key: 'professionalBase', label: '专业监管 · 基础分' },
                        { key: 'adminPenalty', label: '行政处罚 · 每次扣分' },
                        { key: 'foodSafetyWeight', label: '食品安全 · 权重' },
                        { key: 'businessOrderWeight', label: '经营秩序 · 权重' },
                        { key: 'nonFoodRescale', label: '非食品类折算系数', step: 0.01 },
                        { key: 'minScore', label: '监管 · 保底分' },
                      ].map((item) => (
                        <ParamRow key={item.key} label={item.label}>
                          <NumberInput
                            value={draft.operationStatus.regulatory.v2026![item.key]}
                            onChange={(v) => update((d) => { d.operationStatus.regulatory.v2026![item.key] = v; })}
                            disabled={!editable}
                            step={item.step || 1}
                          />
                        </ParamRow>
                      ))}
                    </>
                  )}
                </div>
              </div>
            </SectionCard>

            <SectionCard
              title="生成的程序配置（只读，供技术人员核对）"
              description="由上方参数自动生成，日常调整无需查看或修改"
              collapsible
              defaultOpen={false}
            >
              <pre className="text-xs bg-gray-900 text-gray-100 rounded p-3 max-h-96 overflow-auto">
{JSON.stringify(
  (() => {
    const { _id, createdAt, updatedAt, auditLog, ...rest } = draft as any;
    return rest;
  })(),
  null,
  2
)}
              </pre>
            </SectionCard>

            <SectionCard title="复制规则到新年度学期" description="新学期沿用本学期规则时，先复制再微调" collapsible defaultOpen={false}>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span>新年度</span>
                <Input className="w-28" placeholder="如 2027" value={newYear} onChange={(e) => setNewYear(e.target.value)} />
                <Select value={newSemester} onValueChange={(v) => setNewSemester(v as 'spring' | 'autumn')}>
                  <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="spring">春季</SelectItem>
                    <SelectItem value="autumn">秋季</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={handleCopyToNewYear} disabled={!editable}>
                  <Plus className="mr-1 h-4 w-4" />复制当前规则
                </Button>
                <span className="text-xs text-gray-500">复制后不会立即生效，需保存才会生成该学期规则</span>
              </div>
            </SectionCard>

            {draft.auditLog && draft.auditLog.length > 0 && (
              <SectionCard title="锁定 / 解锁记录" description="规则变更留痕，便于追溯" collapsible defaultOpen={false}>
                <div className="space-y-1 text-sm">
                  {[...draft.auditLog].reverse().map((entry: any, index: number) => (
                    <div key={index} className="flex flex-wrap items-center gap-2 py-1 border-b border-dashed last:border-0">
                      <Badge className={entry.action === 'lock' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}>
                        {entry.action === 'lock' ? '锁定' : '解锁'}
                      </Badge>
                      <span className="text-gray-600">{new Date(entry.at).toLocaleString()}</span>
                      <span className="text-gray-600">{entry.operator}</span>
                      {entry.batchName && <span className="text-gray-500">批次：{entry.batchName}</span>}
                      {entry.reason && <span className="text-gray-700">原因：{entry.reason}</span>}
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}
          </div>
        )}
      </div>

      {/* 底部保存栏 */}
      {draft && editable && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg z-20">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
            <div className="text-sm text-gray-600 flex items-center gap-2">
              {dirty ? (
                <>
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  有未保存的修改
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  已保存
                </>
              )}
              <span className="text-xs text-gray-400">
                当前：{draft.year} 年{SEMESTER_LABEL[draft.semester === 'autumn' ? 'autumn' : 'spring']}学期 · {VARIANT_LABEL[draftVariant]}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleResetFromPrevious} disabled={loading}>
                <RefreshCw className="mr-1 h-4 w-4" />照抄上一批次规则
              </Button>
              <Button
                variant="outline"
                disabled={!dirty}
                onClick={() => loadStandard(selectedPeriod)}
              >
                放弃修改
              </Button>
              {isAdmin && draft.lockedAt && (
                <Button variant="outline" onClick={handleLock} disabled={lockBusy}>
                  <Lock className="mr-1 h-4 w-4" />锁定规则
                </Button>
              )}
              <Button onClick={handleSave} disabled={saving || !dirty}>
                <Save className="mr-1 h-4 w-4" />{saving ? '保存中...' : '保存规则'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 解锁对话框 */}
      <Dialog open={unlockOpen} onOpenChange={setUnlockOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-amber-600" />解锁已锁定的评价规则
            </DialogTitle>
            <DialogDescription>
              解锁属于特殊情况处理，仅最高管理员可操作。解锁后规则可临时调整，但可能影响正在进行的评价结果，请谨慎使用。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="text-sm text-gray-700 rounded bg-gray-50 p-3">
              解锁对象：{draft?.year} 年
              {draft?.semester === 'autumn' ? '秋季' : '春季'}学期 · {VARIANT_LABEL[draftVariant]}（{draft?.name}）
              <br />
              锁定批次：{draft?.lockedByBatchName || draft?.lockedByBatchId || '-'}
            </div>
            <div>
              <Label>解锁原因（必填，至少 5 个字，会记录在案）</Label>
              <Textarea
                className="mt-1"
                rows={3}
                value={unlockReason}
                placeholder="例如：发现满意度权重录入错误，需紧急修正后重新锁定"
                onChange={(e) => setUnlockReason(e.target.value)}
              />
            </div>
            <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4"
                checked={unlockConfirmed}
                onChange={(e) => setUnlockConfirmed(e.target.checked)}
              />
              我已确认：解锁与后续调整会产生审计记录，并由我承担相应责任
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUnlockOpen(false)} disabled={lockBusy}>
              取消
            </Button>
            <Button onClick={handleUnlock} disabled={lockBusy}>
              <Unlock className="mr-1 h-4 w-4" />{lockBusy ? '处理中...' : '确认解锁'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
