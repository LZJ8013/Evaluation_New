'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Label } from '@/components/ui/label';
import { Plus, Edit as EditIcon, Calculator as CalculatorIcon, Archive } from 'lucide-react';
import { EvaluationBatchWithStats, EvaluationBatchStats } from '@/models/evaluation';
import { getBatchUiState, getBatchUiStateLabel, isBatchEditable } from '@/lib/evaluation-batch-state';
import AdminNav from '@/components/admin-nav';

interface MerchantEvaluation {
  merchantNumber: string;
  merchantName: string;
  industry: string;
  score?: number;
  grade?: string;
  evaluationDate?: string;
  status: 'completed' | 'draft' | 'pending';
  entryId?: string;
}

function normalizeSemester(value?: unknown): 'spring' | 'autumn' {
  const raw = String(value ?? '').trim().toLowerCase();
  return raw === 'autumn' || raw === 'fall' ? 'autumn' : 'spring';
}

function getSemesterText(semester?: unknown) {
  return normalizeSemester(semester) === 'autumn' ? '秋季学期' : '春季学期';
}

function getBatchStatusText(batch: EvaluationBatchWithStats) {
  return getBatchUiStateLabel(batch);
}

function getBatchStatusColor(batch: EvaluationBatchWithStats) {
  switch (getBatchUiState(batch)) {
    case 'archived':
      return 'bg-slate-100 text-slate-700';
    case 'completed':
      return 'bg-blue-100 text-blue-800';
    case 'editable':
      return 'bg-green-100 text-green-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

export default function AdminEvaluationsPage() {
  const [batches, setBatches] = useState<EvaluationBatchWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('batches');

  const [filterYear, setFilterYear] = useState('all');
  const [filterSemester, setFilterSemester] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const [detailMerchants, setDetailMerchants] = useState<MerchantEvaluation[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailNotice, setDetailNotice] = useState<string | null>(null);

  const fetchBatches = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/evaluations/batches');
      if (!response.ok) {
        throw new Error(`获取评价批次失败（HTTP ${response.status}），请稍后重试`);
      }
      const data = await response.json();
      const batchList: EvaluationBatchWithStats[] = Array.isArray(data) ? data : data.data || [];
      setBatches(batchList);
    } catch (err) {
      console.error('获取评价批次失败:', err);
      setError(err instanceof Error ? err.message : '获取评价批次失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  const selectedBatch = useMemo(
    () => batches.find((batch) => String(batch._id) === selectedBatchId) || null,
    [batches, selectedBatchId]
  );

  // 支持从导入页/其他页面带 ?batch=批次ID 直接打开批次详情
  useEffect(() => {
    if (batches.length === 0) return;
    const param = new URLSearchParams(window.location.search).get('batch');
    if (param && batches.some((batch) => String(batch._id) === param)) {
      setSelectedBatchId(param);
      setActiveTab('details');
    }
  }, [batches]);

  const loadBatchDetail = useCallback(async (batch: EvaluationBatchWithStats) => {
    try {
      setDetailLoading(true);
      setDetailNotice(null);
      // 录入数据必须按批次精确过滤（兼容批次 ObjectId 与批次编号两种关联），
      // 否则同一学期下测试批次会显示正式批次的已评价商户与分数
      const batchAliases = [String(batch._id), batch.batchId].filter(Boolean) as string[];
      const [merchantsRes, entriesRes] = await Promise.all([
        fetch(`/api/merchants?year=${batch.year}&semester=${normalizeSemester(batch.semester)}`),
        fetch(
          `/api/evaluations/entries?batchAliases=${encodeURIComponent(batchAliases.join(','))}&limit=1000`
        ),
      ]);

      if (!merchantsRes.ok) {
        throw new Error(`获取该学期商户名册失败（HTTP ${merchantsRes.status}）`);
      }
      if (!entriesRes.ok) {
        throw new Error(`获取该批次评价录入失败（HTTP ${entriesRes.status}）`);
      }

      const merchantsJson = await merchantsRes.json();
      const entriesJson = await entriesRes.json();

      const merchants = merchantsJson.data || [];
      const entries = entriesJson.data?.entries || [];

      const entryMap = new Map<string, any>();
      entries.forEach((entry: any) => {
        const isCompleted = entry.status === 'completed' || typeof entry.totalScore === 'number';
        entryMap.set(entry.merchantNumber, {
          score: typeof entry.totalScore === 'number' ? entry.totalScore : undefined,
          grade: entry.grade,
          evaluationDate: entry.entryInfo?.entryDate
            ? new Date(entry.entryInfo.entryDate).toLocaleDateString()
            : '',
          status: isCompleted ? 'completed' : 'draft',
          entryId: entry.entryId,
        });
      });

      const list: MerchantEvaluation[] = merchants.map((merchant: any) => {
        const evaluation = entryMap.get(merchant.merchantNumber);
        if (evaluation) {
          return {
            merchantNumber: merchant.merchantNumber,
            merchantName: merchant.name || merchant.shortName || '',
            industry: merchant.primaryCategory || merchant.secondaryCategory || '',
            score: evaluation.score,
            grade: evaluation.grade,
            evaluationDate: evaluation.evaluationDate,
            status: evaluation.status,
            entryId: evaluation.entryId,
          };
        }
        return {
          merchantNumber: merchant.merchantNumber,
          merchantName: merchant.name || merchant.shortName || '',
          industry: merchant.primaryCategory || merchant.secondaryCategory || '',
          status: 'pending',
        };
      });

      setDetailMerchants(list);
      if (merchants.length === 0) {
        setDetailNotice(
          `${batch.year} 年${getSemesterText(batch.semester)}商户名册为空，请先在商户管理中导入或维护该学期名册。`
        );
      }
    } catch (err) {
      console.error('获取批次详情失败:', err);
      setDetailNotice(
        err instanceof Error ? `获取批次详情失败：${err.message}` : '获取批次详情失败，请稍后重试'
      );
      setDetailMerchants([]);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'details' && selectedBatch) {
      loadBatchDetail(selectedBatch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, selectedBatchId, selectedBatch?.year, selectedBatch?.semester]);

  const openBatchDetail = (batch: EvaluationBatchWithStats) => {
    setSelectedBatchId(String(batch._id));
    setActiveTab('details');
  };

  const updateBatchStatus = async (batch: EvaluationBatchWithStats, status: 'active' | 'completed') => {
    if (status === 'active') {
      // 开始评价即锁定该学期规则：先查规则状态，把“当前用什么规则”讲清楚
      let ruleHint = '';
      try {
        const res = await fetch(
          `/api/evaluations/standards?year=${batch.year}&semester=${normalizeSemester(batch.semester)}&variant=${batch.isTest ? 'test' : 'formal'}`
        );
        const json = await res.json();
        if (json.success && json.data) {
          const rule = json.data;
          ruleHint =
            rule.status === 'locked'
              ? `当前规则：${rule.version}（已锁定，将沿用现有规则）\n`
              : `当前规则：${rule.version}（${rule.inherited ? '暂按正式规则执行，' : ''}草稿，将按此规则锁定）\n如需先调整规则，请点“取消”，到「评价规则设置」修改并保存后再开始。\n`;
        }
      } catch {
        // 规则状态查询失败不影响开始评价，仅少一句提示
      }
      const confirmMessage = batch.isTest
        ? `开始测试批次「${batch.name}」？\n${ruleHint}测试批次使用独立的测试规则（未单独配置时继承正式规则），不会改动正式规则。`
        : `开始评价「${batch.name}」后将自动锁定 ${batch.year} 年${getSemesterText(batch.semester)}正式评价规则，\n锁定后录入期间不可修改规则（特殊情况需最高管理员解锁）。\n${ruleHint}确定开始评价吗？`;
      if (!confirm(confirmMessage)) return;
    } else {
      if (
        !confirm(
          '结束评价后将归档该批次全部商户的评价数据、评分结果与评分规则快照，归档后不可再新增或调整；如存在按时间顺序的下一个待开始批次，会自动开始该批次。确定结束并归档吗？'
        )
      ) {
        return;
      }
    }

    try {
      setActionLoadingId(String(batch._id));
      const response = await fetch(`/api/evaluations/batches/${batch._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || '操作失败');
      }
      if (result.message) {
        alert(result.message);
      }
      await fetchBatches();
      if (selectedBatchId === String(batch._id)) {
        await loadBatchDetail({ ...batch, ...(result.data || {}), status });
      }
    } catch (err) {
      console.error('更新批次状态失败:', err);
      alert(err instanceof Error ? err.message : '操作失败');
    } finally {
      setActionLoadingId(null);
    }
  };

  // 批次一键算分：对本批次全部已录入商户算分并落库
  const calculateBatchScores = async (batch: EvaluationBatchWithStats) => {
    if (
      !confirm(
        `将对「${batch.name}」下的全部已录入商户按该学期评分规则算分并保存分值，确定继续吗？`
      )
    ) {
      return;
    }
    try {
      setActionLoadingId(String(batch._id));
      const response = await fetch('/api/evaluations/scores/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchId: String(batch._id) }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || '批量算分失败');
      }
      const summary = result.data || {};
      const detail = Array.isArray(summary.errors) && summary.errors.length > 0
        ? `\n未成功：\n${summary.errors.slice(0, 5).join('\n')}`
        : '';
      alert(
        `批量算分完成：共 ${summary.total ?? 0} 条，成功 ${summary.saved ?? 0} 条，失败 ${
          summary.failed ?? 0
        } 条${detail}`
      );
      await fetchBatches();
      await loadBatchDetail(batch);
    } catch (err) {
      console.error('批量算分失败:', err);
      alert(err instanceof Error ? err.message : '批量算分失败');
    } finally {
      setActionLoadingId(null);
    }
  };

  const deleteBatch = async (batch: EvaluationBatchWithStats) => {
    if (!confirm(`确定要删除草稿批次 "${batch.name}" 吗？仅未产生评价数据的草稿批次可以删除，此操作不可恢复。`)) {
      return;
    }
    try {
      setActionLoadingId(String(batch._id));
      const response = await fetch(`/api/evaluations/batches/${batch._id}`, {
        method: 'DELETE',
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || '删除失败');
      }
      if (selectedBatchId === String(batch._id)) {
        setSelectedBatchId(null);
        setActiveTab('batches');
      }
      await fetchBatches();
    } catch (err) {
      console.error('删除评价批次失败:', err);
      alert(err instanceof Error ? err.message : '删除失败');
    } finally {
      setActionLoadingId(null);
    }
  };

  const years = useMemo(
    () => Array.from(new Set(batches.map((batch) => batch.year))).sort((a, b) => b - a),
    [batches]
  );

  const filteredBatches = useMemo(() => {
    return batches.filter((batch) => {
      if (filterYear !== 'all' && String(batch.year) !== filterYear) return false;
      if (filterSemester !== 'all' && normalizeSemester(batch.semester) !== filterSemester) return false;
      if (filterStatus !== 'all') {
        if (filterStatus === 'archived') {
          if (!(batch.status === 'completed' || batch.archivedAt)) return false;
        } else if (batch.status !== filterStatus) {
          return false;
        }
      }
      return true;
    });
  }, [batches, filterYear, filterSemester, filterStatus]);

  if (loading) {
    return (
      <>
        <AdminNav />
        <div className="container mx-auto py-8">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
            <p className="ml-4 text-lg font-semibold">加载中...</p>
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <AdminNav />
        <div className="container mx-auto py-8">
          <Card className="max-w-xl mx-auto">
            <CardHeader>
              <CardTitle>无法加载评价批次</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => fetchBatches()}>重新加载</Button>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  const evaluatedMerchants = detailMerchants.filter(
    (merchant) => merchant.status === 'completed' || merchant.status === 'draft'
  );
  const unevaluatedMerchants = detailMerchants.filter((merchant) => merchant.status === 'pending');

  return (
    <>
      <AdminNav />
      <div className="container mx-auto py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">评价批次管理</h1>
            <p className="text-muted-foreground">
              录入统一入口：在批次详情中进入「录入数据」；已结束或已归档批次只读，不可再录入
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/evaluations/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                新建批次
              </Button>
            </Link>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="batches">批次列表</TabsTrigger>
            <TabsTrigger value="details" disabled={!selectedBatchId}>批次详情</TabsTrigger>
          </TabsList>

          <TabsContent value="batches" className="space-y-6">
            {batches.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">暂无评价批次</h3>
                  <p className="text-gray-500 mb-4">按学期创建第一个评价批次（如 2026 年秋季学期）</p>
                  <Link href="/admin/evaluations/new">
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      新建批次
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex flex-wrap items-end gap-4">
                      <div className="space-y-1">
                        <Label className="text-xs text-gray-500">考核年度</Label>
                        <Select value={filterYear} onValueChange={setFilterYear}>
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-white border border-gray-200 shadow-lg">
                            <SelectItem value="all">全部年度</SelectItem>
                            {years.map((year) => (
                              <SelectItem key={year} value={String(year)}>
                                {year} 年
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-gray-500">学期</Label>
                        <Select value={filterSemester} onValueChange={setFilterSemester}>
                          <SelectTrigger className="w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-white border border-gray-200 shadow-lg">
                            <SelectItem value="all">全部学期</SelectItem>
                            <SelectItem value="spring">春季学期</SelectItem>
                            <SelectItem value="autumn">秋季学期</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-gray-500">状态</Label>
                        <Select value={filterStatus} onValueChange={setFilterStatus}>
                          <SelectTrigger className="w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-white border border-gray-200 shadow-lg">
                            <SelectItem value="all">全部状态</SelectItem>
                            <SelectItem value="draft">草稿</SelectItem>
                            <SelectItem value="active">进行中</SelectItem>
                            <SelectItem value="archived">已归档</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="ml-auto text-sm text-gray-500">
                        共 {filteredBatches.length} 个批次
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {filteredBatches.length === 0 ? (
                  <Card>
                    <CardContent className="py-10 text-center text-gray-500">
                      当前筛选条件下没有批次
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {filteredBatches.map((batch) => {
                      const stats = batch.stats;
                      const archived = batch.status === 'completed' || !!batch.archivedAt;
                      const busy = actionLoadingId === String(batch._id);
                      return (
                        <Card
                          key={batch._id?.toString()}
                          className={`hover:shadow-lg transition-shadow cursor-pointer ${
                            selectedBatchId === String(batch._id) ? 'ring-2 ring-blue-500' : ''
                          }`}
                          onClick={() => openBatchDetail(batch)}
                        >
                          <CardHeader>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <CardTitle className="text-lg">{batch.name}</CardTitle>
                                <CardDescription>
                                  {batch.year} 年 {getSemesterText(batch.semester)}
                                </CardDescription>
                                <div className="text-xs text-gray-400 font-mono mt-1">{batch.batchId}</div>
                              </div>
                              <div className="flex flex-col items-end gap-1">
                                <Badge className={getBatchStatusColor(batch)}>
                                  {getBatchStatusText(batch)}
                                </Badge>
                                {(getBatchUiState(batch) === 'editable' || getBatchUiState(batch) === 'draft') && (
                                  <Badge
                                    variant="outline"
                                    className={
                                      stats?.ruleStatus === 'locked'
                                        ? 'border-indigo-200 text-indigo-700'
                                        : 'border-amber-200 text-amber-700'
                                    }
                                  >
                                    {stats?.ruleStatus === 'locked' ? '规则已锁定' : '规则未锁定'}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent>
                            <div className="grid grid-cols-4 gap-2 text-center mb-3">
                              <div>
                                <div className="text-lg font-bold text-gray-800">{stats?.totalMerchants ?? '-'}</div>
                                <div className="text-xs text-gray-500">名册</div>
                              </div>
                              <div>
                                <div className="text-lg font-bold text-green-600">{stats?.evaluatedMerchants ?? '-'}</div>
                                <div className="text-xs text-gray-500">已评价</div>
                              </div>
                              <div>
                                <div className="text-lg font-bold text-orange-600">{stats?.unevaluatedMerchants ?? '-'}</div>
                                <div className="text-xs text-gray-500">未评价</div>
                              </div>
                              <div>
                                <div className="text-lg font-bold text-purple-600">
                                  {stats && stats.averageScore > 0 ? stats.averageScore.toFixed(1) : '-'}
                                </div>
                                <div className="text-xs text-gray-500">平均分</div>
                              </div>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                              <div
                                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${Math.min(stats?.completionRate || 0, 100)}%` }}
                              ></div>
                            </div>
                            <div className="space-y-1 text-sm text-gray-600">
                              <div>
                                开始：{batch.startDate ? new Date(batch.startDate).toLocaleDateString() : '-'}
                                {batch.endDate ? ` · 结束：${new Date(batch.endDate).toLocaleDateString()}` : ''}
                              </div>
                              {batch.evaluator && <div>评价员：{batch.evaluator}</div>}
                              {archived && (
                                <div className="text-blue-700">
                                  已归档 {stats?.archiveCount ?? batch.archiveCount ?? 0} 家商户
                                </div>
                              )}
                              {stats && (stats.zeroScoreMerchants || 0) > 0 && (
                                <div className="text-amber-700">
                                  历史空评价 {stats.zeroScoreMerchants} 家（0 分占位，未计入平均分与等级分布）
                                </div>
                              )}
                              {stats && !stats.rosterReady && (
                                <div className="text-amber-700">该学期商户名册尚未导入</div>
                              )}
                              {batch.description && (
                                <div className="text-gray-500 line-clamp-2">{batch.description}</div>
                              )}
                            </div>
                          </CardContent>
                          <CardFooter className="flex flex-wrap justify-between gap-2">
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openBatchDetail(batch);
                                }}
                              >
                                查看详情
                              </Button>
                              {isBatchEditable(batch) && (
                                <Link
                                  href={`/admin/evaluations/entry?batch=${batch._id}`}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Button size="sm">录入数据</Button>
                                </Link>
                              )}
                              {(getBatchUiState(batch) === 'draft' || getBatchUiState(batch) === 'editable') && (
                                <Link href={`/admin/evaluations/batches/${batch._id}/edit`} onClick={(e) => e.stopPropagation()}>
                                  <Button variant="outline" size="sm">
                                    编辑
                                  </Button>
                                </Link>
                              )}
                            </div>
                            <div className="flex gap-2">
                              {batch.status === 'draft' && (
                                <Button
                                  size="sm"
                                  disabled={busy}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateBatchStatus(batch, 'active');
                                  }}
                                >
                                  开始评价
                                </Button>
                              )}
                              {batch.status === 'active' && !batch.archivedAt && (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  disabled={busy}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateBatchStatus(batch, 'completed');
                                  }}
                                >
                                  结束并归档
                                </Button>
                              )}
                              {archived && (
                                <Link href="/admin/evaluations/archives" onClick={(e) => e.stopPropagation()}>
                                  <Button variant="outline" size="sm">
                                    <Archive className="mr-1 h-3 w-3" />
                                    查看归档
                                  </Button>
                                </Link>
                              )}
                              {batch.status === 'draft' && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-red-600"
                                  disabled={busy}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteBatch(batch);
                                  }}
                                >
                                  删除
                                </Button>
                              )}
                            </div>
                          </CardFooter>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="details" className="space-y-6">
            {!selectedBatch ? (
              <Card>
                <CardContent className="py-10 text-center text-gray-500">
                  请先在批次列表中选择一个批次
                </CardContent>
              </Card>
            ) : (
              <>
                {(() => {
                  const stats: EvaluationBatchStats | undefined = selectedBatch.stats;
                  const archived = selectedBatch.status === 'completed' || !!selectedBatch.archivedAt;
                  const busy = actionLoadingId === String(selectedBatch._id);
                  return (
                    <Card>
                      <CardHeader>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <CardTitle className="flex items-center gap-2">
                              {selectedBatch.name}
                              <Badge className={getBatchStatusColor(selectedBatch)}>
                                {getBatchStatusText(selectedBatch)}
                              </Badge>
                              {(getBatchUiState(selectedBatch) === 'editable' || getBatchUiState(selectedBatch) === 'draft') && (
                                <Badge
                                  variant="outline"
                                  className={
                                    stats?.ruleStatus === 'locked'
                                      ? 'border-indigo-200 text-indigo-700'
                                      : 'border-amber-200 text-amber-700'
                                  }
                                >
                                  {stats?.ruleStatus === 'locked' ? '规则已锁定' : '规则未锁定'}
                                </Badge>
                              )}
                            </CardTitle>
                            <CardDescription>
                              {selectedBatch.year} 年 {getSemesterText(selectedBatch.semester)} · 批次编号 {selectedBatch.batchId}
                            </CardDescription>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Link href={`/admin/evaluations/parameters?year=${selectedBatch.year}&semester=${selectedBatch.semester}`}>
                              <Button variant="outline" size="sm">
                                该批次评分规则
                              </Button>
                            </Link>
                            {(getBatchUiState(selectedBatch) === 'draft' || getBatchUiState(selectedBatch) === 'editable') && (
                              <Link href={`/admin/evaluations/batches/${selectedBatch._id}/edit`}>
                                <Button variant="outline" size="sm">
                                  编辑批次
                                </Button>
                              </Link>
                            )}
                            {isBatchEditable(selectedBatch) && (
                              <Link href={`/admin/evaluations/entry?batch=${selectedBatch._id}`}>
                                <Button size="sm">录入数据</Button>
                              </Link>
                            )}
                            {isBatchEditable(selectedBatch) && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy || !stats || stats.evaluatedMerchants === 0}
                                onClick={() => calculateBatchScores(selectedBatch)}
                              >
                                <CalculatorIcon className="mr-1 h-3 w-3" />
                                一键算分
                              </Button>
                            )}
                            {isBatchEditable(selectedBatch) && (
                              <Link href={`/admin/evaluations/import?batch=${selectedBatch._id}`}>
                                <Button variant="outline" size="sm">
                                  导入表格
                                </Button>
                              </Link>
                            )}
                            {getBatchUiState(selectedBatch) === 'draft' && (
                              <Button
                                size="sm"
                                disabled={busy}
                                onClick={() => updateBatchStatus(selectedBatch, 'active')}
                              >
                                开始评价
                              </Button>
                            )}
                            {isBatchEditable(selectedBatch) && (
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={busy}
                                onClick={() => updateBatchStatus(selectedBatch, 'completed')}
                              >
                                结束并归档
                              </Button>
                            )}
                            {archived && (
                              <Link href="/admin/evaluations/archives">
                                <Button variant="outline" size="sm">
                                  <Archive className="mr-1 h-3 w-3" />
                                  查看归档
                                </Button>
                              </Link>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {stats ? (
                          <>
                            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                              <div>
                                <div className="text-2xl font-bold text-blue-600">{stats.totalMerchants}</div>
                                <div className="text-sm text-gray-500">名册商户</div>
                              </div>
                              <div>
                                <div className="text-2xl font-bold text-green-600">{stats.evaluatedMerchants}</div>
                                <div className="text-sm text-gray-500">已评价</div>
                              </div>
                              <div>
                                <div className="text-2xl font-bold text-orange-600">{stats.unevaluatedMerchants}</div>
                                <div className="text-sm text-gray-500">未评价</div>
                              </div>
                              <div>
                                <div className="text-2xl font-bold text-purple-600">
                                  {stats.averageScore > 0 ? stats.averageScore.toFixed(1) : '-'}
                                </div>
                                <div className="text-sm text-gray-500">平均分</div>
                              </div>
                              <div>
                                <div className="text-2xl font-bold text-gray-700">{stats.completedMerchants}</div>
                                <div className="text-sm text-gray-500">已完成算分</div>
                              </div>
                            </div>
                            {(stats.zeroScoreMerchants || 0) > 0 && (
                              <div className="text-sm text-amber-700">
                                另有 {stats.zeroScoreMerchants} 家历史空评价（0 分占位），未计入平均分与等级分布
                              </div>
                            )}
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium">完成进度</span>
                                <span className="text-sm text-gray-500">
                                  {Math.round(stats.completionRate)}%
                                </span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                  style={{ width: `${Math.min(stats.completionRate, 100)}%` }}
                                ></div>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm text-gray-600">
                              <div>
                                评分规则：{stats.ruleStatus === 'locked' ? '已锁定' : '未锁定'}
                                {stats.ruleVersion ? `（${stats.ruleVersion}）` : ''}
                                <Link
                                  className="ml-2 text-blue-600 underline"
                                  href={`/admin/evaluations/parameters?year=${selectedBatch.year}&semester=${normalizeSemester(selectedBatch.semester)}&variant=${selectedBatch.isTest ? 'test' : 'formal'}`}
                                >
                                  查看/设置本学期{selectedBatch.isTest ? '测试' : '正式'}规则
                                </Link>
                              </div>
                              <div>开始日期：{selectedBatch.startDate ? new Date(selectedBatch.startDate).toLocaleDateString() : '-'}</div>
                              <div>结束日期：{selectedBatch.endDate ? new Date(selectedBatch.endDate).toLocaleDateString() : '未设置'}</div>
                              {selectedBatch.evaluator && <div>评价员：{selectedBatch.evaluator}</div>}
                              {archived && (
                                <div>归档时间：{selectedBatch.archivedAt ? new Date(selectedBatch.archivedAt).toLocaleString() : '-'}</div>
                              )}
                              {archived && <div>归档商户：{stats.archiveCount} 家</div>}
                            </div>
                            {selectedBatch.description && (
                              <div className="text-sm text-gray-600">说明：{selectedBatch.description}</div>
                            )}
                          </>
                        ) : (
                          <div className="text-sm text-gray-500">暂无统计数据</div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })()}

                {detailNotice && (
                  <Alert className="border-amber-200 bg-amber-50">
                    <AlertDescription className="text-amber-800">
                      {detailNotice}
                      {selectedBatch.stats?.totalMerchants === 0 && (
                        <Link href="/admin/merchants" className="ml-2 underline">
                          前往商户管理
                        </Link>
                      )}
                    </AlertDescription>
                  </Alert>
                )}

                {detailLoading ? (
                  <Card>
                    <CardContent className="py-10 text-center text-gray-500">加载商户评价明细...</CardContent>
                  </Card>
                ) : (
                  <>
                    <Card data-section="evaluated">
                      <CardHeader>
                        <CardTitle className="text-base">已评价商户（{evaluatedMerchants.length}）</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {evaluatedMerchants.length === 0 ? (
                          <p className="text-gray-500 text-center py-4">暂无已评价商户</p>
                        ) : (
                          <div className="space-y-3">
                            {evaluatedMerchants.map((merchant) => {
                              const archived = selectedBatch.status === 'completed' || !!selectedBatch.archivedAt;
                              return (
                                <div key={merchant.merchantNumber} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                                  <div className="flex-1">
                                    <div className="font-medium">
                                      <span className="text-blue-600 font-mono text-sm mr-2">{merchant.merchantNumber}</span>
                                      {merchant.merchantName}
                                    </div>
                                    <div className="text-sm text-gray-500">{merchant.industry}</div>
                                  </div>
                                  <div className="flex items-center space-x-4">
                                    <div className="text-right">
                                      {merchant.status === 'completed' ? (
                                        <>
                                          <div className="font-bold text-green-600">
                                            {merchant.score !== undefined ? `${merchant.score.toFixed(1)}分` : '已完成'}
                                            {merchant.grade ? ` · ${merchant.grade}` : ''}
                                          </div>
                                          <div className="text-xs text-gray-500">{merchant.evaluationDate}</div>
                                        </>
                                      ) : (
                                        <>
                                          <Badge variant="secondary" className="bg-gray-100 text-gray-800">草稿</Badge>
                                          <div className="text-xs text-gray-500">{merchant.evaluationDate}</div>
                                        </>
                                      )}
                                    </div>
                                    {!archived && (
                                      <div className="flex space-x-2">
                                        <Link href={`/admin/evaluations/entry?merchant=${merchant.merchantNumber}&batch=${selectedBatch._id}&mode=edit`}>
                                          <Button size="sm" variant="outline" className="flex items-center">
                                            <EditIcon className="mr-1 h-3 w-3" />
                                            编辑
                                          </Button>
                                        </Link>
                                        <Link href={`/admin/evaluations/score-calculation?merchant=${merchant.merchantNumber}&batchId=${selectedBatch._id}`}>
                                          <Button size="sm" variant="default" className="flex items-center">
                                            <CalculatorIcon className="mr-1 h-3 w-3" />
                                            评价计算
                                          </Button>
                                        </Link>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <Card data-section="unevaluated">
                      <CardHeader>
                        <CardTitle className="text-base">未评价商户（{unevaluatedMerchants.length}）</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {unevaluatedMerchants.length === 0 ? (
                          <p className="text-gray-500 text-center py-4">
                            {detailMerchants.length === 0 ? '该学期暂无商户名册' : '所有商户已完成评价'}
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {unevaluatedMerchants.map((merchant) => {
                              const archived = selectedBatch.status === 'completed' || !!selectedBatch.archivedAt;
                              return (
                                <div key={merchant.merchantNumber} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                                  <div className="flex-1">
                                    <div className="font-medium">
                                      <span className="text-blue-600 font-mono text-sm mr-2">{merchant.merchantNumber}</span>
                                      {merchant.merchantName}
                                    </div>
                                    <div className="text-sm text-gray-500">{merchant.industry}</div>
                                  </div>
                                  <div className="flex items-center space-x-4">
                                    <Badge variant="outline" className="bg-orange-100 text-orange-800">待评价</Badge>
                                    {!archived && selectedBatch.status === 'active' && (
                                      <Link href={`/admin/evaluations/entry?merchant=${merchant.merchantNumber}&batch=${selectedBatch._id}&mode=new`}>
                                        <Button size="sm" className="flex items-center">
                                          <Plus className="mr-1 h-3 w-3" />
                                          开始评价
                                        </Button>
                                      </Link>
                                    )}
                                    {!archived && selectedBatch.status === 'draft' && (
                                      <span className="text-xs text-gray-500">请先开始评价</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
