'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft, Calendar, Save } from 'lucide-react';
import Link from 'next/link';
import AdminNav from '@/components/admin-nav';
import { EvaluationBatch } from '@/models/evaluation';

function normalizeSemester(value?: unknown): 'spring' | 'autumn' {
  const raw = String(value ?? '').trim().toLowerCase();
  return raw === 'autumn' || raw === 'fall' ? 'autumn' : 'spring';
}

function semesterLabel(semester: 'spring' | 'autumn') {
  return semester === 'autumn' ? '秋季' : '春季';
}

export default function NewEvaluationBatchPage() {
  const router = useRouter();
  const now = useMemo(() => new Date(), []);
  const defaultYear = now.getFullYear();
  const defaultSemester: 'spring' | 'autumn' = now.getMonth() + 1 >= 8 ? 'autumn' : 'spring';
  const today = now.toISOString().split('T')[0];

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existingBatches, setExistingBatches] = useState<EvaluationBatch[]>([]);
  const [standards, setStandards] = useState<any[]>([]);
  const [nameTouched, setNameTouched] = useState(false);
  const [copyPreviousRule, setCopyPreviousRule] = useState(true);

  const [formData, setFormData] = useState({
    name: `${defaultYear}年${semesterLabel(defaultSemester)}学期`,
    year: defaultYear,
    semester: defaultSemester as 'spring' | 'autumn',
    startDate: today,
    endDate: '',
    evaluator: '',
    description: '',
    status: 'draft' as 'draft' | 'active'
  });

  useEffect(() => {
    const loadReference = async () => {
      try {
        const [batchesRes, standardsRes] = await Promise.all([
          fetch('/api/evaluations/batches?withStats=0'),
          fetch('/api/evaluations/standards'),
        ]);
        const batchesJson = await batchesRes.json();
        setExistingBatches(Array.isArray(batchesJson) ? batchesJson : batchesJson?.data || []);
        const standardsJson = await standardsRes.json();
        setStandards(standardsJson?.data?.standards || []);
      } catch (err) {
        console.error('加载批次参考信息失败:', err);
      }
    };
    loadReference();
  }, []);

  // 未手动修改名称时，随年度/学期自动生成名称
  useEffect(() => {
    if (!nameTouched) {
      setFormData((prev) => ({
        ...prev,
        name: `${prev.year}年${semesterLabel(prev.semester)}学期`,
      }));
    }
  }, [formData.year, formData.semester, nameTouched]);

  const duplicateBatch = existingBatches.find(
    (batch) => batch.year === Number(formData.year) && normalizeSemester(batch.semester) === formData.semester
  );

  const currentStandard = standards.find(
    (item) => Number(item.year) === Number(formData.year) && normalizeSemester(item.semester) === formData.semester
  );

  const handleInputChange = (field: string, value: string | number) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(Number(formData.year)) || Number(formData.year) < 2000 || Number(formData.year) > 2100) {
      setError('请输入有效的考核年度');
      return;
    }
    if (!formData.startDate) {
      setError('请选择开始日期');
      return;
    }
    if (formData.endDate && new Date(formData.startDate) >= new Date(formData.endDate)) {
      setError('结束日期必须晚于开始日期');
      return;
    }
    if (duplicateBatch) {
      setError(`${formData.year} 年${semesterLabel(formData.semester)}学期批次已存在（${duplicateBatch.name}），同一学期只能创建一个批次`);
      return;
    }
    if (
      formData.status === 'active' &&
      !confirm(
        `开始评价后将锁定 ${formData.year} 年${semesterLabel(formData.semester)}学期评分规则，锁定后不可再修改公式与分值。确定直接开始评价吗？`
      )
    ) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/evaluations/batches', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          year: Number(formData.year),
          endDate: formData.endDate || undefined,
          copyPreviousRule,
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || '创建失败');
      }

      router.push('/admin/evaluations');
    } catch (err) {
      console.error('创建评价批次失败:', err);
      setError(err instanceof Error ? err.message : '创建失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Link href="/admin/evaluations">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                返回
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">新建评价批次</h1>
              <p className="text-gray-600">按考核年度 + 学期创建批次，每个学期仅允许一个批次</p>
            </div>
          </div>

          {error && (
            <Alert className="mb-4 border-red-200 bg-red-50">
              <AlertDescription className="text-red-700">{error}</AlertDescription>
            </Alert>
          )}

          {duplicateBatch && (
            <Alert className="mb-4 border-amber-200 bg-amber-50">
              <AlertDescription className="text-amber-800">
                {formData.year} 年{semesterLabel(formData.semester)}学期批次已存在：{duplicateBatch.name}（{duplicateBatch.batchId}）。
                请直接编辑已有批次，或选择其他年度/学期。
              </AlertDescription>
            </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                批次信息
              </CardTitle>
              <CardDescription>
                批次所属年度与学期创建后不可修改，请确认后再提交
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="year">考核年度 *</Label>
                    <Input
                      id="year"
                      type="number"
                      min="2000"
                      max="2100"
                      value={formData.year}
                      onChange={(e) => handleInputChange('year', parseInt(e.target.value || '0', 10))}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="semester">学期 *</Label>
                    <Select
                      value={formData.semester}
                      onValueChange={(value: 'spring' | 'autumn') => handleInputChange('semester', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择学期" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="spring">春季学期</SelectItem>
                        <SelectItem value="autumn">秋季学期</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="rounded-md bg-gray-50 border border-gray-200 p-3 text-sm text-gray-600">
                  {currentStandard ? (
                    <span>
                      该学期评分规则：{currentStandard.name}（{currentStandard.version}），当前状态：
                      {currentStandard.status === 'locked' ? '已锁定' : '草稿（开始评价时自动锁定）'}
                    </span>
                  ) : (
                    <span>
                      该学期还没有单独规则：创建时会{formData.status === 'draft' ? '照抄上一学期规则为新学期草稿' : '按上一学期规则生成并锁定'}。
                    </span>
                  )}
                </div>

                <label className="flex items-start gap-2 text-sm text-gray-700 rounded-md border border-blue-100 bg-blue-50 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4"
                    checked={copyPreviousRule}
                    disabled={!!currentStandard}
                    onChange={(e) => setCopyPreviousRule(e.target.checked)}
                  />
                  <span>
                    <span className="font-medium">沿用上一学期规则</span>
                    <span className="block text-xs text-gray-500 mt-0.5">
                      默认照抄最近一个学期的规则（名称、版本、生效日期自动换成新学期），创建后可在「评价规则设置」里微调；该学期已有规则时不覆盖。
                    </span>
                  </span>
                </label>

                <div className="space-y-2">
                  <Label htmlFor="name">批次名称 *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => {
                      setNameTouched(true);
                      handleInputChange('name', e.target.value);
                    }}
                    placeholder="例如：2026年秋季学期"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startDate">开始日期 *</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => handleInputChange('startDate', e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endDate">结束日期（可选）</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={formData.endDate}
                      onChange={(e) => handleInputChange('endDate', e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="evaluator">评价员（可选）</Label>
                    <Input
                      id="evaluator"
                      value={formData.evaluator}
                      onChange={(e) => handleInputChange('evaluator', e.target.value)}
                      placeholder="负责本批次评价的人员"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="status">初始状态</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value: 'draft' | 'active') => handleInputChange('status', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="draft">草稿（暂不锁定规则）</SelectItem>
                        <SelectItem value="active">开始评价（立即锁定该学期规则）</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">描述（可选）</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    placeholder="评价批次的补充说明"
                    rows={3}
                  />
                </div>

                <div className="flex justify-end gap-4">
                  <Link href="/admin/evaluations">
                    <Button type="button" variant="outline">
                      取消
                    </Button>
                  </Link>
                  <Button type="submit" disabled={loading || !!duplicateBatch}>
                    <Save className="h-4 w-4 mr-2" />
                    {loading ? '创建中...' : '创建批次'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
