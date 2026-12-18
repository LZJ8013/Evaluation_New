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
  version: string;
  name: string;
  effectiveFrom: string;
}

export default function AnnualRulesPage() {
  const [summaries, setSummaries] = useState<StandardSummary[]>([]);
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [editingYear, setEditingYear] = useState<number | null>(null);
  const [newYear, setNewYear] = useState('');
  const [standard, setStandard] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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

  const applyStandardToForm = (data: any) => {
    setStandard(data);
    setEditingYear(data?.year ?? null);
    setName(data?.name || '');
    setVersion(data?.version || '');
    setEffectiveFrom(data?.effectiveFrom || '');
    setSourceDocument(data?.sourceDocument || '');
    setBaselinesText(JSON.stringify(data?.baselines || {}, null, 2));
    setThresholdsText(JSON.stringify(data?.gradeThresholds || [], null, 2));
    setDeductionRulesText(JSON.stringify(data?.deductionRules || [], null, 2));
    setEnterpriseText(JSON.stringify(data?.enterpriseStrength || {}, null, 2));
    setHardwareText(JSON.stringify(data?.hardwareFacilities || {}, null, 2));
    setOperationText(JSON.stringify(data?.operationStatus || {}, null, 2));
  };

  const loadSummaries = useCallback(async (preferredYear?: number) => {
    const res = await fetch('/api/evaluations/standards');
    const json = await res.json();
    if (json.success) {
      const list: StandardSummary[] = json.data?.standards || [];
      setSummaries(list);
      const target = preferredYear ?? Number(selectedYear) ?? 0;
      const defaultYear = list.find(s => s.year === target)?.year ?? list[0]?.year;
      if (defaultYear) setSelectedYear(String(defaultYear));
    }
  }, [selectedYear]);

  const loadStandard = useCallback(async (year: string) => {
    if (!year) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/evaluations/standards?year=${year}`);
      const json = await res.json();
      if (json.success) {
        applyStandardToForm(json.data);
      } else {
        setError(json.error || '加载年度规则失败');
      }
    } catch (e) {
      setError('加载年度规则失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummaries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedYear) loadStandard(selectedYear);
  }, [selectedYear, loadStandard]);

  const parseJson = (label: string, text: string) => {
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`${label} JSON 格式错误`);
    }
  };

  const handleSave = async (targetYear?: number) => {
    if (isLocked) {
      alert('该年度评价规则已锁定，不能修改');
      return;
    }
    try {
      const yearToSave = targetYear ?? editingYear ?? Number(selectedYear);
      if (!Number.isInteger(yearToSave)) {
        alert('请选择或填写有效的考核年度');
        return;
      }
      const payload = {
        year: yearToSave,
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
      setSelectedYear(String(yearToSave));
      await loadSummaries(yearToSave);
      await loadStandard(String(yearToSave));
      alert('年度评价规则保存成功');
    } catch (e) {
      alert('保存失败：' + (e instanceof Error ? e.message : '未知错误'));
    } finally {
      setSaving(false);
    }
  };

  const handleCopyToNewYear = () => {
    const y = Number(newYear);
    if (!Number.isInteger(y) || y < 2000 || y > 2100) {
      alert('请输入有效的新年度（如 2026）');
      return;
    }
    if (summaries.some(s => s.year === y)) {
      alert(`${y} 年度已存在，请直接选择编辑`);
      setSelectedYear(String(y));
      return;
    }
    setStandard({ ...(standard || {}), year: y, status: 'draft' });
    setEditingYear(y);
    setName(name.replace(String(selectedYear), String(y)));
    setVersion(`${y}.1`);
    alert(`已复制为 ${y} 年度草稿，请按新年份要求调整后点击“保存年度规则”`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold flex items-center"><Settings className="mr-2 h-6 w-6" />年度评价规则设置</h1>
            <p className="text-sm text-gray-600 mt-1">
              每年可独立设定评价公式参数、分值、等级阈值和加减分规则；评价批次开始（进行中）时自动锁定该年度规则，锁定后不可修改。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-40"><SelectValue placeholder="选择年度" /></SelectTrigger>
              <SelectContent>
                {summaries.map(s => (
                  <SelectItem key={s.year} value={String(s.year)}>{s.year} 年度（{s.version}）</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => { loadSummaries(); if (selectedYear) loadStandard(selectedYear); }}>
              <RefreshCw className="mr-1 h-4 w-4" />刷新
            </Button>
          </div>
        </div>

        <Card className="mb-4">
          <CardContent className="py-3 flex flex-wrap items-center gap-3 text-sm">
            <span>新增年度：</span>
            <Input className="w-32" placeholder="如 2026" value={newYear} onChange={e => setNewYear(e.target.value)} />
            <Button variant="outline" onClick={handleCopyToNewYear}><Plus className="mr-1 h-4 w-4" />复制当前规则到新年度</Button>
            <span className="text-gray-500">（年度不同规则可完全独立，互不影响）</span>
          </CardContent>
        </Card>

        {error && <div className="mb-4 p-3 rounded bg-red-50 text-red-700">{error}</div>}

        {isLocked && (
          <div className="mb-4 p-3 rounded bg-amber-50 border border-amber-200 text-amber-800 flex items-center">
            <Lock className="mr-2 h-4 w-4" />
            该年度评价规则已锁定（批次：{standard?.lockedByBatchName || standard?.lockedByBatchId || '-'}，
            锁定时间：{standard?.lockedAt ? new Date(standard.lockedAt).toLocaleString() : '-'}），不可再修改。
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
                    {isLocked ? '已锁定' : '草稿可编辑'}
                  </Badge>
                </CardTitle>
                <CardDescription>正在编辑年度：{editingYear ?? standard.year}（保存后该年度生效），基础分满分：{standard.totalBaseScore || 100}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><Label>标准名称</Label><Input value={name} disabled={isLocked} onChange={e => setName(e.target.value)} /></div>
                <div><Label>版本号</Label><Input value={version} disabled={isLocked} onChange={e => setVersion(e.target.value)} /></div>
                <div><Label>生效日期</Label><Input value={effectiveFrom} disabled={isLocked} onChange={e => setEffectiveFrom(e.target.value)} /></div>
                <div><Label>依据文件</Label><Input value={sourceDocument} disabled={isLocked} onChange={e => setSourceDocument(e.target.value)} /></div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader><CardTitle className="text-base">等级阈值 gradeThresholds</CardTitle><CardDescription>如 A≥90、B≥75、C≥60、D≥0</CardDescription></CardHeader>
                <CardContent><Textarea className="font-mono text-xs h-56" value={thresholdsText} disabled={isLocked} onChange={e => setThresholdsText(e.target.value)} /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">加减分/降级规则 deductionRules</CardTitle><CardDescription>官方年度加减分项、降级级数与恢复周期</CardDescription></CardHeader>
                <CardContent><Textarea className="font-mono text-xs h-56" value={deductionRulesText} disabled={isLocked} onChange={e => setDeductionRulesText(e.target.value)} /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">基准值 baselines</CardTitle><CardDescription>注册资金、面积、投入、坪效、品牌等基准值</CardDescription></CardHeader>
                <CardContent><Textarea className="font-mono text-xs h-56" value={baselinesText} disabled={isLocked} onChange={e => setBaselinesText(e.target.value)} /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">企业实力 enterpriseStrength</CardTitle><CardDescription>各细分项满分、权重、类型分值等</CardDescription></CardHeader>
                <CardContent><Textarea className="font-mono text-xs h-56" value={enterpriseText} disabled={isLocked} onChange={e => setEnterpriseText(e.target.value)} /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">硬件设施 hardwareFacilities</CardTitle><CardDescription>面积折算、投入折旧、外部设施分值</CardDescription></CardHeader>
                <CardContent><Textarea className="font-mono text-xs h-56" value={hardwareText} disabled={isLocked} onChange={e => setHardwareText(e.target.value)} /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">运营情况 operationStatus</CardTitle><CardDescription>品类、价格、时效、坪效、满意度、投诉、监管分值</CardDescription></CardHeader>
                <CardContent><Textarea className="font-mono text-xs h-56" value={operationText} disabled={isLocked} onChange={e => setOperationText(e.target.value)} /></CardContent>
              </Card>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-xs text-gray-500 flex items-center"><AlertTriangle className="mr-1 h-3 w-3" />保存前请确认 JSON 格式正确；批次开始评价后将自动锁定。</div>
              <Button onClick={() => handleSave()} disabled={saving || isLocked}>
                <Save className="mr-1 h-4 w-4" />{saving ? '保存中...' : '保存年度规则'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
