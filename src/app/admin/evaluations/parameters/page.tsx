'use client';

import { useState, useEffect, useCallback } from 'react';
import AdminNav from '@/components/admin-nav';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Settings, Save, Lock, Plus, RefreshCw, AlertTriangle } from 'lucide-react';

interface StandardSummary {
  year: number;
  semester: 'spring' | 'autumn';
  version: string;
  name: string;
  effectiveFrom: string;
  status?: 'draft' | 'locked';
  calculatorVersion?: string;
}

export default function AnnualRulesPage() {
  const [summaries, setSummaries] = useState<StandardSummary[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');
  const [editingYear, setEditingYear] = useState<number | null>(null);
  const [editingSemester, setEditingSemester] = useState<'spring' | 'autumn'>('spring');
  const [newYear, setNewYear] = useState('');
  const [newSemester, setNewSemester] = useState<'spring' | 'autumn'>('spring');
  const [standard, setStandard] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [calculatorVersion, setCalculatorVersion] = useState('v2025');
  const [forceEdit, setForceEdit] = useState(false);

  // 可编辑字段
  const [name, setName] = useState('');
  const [version, setVersion] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [sourceDocument, setSourceDocument] = useState('');
  const [baselinesText, setBaselinesText] = useState('{}');
  const [thresholdsText, setThresholdsText] = useState('[]');
  const [deductionRulesText, setDeductionRulesText] = useState('[]');
  const [enterpriseText, setEnterpriseText] = useState('{}');
  const [hardwareText, setHardwareText] = useState('{}');
  const [operationText, setOperationText] = useState('{}');

  const isLocked = standard?.status === 'locked';
  const canEdit = !isLocked || forceEdit;

  const applyStandardToForm = (data: any) => {
    setStandard(data);
    setEditingYear(data?.year ?? null);
    setEditingSemester(data?.semester === 'autumn' ? 'autumn' : 'spring');
    setName(data?.name || '');
    setVersion(data?.version || '');
    setEffectiveFrom(data?.effectiveFrom || '');
    setSourceDocument(data?.sourceDocument || '');
    setCalculatorVersion(data?.calculatorVersion || 'v2025');
    setForceEdit(false);
    setBaselinesText(JSON.stringify(data?.baselines || {}, null, 2));
    setThresholdsText(JSON.stringify(data?.gradeThresholds || [], null, 2));
    setDeductionRulesText(JSON.stringify(data?.deductionRules || [], null, 2));
    setEnterpriseText(JSON.stringify(data?.enterpriseStrength || {}, null, 2));
    setHardwareText(JSON.stringify(data?.hardwareFacilities || {}, null, 2));
    setOperationText(JSON.stringify(data?.operationStatus || {}, null, 2));
  };

  const periodKey = (year: number, semester: 'spring' | 'autumn') => `${year}-${semester}`;

  const loadSummaries = useCallback(async (preferredPeriod?: string) => {
    const res = await fetch('/api/evaluations/standards');
    const json = await res.json();
    if (json.success) {
      const list: StandardSummary[] = json.data?.standards || [];
      setSummaries(list);
      const target = preferredPeriod ?? selectedPeriod;
      const found = list.find(s => periodKey(s.year, s.semester) === target);
      const next = found ? target : list[0] ? periodKey(list[0].year, list[0].semester) : '';
      if (next) setSelectedPeriod(next);
    }
  }, [selectedPeriod]);

  const loadStandard = useCallback(async (period: string) => {
    if (!period) return;
    const [yearStr, semester] = period.split('-');
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/evaluations/standards?year=${yearStr}&semester=${semester}`);
      const json = await res.json();
      if (json.success) {
        applyStandardToForm(json.data);
      } else {
        setError(json.error || '加载学期规则失败');
      }
    } catch (e) {
      setError('加载学期规则失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // 支持从批次详情带 year/semester 参数进入，直接定位到该批次规则
    const params = new URLSearchParams(window.location.search);
    const y = params.get('year');
    const sem = params.get('semester');
    if (y && sem) {
      const key = periodKey(Number(y), sem === 'autumn' ? 'autumn' : 'spring');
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

  const parseJson = (label: string, text: string) => {
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`${label} JSON 格式错误`);
    }
  };

  const handleSave = async (targetYear?: number, targetSemester?: 'spring' | 'autumn') => {
    if (isLocked && !forceEdit) {
      alert('该学期评价规则已锁定；如需调整，请勾选“管理员强制调整已锁定规则”');
      return;
    }
    try {
      const yearToSave = targetYear ?? editingYear ?? Number(selectedPeriod.split('-')[0]);
      const semesterToSave = targetSemester ?? editingSemester;
      if (!Number.isInteger(yearToSave)) {
        alert('请选择或填写有效的考核年度');
        return;
      }
      const payload = {
        year: yearToSave,
        semester: semesterToSave,
        calculatorVersion,
        force: forceEdit,
        name,
        version,
        effectiveFrom,
        sourceDocument,
        totalBaseScore: 100,
        gradeOrder: standard?.gradeOrder || ['A', 'B', 'C', 'D'],
        baselines: parseJson('基准值 baselines', baselinesText),
        gradeThresholds: parseJson('等级阈值 gradeThresholds', thresholdsText),
        deductionRules: parseJson('加减分规则 deductionRules', deductionRulesText),
        enterpriseStrength: parseJson('企业实力 enterpriseStrength', enterpriseText),
        hardwareFacilities: parseJson('硬件设施 hardwareFacilities', hardwareText),
        operationStatus: parseJson('运营情况 operationStatus', operationText),
      };
      setSaving(true);
      const res = await fetch('/api/evaluations/standards', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || '保存失败');
      const key = periodKey(yearToSave, semesterToSave);
      setSelectedPeriod(key);
      await loadSummaries(key);
      await loadStandard(key);
      alert('学期评价规则保存成功');
    } catch (e) {
      alert('保存失败：' + (e instanceof Error ? e.message : '未知错误'));
    } finally {
      setSaving(false);
    }
  };

  const handleCopyToNewYear = () => {
    const y = Number(newYear);
    if (!Number.isInteger(y) || y < 2000 || y > 2100) {
      alert('请输入有效的新年度（如 2027）');
      return;
    }
    const key = periodKey(y, newSemester);
    if (summaries.some(s => periodKey(s.year, s.semester) === key)) {
      alert(`${y} 年${newSemester === 'autumn' ? '秋' : '春'}季规则已存在，请直接选择编辑`);
      setSelectedPeriod(key);
      return;
    }
    const oldYear = String(editingYear ?? selectedPeriod.split('-')[0]);
    setStandard({ ...(standard || {}), year: y, semester: newSemester, status: 'draft' });
    setEditingYear(y);
    setEditingSemester(newSemester);
    setName(name.replace(oldYear, String(y)));
    setVersion(`${y}-${newSemester}.1`);
    alert(`已复制为 ${y} 年${newSemester === 'autumn' ? '秋' : '春'}季草稿，请按新学期要求调整后点击“保存学期规则”`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold flex items-center"><Settings className="mr-2 h-6 w-6" />年度/学期评价规则设置</h1>
            <p className="text-sm text-gray-600 mt-1">
              按“年度 + 学期（春/秋）”独立设定评价公式参数、分值、等级阈值和加减分规则；对应学期评价批次开始（进行中）时自动锁定该规则，锁定后不可修改。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="w-56"><SelectValue placeholder="选择年度学期" /></SelectTrigger>
              <SelectContent>
                {summaries.map(s => (
                  <SelectItem key={`${s.year}-${s.semester}`} value={`${s.year}-${s.semester}`}>
                    {s.year} 年{s.semester === 'autumn' ? '秋季' : '春季'}（{s.version}{s.status === 'locked' ? ' · 已锁定' : ''}）
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => { loadSummaries(); if (selectedPeriod) loadStandard(selectedPeriod); }}>
              <RefreshCw className="mr-1 h-4 w-4" />刷新
            </Button>
          </div>
        </div>

        <Card className="mb-4">
          <CardContent className="py-3 flex flex-wrap items-center gap-3 text-sm">
            <span>新增规则：</span>
            <Input className="w-28" placeholder="如 2027" value={newYear} onChange={e => setNewYear(e.target.value)} />
            <Select value={newSemester} onValueChange={(v) => setNewSemester(v as 'spring' | 'autumn')}>
              <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="spring">春季</SelectItem>
                <SelectItem value="autumn">秋季</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={handleCopyToNewYear}><Plus className="mr-1 h-4 w-4" />复制当前规则到新年度学期</Button>
            <span className="text-gray-500">（每个年度/学期规则独立，互不影响）</span>
          </CardContent>
        </Card>

        {error && <div className="mb-4 p-3 rounded bg-red-50 text-red-700">{error}</div>}

        {isLocked && (
          <div className="mb-4 p-3 rounded bg-amber-50 border border-amber-200 text-amber-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center">
              <Lock className="mr-2 h-4 w-4" />
              <span>
                该学期评价规则已锁定（批次：{standard?.lockedByBatchName || standard?.lockedByBatchId || '-'}，
                锁定时间：{standard?.lockedAt ? new Date(standard.lockedAt).toLocaleString() : '-'}）。
              </span>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={forceEdit}
                onChange={e => setForceEdit(e.target.checked)}
              />
              管理员强制调整已锁定规则
            </label>
          </div>
        )}

        {loading ? (
          <div className="text-center py-10 text-gray-500">加载中...</div>
        ) : standard && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  基本信息
                  <Badge className={isLocked ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}>
                    {isLocked ? (forceEdit ? '已锁定·管理员调整中' : '已锁定') : '草稿可编辑'}
                  </Badge>
                </CardTitle>
                <CardDescription>正在编辑：{editingYear ?? standard.year} 年{editingSemester === 'autumn' ? '秋季' : '春季'}学期（该学期独立规则，基础分满分：{standard.totalBaseScore || 100}）</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>评分算法版本（独立配置）</Label>
                  <Select value={calculatorVersion} onValueChange={setCalculatorVersion} disabled={!canEdit}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="v2025">v2025（2025版算法）</SelectItem>
                      <SelectItem value="v2026-autumn">v2026-autumn（2026秋季版算法）</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-500 mt-1">每个年度+学期单独选择算法版本，互不影响；新增年度算法需在系统中注册新版本。</p>
                </div>
                <div><Label>标准名称</Label><Input value={name} disabled={!canEdit} onChange={e => setName(e.target.value)} /></div>
                <div><Label>版本号</Label><Input value={version} disabled={!canEdit} onChange={e => setVersion(e.target.value)} /></div>
                <div><Label>生效日期</Label><Input value={effectiveFrom} disabled={!canEdit} onChange={e => setEffectiveFrom(e.target.value)} /></div>
                <div><Label>依据文件</Label><Input value={sourceDocument} disabled={!canEdit} onChange={e => setSourceDocument(e.target.value)} /></div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader><CardTitle className="text-base">等级阈值 gradeThresholds</CardTitle><CardDescription>如 A≥90、B≥75、C≥60、D≥0</CardDescription></CardHeader>
                <CardContent><Textarea className="font-mono text-xs h-56" value={thresholdsText} disabled={!canEdit} onChange={e => setThresholdsText(e.target.value)} /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">加减分/降级规则 deductionRules</CardTitle><CardDescription>官方年度加减分项、降级级数与恢复周期</CardDescription></CardHeader>
                <CardContent><Textarea className="font-mono text-xs h-56" value={deductionRulesText} disabled={!canEdit} onChange={e => setDeductionRulesText(e.target.value)} /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">基准值 baselines</CardTitle><CardDescription>注册资金、面积、投入、坪效、品牌等基准值</CardDescription></CardHeader>
                <CardContent><Textarea className="font-mono text-xs h-56" value={baselinesText} disabled={!canEdit} onChange={e => setBaselinesText(e.target.value)} /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">企业实力 enterpriseStrength</CardTitle><CardDescription>各细分项满分、权重、类型分值等</CardDescription></CardHeader>
                <CardContent><Textarea className="font-mono text-xs h-56" value={enterpriseText} disabled={!canEdit} onChange={e => setEnterpriseText(e.target.value)} /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">硬件设施 hardwareFacilities</CardTitle><CardDescription>面积折算、投入折旧、外部设施分值</CardDescription></CardHeader>
                <CardContent><Textarea className="font-mono text-xs h-56" value={hardwareText} disabled={!canEdit} onChange={e => setHardwareText(e.target.value)} /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">运营情况 operationStatus</CardTitle><CardDescription>品类、价格、时效、坪效、满意度、投诉、监管分值</CardDescription></CardHeader>
                <CardContent><Textarea className="font-mono text-xs h-56" value={operationText} disabled={!canEdit} onChange={e => setOperationText(e.target.value)} /></CardContent>
              </Card>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-xs text-gray-500 flex items-center"><AlertTriangle className="mr-1 h-3 w-3" />保存前请确认 JSON 格式正确；批次开始评价后将自动锁定。</div>
              <Button onClick={() => handleSave()} disabled={saving || !canEdit}>
                <Save className="mr-1 h-4 w-4" />{saving ? '保存中...' : '保存学期规则'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
