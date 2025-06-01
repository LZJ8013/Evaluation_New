'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { PlusIcon, ArrowLeftIcon, CalendarIcon, BarChartIcon, FileTextIcon, CheckIcon, ClockIcon, DownloadIcon } from '@radix-ui/react-icons';
import { Plus, Upload, Edit as EditIcon, Calculator as CalculatorIcon } from 'lucide-react';
import { EvaluationBatch } from '@/models/evaluation';

import AdminNav from '@/components/admin-nav';

interface BatchStats {
  totalMerchants: number;
  evaluatedMerchants: number;
  unevaluatedMerchants: number;
  averageScore: number;
  completionRate: number;
}

interface MerchantEvaluation {
  merchantNumber: string;
  merchantName: string;
  industry: string;
  score?: number;
  evaluationDate?: string;
  status: 'completed' | 'draft' | 'pending';
  entryId?: string; // 添加 entryId 字段用于关联
}

export default function AdminEvaluationsPage() {
  const [batches, setBatches] = useState<EvaluationBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBatch, setSelectedBatch] = useState<string | null>(null);
  const [batchStats, setBatchStats] = useState<BatchStats | null>(null);
  const [merchantEvaluations, setMerchantEvaluations] = useState<MerchantEvaluation[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('batches');
  const [batchStatsMap, setBatchStatsMap] = useState<Map<string, BatchStats>>(new Map());
  const router = useRouter();

  useEffect(() => {
    fetchBatches();
  }, []);

  useEffect(() => {
    if (selectedBatch) {
      fetchBatchStats(selectedBatch);
      fetchMerchantEvaluations(selectedBatch);
    }
  }, [selectedBatch]);

  async function fetchBatches() {
    try {
      setLoading(true);
      const response = await fetch('/api/evaluations/batches');
      
      if (!response.ok) {
        throw new Error('获取评价批次失败');
      }
      
      const data = await response.json();
      const batchList = data.data || data || [];
      setBatches(batchList);
      
      // 为每个批次获取统计数据
      const statsMap = new Map<string, BatchStats>();
      for (const batch of batchList) {
        if (batch._id) {
          const stats = await fetchBatchStatsData(batch._id.toString());
          if (stats) {
            statsMap.set(batch._id.toString(), stats);
          }
        }
      }
      setBatchStatsMap(statsMap);
    } catch (error) {
      console.error('获取评价批次失败:', error);
      setError(error instanceof Error ? error.message : '获取评价批次失败');
    } finally {
      setLoading(false);
    }
  }

  async function fetchBatchStatsData(batchId: string): Promise<BatchStats | null> {
    try {
      // 获取所有商户数量
      const merchantsResponse = await fetch('/api/merchants');
      const allMerchants = await merchantsResponse.json();
      
      // 获取该批次的评价录入数据
      const entriesResponse = await fetch(`/api/evaluations/entries?batchId=${batchId}`);
      const entriesResult = await entriesResponse.json();
      const entries = entriesResult.data?.entries || [];
      
      // 统计已评价的商户（根据商户编号去重）- 录入过的都算已评价
      const evaluatedMerchantNumbers = new Set(entries.map((entry: any) => entry.merchantNumber));
      const evaluatedCount = evaluatedMerchantNumbers.size;
      const totalCount = allMerchants.data?.length || 0;
      const unevaluatedCount = totalCount - evaluatedCount;
      
      // 计算平均分（基于已完成的评价）
      const completedEntries = entries.filter((entry: any) => entry.status === 'completed');
      const averageScore = completedEntries.length > 0 
        ? completedEntries.reduce((sum: number, entry: any) => sum + (entry.finalScore || 0), 0) / completedEntries.length
        : 0;
      
      const completionRate = totalCount > 0 ? (evaluatedCount / totalCount) * 100 : 0;
      
      return {
        totalMerchants: totalCount,
        evaluatedMerchants: evaluatedCount,
        unevaluatedMerchants: unevaluatedCount,
        averageScore,
        completionRate
      };
    } catch (error) {
      console.error('获取批次统计失败:', error);
      return null;
    }
  }

  async function fetchBatchStats(batchId: string) {
    try {
      setStatsLoading(true);
      
      // 获取所有商户数量
      const merchantsResponse = await fetch('/api/merchants');
      const allMerchants = await merchantsResponse.json();
      
      // 获取该批次的评价录入数据
      const entriesResponse = await fetch(`/api/evaluations/entries?batchId=${batchId}`);
      const entriesResult = await entriesResponse.json();
      const entries = entriesResult.data?.entries || [];
      
      // 统计已评价的商户（根据商户编号去重）- 录入过的都算已评价
      const evaluatedMerchantNumbers = new Set(entries.map((entry: any) => entry.merchantNumber));
      const evaluatedCount = evaluatedMerchantNumbers.size;
      const totalCount = allMerchants.data?.length || 0;
      const unevaluatedCount = totalCount - evaluatedCount;
      
      // 计算平均分（基于已完成的评价）
      const completedEntries = entries.filter((entry: any) => entry.status === 'completed');
      const averageScore = completedEntries.length > 0 
        ? completedEntries.reduce((sum: number, entry: any) => sum + (entry.finalScore || 0), 0) / completedEntries.length
        : 0;
      
      const completionRate = totalCount > 0 ? (evaluatedCount / totalCount) * 100 : 0;
      
      const stats: BatchStats = {
        totalMerchants: totalCount,
        evaluatedMerchants: evaluatedCount,
        unevaluatedMerchants: unevaluatedCount,
        averageScore,
        completionRate
      };
      
      setBatchStats(stats);
    } catch (error) {
      console.error('获取批次统计失败:', error);
    } finally {
      setStatsLoading(false);
    }
  }

  async function fetchMerchantEvaluations(batchId: string) {
    try {
      // 获取所有商户
      const merchantsResponse = await fetch('/api/merchants');
      const allMerchants = await merchantsResponse.json();
      
      // 获取该批次的评价录入数据
      const entriesResponse = await fetch(`/api/evaluations/entries?batchId=${batchId}`);
      const entriesResult = await entriesResponse.json();
      const entries = entriesResult.data?.entries || [];
      
      console.log('=== 评价管理页面 - 数据关联调试信息 ===');
      console.log('批次ID:', batchId);
      console.log('评价条目API响应:', entriesResult);
      console.log('评价条目数组:', entries);
      console.log('评价条目数量:', entries.length);
      
      // 创建已评价商户的映射（以商户编号为键）- 录入过的都算已评价
      const evaluatedMap = new Map();
      entries.forEach((entry: any, index: number) => {
        console.log(`评价条目 ${index + 1}:`, {
          entryId: entry.entryId,
          merchantNumber: entry.merchantNumber,
          status: entry.status,
          finalScore: entry.finalScore
        });
        
        evaluatedMap.set(entry.merchantNumber, {
          score: entry.finalScore,
          evaluationDate: entry.entryInfo?.entryDate ? new Date(entry.entryInfo.entryDate).toLocaleDateString() : '',
          // 简化状态：有最终得分为完成，否则为草稿
          status: entry.finalScore !== undefined && entry.finalScore !== null ? 'completed' : 'draft',
          entryId: entry.entryId // 添加 entryId 用于关联
        });
      });
      
      console.log('evaluatedMap 映射结果:', Array.from(evaluatedMap.entries()));
      
      // 构建商户评价列表（包含所有商户）
      const merchantEvaluations: MerchantEvaluation[] = (allMerchants.data || [])
        .map((merchant: any) => {
          const evaluation = evaluatedMap.get(merchant.merchantNumber);
          if (evaluation) {
            // 有评价数据的商户
            return {
              merchantNumber: merchant.merchantNumber,
              merchantName: merchant.name,
              industry: merchant.primaryCategory,
              score: evaluation.score,
              evaluationDate: evaluation.evaluationDate,
              status: evaluation.status,
              entryId: evaluation.entryId
            };
          } else {
            // 未评价的商户
            return {
              merchantNumber: merchant.merchantNumber,
              merchantName: merchant.name,
              industry: merchant.primaryCategory,
              score: undefined,
              evaluationDate: '',
              status: 'pending' as const,
              entryId: undefined
            };
          }
        }) as MerchantEvaluation[];
      
      setMerchantEvaluations(merchantEvaluations);
    } catch (error) {
      console.error('获取商户评价列表失败:', error);
    }
  }

  async function generateReport(batchId: string, format: 'pdf' | 'csv') {
    try {
      // 模拟生成报告
      alert(`正在生成${format.toUpperCase()}格式的评价报告...`);
      
      // 这里可以调用实际的报告生成API
      // const response = await fetch(`/api/evaluations/batches/${batchId}/report?format=${format}`);
      // if (response.ok) {
      //   const blob = await response.blob();
      //   const url = window.URL.createObjectURL(blob);
      //   const a = document.createElement('a');
      //   a.href = url;
      //   a.download = `evaluation-report-${batchId}.${format}`;
      //   a.click();
      // }
    } catch (error) {
      console.error('生成报告失败:', error);
      alert('生成报告失败');
    }
  }

  async function deleteBatch(id: string, name: string) {
    if (!confirm(`确定要删除评价批次 "${name}" 吗？此操作不可恢复。`)) {
      return;
    }

    try {
      const response = await fetch(`/api/evaluations/batches/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '删除失败');
      }

      // 刷新列表
      fetchBatches();
      if (selectedBatch === id) {
        setSelectedBatch(null);
        setBatchStats(null);
        setMerchantEvaluations([]);
      }
    } catch (error) {
      console.error('删除评价批次失败:', error);
      alert(error instanceof Error ? error.message : '删除失败');
    }
  }

  // 状态标签颜色
  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      active: 'bg-green-100 text-green-800',
      completed: 'bg-blue-100 text-blue-800',
      draft: 'bg-gray-100 text-gray-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  // 状态文本
  const getStatusText = (status: string) => {
    const text: Record<string, string> = {
      active: '进行中',
      completed: '已完成',
      draft: '草稿'
    };
    return text[status] || '未知状态';
  };

  // 学期文本
  const getSemesterText = (semester: string) => {
    return semester === 'spring' ? '春季学期' : '秋季学期';
  };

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
          <div className="flex items-center justify-center h-64">
            <p className="text-red-500">错误：{error}</p>
          </div>
        </div>
      </>
    );
  }

  // 过滤已评价和未评价商户
  const evaluatedMerchants = merchantEvaluations.filter(merchant => 
    merchant.status === 'completed' || merchant.status === 'draft'
  )
  const unevaluatedMerchants = merchantEvaluations.filter(merchant => 
    merchant.status === 'pending'
  )
  const totalMerchants = evaluatedMerchants.length + unevaluatedMerchants.length

  return (
    <>
      <AdminNav />
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">评价批次管理</h1>
            <p className="text-muted-foreground">
              管理评价批次，查看评价进度和生成报告
            </p>
          </div>
          <div className="flex space-x-2">
            <Link href="/admin/evaluations/import">
              <Button variant="outline">
                <Upload className="mr-2 h-4 w-4" />
                数据导入
              </Button>
            </Link>
            <Link href="/admin/evaluations/entry">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                新建评价
              </Button>
            </Link>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="batches">批次列表</TabsTrigger>
            <TabsTrigger value="details" disabled={!selectedBatch}>批次详情</TabsTrigger>
          </TabsList>
          
          <TabsContent value="batches" className="space-y-6">
            {batches.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <CalendarIcon className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">暂无评价批次</h3>
                  <p className="text-gray-500 mb-4">开始创建第一个评价批次</p>
                  <Link href="/admin/evaluations/batches/new">
                    <Button>
                      <PlusIcon className="mr-2 h-4 w-4" />
                      新建批次
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {batches.map((batch) => (
                  <Card 
                    key={batch._id?.toString()} 
                    className={`hover:shadow-lg transition-shadow cursor-pointer ${
                      selectedBatch === batch._id?.toString() ? 'ring-2 ring-blue-500' : ''
                    }`}
                    onClick={() => window.location.href = `/admin/reports?batchId=${batch._id}`}
                  >
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{batch.name}</CardTitle>
                        <Badge className={getStatusColor(batch.status)}>
                          {getStatusText(batch.status)}
                        </Badge>
                      </div>
                      <CardDescription>
                        {batch.year}年 {getSemesterText(batch.semester)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 text-sm text-gray-600">
                        <div className="flex items-center">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          开始时间: {new Date(batch.startDate).toLocaleDateString()}
                        </div>
                        {batch.endDate && (
                          <div className="flex items-center">
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            结束时间: {new Date(batch.endDate).toLocaleDateString()}
                          </div>
                        )}
                        {batch.description && (
                          <div className="mt-2">
                            <p className="text-gray-700">{batch.description}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                    <CardFooter className="flex justify-between">
                      <div className="flex space-x-2">
                        <Button 
                          variant="outline" 
                          size="default" 
                          className="px-4 py-2 min-w-[100px] text-sm font-medium"
                          onClick={(e) => {
                            e.stopPropagation();
                            // 切换到详情标签页并滚动到已评价商户列表
                             setSelectedBatch(batch._id?.toString() || null);
                             setActiveTab('details');
                             setTimeout(() => {
                               const element = document.querySelector('[data-section="evaluated"]');
                               element?.scrollIntoView({ behavior: 'smooth' });
                             }, 200);
                          }}
                        >
                          <CheckIcon className="mr-1 h-3 w-3" />
                          已评价 ({batchStatsMap.get(batch._id?.toString() || '')?.evaluatedMerchants || '..'})
                        </Button>
                        <Button 
                          variant="outline" 
                          size="default" 
                          className="px-4 py-2 min-w-[100px] text-sm font-medium"
                          onClick={(e) => {
                            e.stopPropagation();
                            // 切换到详情标签页并滚动到未评价商户列表
                             setSelectedBatch(batch._id?.toString() || null);
                             setActiveTab('details');
                             setTimeout(() => {
                               const element = document.querySelector('[data-section="unevaluated"]');
                               element?.scrollIntoView({ behavior: 'smooth' });
                             }, 200);
                          }}
                        >
                          <ClockIcon className="mr-1 h-3 w-3" />
                          未评价 ({batchStatsMap.get(batch._id?.toString() || '')?.unevaluatedMerchants || '..'})
                        </Button>
                      </div>
                      <div className="flex space-x-2">
                        <Link href={`/admin/evaluations/batches/${batch._id}/edit`}>
                          <Button variant="outline" size="sm" onClick={(e) => e.stopPropagation()}>
                            编辑
                          </Button>
                        </Link>
                      </div>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="details" className="space-y-6">
            {selectedBatch && (
              <>
                {/* 批次统计概览 */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <BarChartIcon className="mr-2 h-5 w-5" />
                      批次统计概览
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {statsLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                        <p className="ml-4">加载统计数据...</p>
                      </div>
                    ) : batchStats ? (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">{batchStats.totalMerchants}</div>
                          <div className="text-sm text-gray-500">总商户数</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{batchStats.evaluatedMerchants}</div>
                          <div className="text-sm text-gray-500">已评价</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-orange-600">{batchStats.unevaluatedMerchants}</div>
                          <div className="text-sm text-gray-500">未评价</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-purple-600">{batchStats.averageScore.toFixed(1)}</div>
                          <div className="text-sm text-gray-500">平均分</div>
                        </div>
                        <div className="col-span-2 md:col-span-4 mt-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">完成进度</span>
                            <span className="text-sm text-gray-500">
                              {batchStats.totalMerchants > 0 ? Math.round((batchStats.evaluatedMerchants / batchStats.totalMerchants) * 100) : 0}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                              style={{ 
                                width: `${batchStats.totalMerchants > 0 ? (batchStats.evaluatedMerchants / batchStats.totalMerchants) * 100 : 0}%` 
                              }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>

                {/* 报告生成 */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <FileTextIcon className="mr-2 h-5 w-5" />
                      评价报告
                    </CardTitle>
                    <CardDescription>
                      生成本批次的详细评价报告
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex space-x-4">
                      <Button 
                        onClick={() => generateReport(selectedBatch, 'pdf')}
                        className="flex items-center"
                      >
                        <DownloadIcon className="mr-2 h-4 w-4" />
                        生成PDF报告
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={() => generateReport(selectedBatch, 'csv')}
                        className="flex items-center"
                      >
                        <DownloadIcon className="mr-2 h-4 w-4" />
                        生成CSV报告
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* 已评价商户列表 */}
                <Card data-section="evaluated">
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <CheckIcon className="mr-2 h-5 w-5 text-green-600" />
                      已评价商户 ({evaluatedMerchants.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {evaluatedMerchants.length === 0 ? (
                      <p className="text-gray-500 text-center py-4">暂无已评价商户</p>
                    ) : (
                      <div className="space-y-3">
                        {evaluatedMerchants.map((merchant) => (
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
                                    <div className="font-bold text-green-600">{merchant.score?.toFixed(1)}分</div>
                                    <div className="text-xs text-gray-500">{merchant.evaluationDate}</div>
                                  </>
                                ) : (
                                  <>
                                    <Badge variant="secondary" className="bg-gray-100 text-gray-800">草稿</Badge>
                                    <div className="text-xs text-gray-500">{merchant.evaluationDate}</div>
                                  </>
                                )}
                              </div>

                              <div className="flex space-x-2">
                                <Link href={`/admin/evaluations/entry?merchant=${merchant.merchantNumber}&batch=${selectedBatch}&mode=edit`}>
                                  <Button size="sm" variant="outline" className="flex items-center">
                                    <EditIcon className="mr-1 h-3 w-3" />
                                    编辑
                                  </Button>
                                </Link>
                                <Link href={`/admin/evaluations/score-calculation?merchant=${merchant.merchantNumber}&batch=${selectedBatch}`}>
                                  <Button size="sm" variant="default" className="flex items-center">
                                    <CalculatorIcon className="mr-1 h-3 w-3" />
                                    评价计算
                                  </Button>
                                </Link>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* 未评价商户列表 */}
                <Card data-section="unevaluated">
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <ClockIcon className="mr-2 h-5 w-5 text-orange-600" />
                      未评价商户 ({unevaluatedMerchants.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {unevaluatedMerchants.length === 0 ? (
                      <p className="text-gray-500 text-center py-4">所有商户已完成评价</p>
                    ) : (
                      <div className="space-y-3">
                        {unevaluatedMerchants.map((merchant) => (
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
                              <div className="flex space-x-2">
                                <Link href={`/admin/evaluations/entry?merchant=${merchant.merchantNumber}&batch=${selectedBatch}&mode=new`}>
                                  <Button size="sm" className="flex items-center">
                                    <PlusIcon className="mr-1 h-3 w-3" />
                                    开始评价
                                  </Button>
                                </Link>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}