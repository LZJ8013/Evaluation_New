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
import { Plus, Upload } from 'lucide-react';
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
  merchantId: string;
  merchantName: string;
  industry: string;
  score?: number;
  evaluationDate?: string;
  status: 'completed' | 'pending';
}

export default function AdminEvaluationsPage() {
  const [batches, setBatches] = useState<EvaluationBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBatch, setSelectedBatch] = useState<string | null>(null);
  const [batchStats, setBatchStats] = useState<BatchStats | null>(null);
  const [merchantEvaluations, setMerchantEvaluations] = useState<MerchantEvaluation[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);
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
      setBatches(data);
    } catch (error) {
      console.error('获取评价批次失败:', error);
      setError(error instanceof Error ? error.message : '获取评价批次失败');
    } finally {
      setLoading(false);
    }
  }

  async function fetchBatchStats(batchId: string) {
    try {
      setStatsLoading(true);
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // 模拟统计数据
      const mockStats: BatchStats = {
        totalMerchants: 45,
        evaluatedMerchants: 32,
        unevaluatedMerchants: 13,
        averageScore: 82.5,
        completionRate: 71.1
      };
      
      setBatchStats(mockStats);
    } catch (error) {
      console.error('获取批次统计失败:', error);
    } finally {
      setStatsLoading(false);
    }
  }

  async function fetchMerchantEvaluations(batchId: string) {
    try {
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 600));
      
      // 模拟商户评价数据
      const mockEvaluations: MerchantEvaluation[] = [
        { merchantId: '1', merchantName: '金鼎轩酒楼', industry: '餐饮服务', score: 95.8, evaluationDate: '2024-01-15', status: 'completed' },
        { merchantId: '2', merchantName: '华联超市', industry: '零售商业', score: 88.2, evaluationDate: '2024-01-14', status: 'completed' },
        { merchantId: '3', merchantName: '如家酒店', industry: '住宿服务', status: 'pending' },
        { merchantId: '4', merchantName: '美发沙龙', industry: '生活服务', score: 92.5, evaluationDate: '2024-01-12', status: 'completed' },
        { merchantId: '5', merchantName: '咖啡厅', industry: '餐饮服务', status: 'pending' },
      ];
      
      setMerchantEvaluations(mockEvaluations);
    } catch (error) {
      console.error('获取商户评价列表失败:', error);
    }
  }

  async function generateReport(batchId: string, format: 'pdf' | 'excel') {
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

  const evaluatedMerchants = merchantEvaluations.filter(m => m.status === 'completed');
  const unevaluatedMerchants = merchantEvaluations.filter(m => m.status === 'pending');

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

        <Tabs defaultValue="batches" className="w-full">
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
                    onClick={() => setSelectedBatch(batch._id?.toString() || null)}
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
                        <Link href={`/admin/evaluations/batches/${batch._id}/evaluated`}>
                          <Button variant="outline" size="sm" onClick={(e) => e.stopPropagation()}>
                            <BarChartIcon className="mr-1 h-3 w-3" />
                            已评价 ({evaluatedMerchants.length})
                          </Button>
                        </Link>
                        <Link href={`/admin/evaluations/batches/${batch._id}/unevaluated`}>
                          <Button variant="outline" size="sm" onClick={(e) => e.stopPropagation()}>
                            未评价 ({unevaluatedMerchants.length})
                          </Button>
                        </Link>
                      </div>
                      <div className="flex space-x-2">
                        <Link href={`/admin/reports?batchId=${batch._id}`}>
                          <Button variant="outline" size="sm" onClick={(e) => e.stopPropagation()}>
                            <FileTextIcon className="mr-1 h-3 w-3" />
                            报告
                          </Button>
                        </Link>
                        <Link href={`/admin/evaluations/batches/${batch._id}/edit`}>
                          <Button variant="outline" size="sm" onClick={(e) => e.stopPropagation()}>
                            编辑
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteBatch(batch._id!.toString(), batch.name);
                          }}
                        >
                          删除
                        </Button>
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
                            <span className="text-sm text-gray-500">{batchStats.completionRate.toFixed(1)}%</span>
                          </div>
                          <Progress value={batchStats.completionRate} className="w-full" />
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
                        onClick={() => generateReport(selectedBatch, 'excel')}
                        className="flex items-center"
                      >
                        <DownloadIcon className="mr-2 h-4 w-4" />
                        生成Excel报告
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* 已评价商户列表 */}
                <Card>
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
                          <div key={merchant.merchantId} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                            <div>
                              <div className="font-medium">{merchant.merchantName}</div>
                              <div className="text-sm text-gray-500">{merchant.industry}</div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-green-600">{merchant.score?.toFixed(1)}分</div>
                              <div className="text-xs text-gray-500">{merchant.evaluationDate}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* 未评价商户列表 */}
                <Card>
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
                          <div key={merchant.merchantId} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                            <div>
                              <div className="font-medium">{merchant.merchantName}</div>
                              <div className="text-sm text-gray-500">{merchant.industry}</div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Badge variant="outline">未评价</Badge>
                              <Link href={`/admin/evaluations/entry?merchant=${merchant.merchantId}&batch=${selectedBatch}`}>
                                <Button size="sm" variant="default">
                                  开始评价
                                </Button>
                              </Link>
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