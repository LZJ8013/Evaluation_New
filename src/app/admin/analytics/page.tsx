'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AdminNav from '@/components/admin-nav';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { TrendingUp, TrendingDown, BarChart3, PieChart, Users, Building } from 'lucide-react';

interface AnalyticsData {
  overview: {
    totalMerchants: number;
    totalEvaluations: number;
    averageScore: number;
    completionRate: number;
    monthlyGrowth: number;
  };
  scoreDistribution: {
    range: string;
    count: number;
    percentage: number;
  }[];
  industryAnalysis: {
    industry: string;
    merchantCount: number;
    averageScore: number;
    evaluationCount: number;
  }[];
  timeSeriesData: {
    date: string;
    evaluations: number;
    averageScore: number;
  }[];
  topPerformers: {
    merchantName: string;
    score: number;
    industry: string;
    evaluationDate: string;
  }[];
  improvementNeeded: {
    merchantName: string;
    score: number;
    industry: string;
    issues: string[];
  }[];
}

export default function AnalyticsPage() {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedBatchKey, setSelectedBatchKey] = useState('');
  const [periods, setPeriods] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAnalyticsData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAnalyticsData = async (batchKey?: string) => {
    setLoading(true);
    setError('');
    try {
      const [year, semester] = (batchKey || '').split('-');
      const url = batchKey
        ? `/api/dashboard?year=${encodeURIComponent(year)}&semester=${encodeURIComponent(semester)}`
        : '/api/dashboard';
      const res = await fetch(url, { cache: 'no-store' });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || '获取分析数据失败');
      const data = json.data;
      const detail = data.selected;
      const prev = data.previous;
      const evaluated = detail.evaluated || 0;
      const totalMerchants = detail.totalMerchants || evaluated;
      const growth = prev && prev.avgScore
        ? Number((((detail.avgScore - prev.avgScore) / prev.avgScore) * 100).toFixed(1))
        : 0;

      const mapped: AnalyticsData = {
        overview: {
          totalMerchants,
          totalEvaluations: evaluated,
          averageScore: detail.avgScore,
          completionRate: totalMerchants ? Number(((evaluated / totalMerchants) * 100).toFixed(1)) : 0,
          monthlyGrowth: growth,
        },
        scoreDistribution: (detail.ranges || []).map((r: any) => ({
          range: r.range,
          count: r.count,
          percentage: evaluated ? Number(((r.count / evaluated) * 100).toFixed(1)) : 0,
        })),
        industryAnalysis: (detail.categories || []).map((c: any) => ({
          industry: c.name,
          merchantCount: c.count,
          averageScore: c.avgScore,
          evaluationCount: c.count,
        })),
        timeSeriesData: (data.periods || []).map((p: any) => ({
          date: p.shortName,
          evaluations: p.evaluated,
          averageScore: p.avgScore,
        })),
        topPerformers: (detail.topMerchants || []).slice(0, 5).map((m: any) => ({
          merchantName: m.name,
          score: m.score,
          industry: m.category,
          evaluationDate: detail.shortName,
        })),
        improvementNeeded: (detail.bottomMerchants || []).slice(0, 5).map((m: any) => ({
          merchantName: m.name,
          score: m.score,
          industry: m.category,
          issues: m.score === 0 ? ['0分商户'] : ['待提升'],
        })),
      };

      setAnalyticsData(mapped);
      setPeriods(data.periods || []);
      setSelectedBatchKey(detail.key || data.latestKey || '');
    } catch (e) {
      console.error('获取分析数据失败:', e);
      setError(e instanceof Error ? e.message : '获取分析数据失败');
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 80) return 'text-blue-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 90) return 'bg-green-100';
    if (score >= 80) return 'bg-blue-100';
    if (score >= 70) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">数据分析</h1>
          <div className="flex gap-4">
            <Select
              value={selectedBatchKey}
              onValueChange={(value) => {
                setSelectedBatchKey(value);
                fetchAnalyticsData(value);
              }}
            >
              <SelectTrigger className="w-44">
                <SelectValue placeholder="选择评价批次" />
              </SelectTrigger>
              <SelectContent className="bg-white border border-gray-200 shadow-lg">
                {periods.map((p: any) => (
                  <SelectItem key={p.key} value={p.key}>{p.shortName}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button onClick={() => fetchAnalyticsData(selectedBatchKey)} disabled={loading}>
              {loading ? '分析中...' : '刷新数据'}
            </Button>
          </div>
        </div>

        {error && !loading && (
          <div className="mb-4 p-3 rounded bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
            <Button variant="outline" size="sm" className="ml-3" onClick={() => fetchAnalyticsData(selectedBatchKey)}>
              重试
            </Button>
          </div>
        )}

        {loading && (
          <div className="text-center py-8">
            <div className="inline-flex items-center gap-2">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
              <p className="text-gray-500">正在分析数据...</p>
            </div>
          </div>
        )}

        {analyticsData && !loading && (
          <>
            {/* 概览指标 */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                    <Building className="h-4 w-4" />
                    商户总数
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">{analyticsData.overview.totalMerchants}</div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    评价总数
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{analyticsData.overview.totalEvaluations}</div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">平均分数</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-600">{analyticsData.overview.averageScore}</div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">完成率</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">{analyticsData.overview.completionRate}%</div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    较上批次
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${analyticsData.overview.monthlyGrowth >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {analyticsData.overview.monthlyGrowth >= 0 ? '+' : ''}{analyticsData.overview.monthlyGrowth}%
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* 分数分布 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-blue-600 flex items-center gap-2">
                    <PieChart className="h-5 w-5" />
                    分数分布
                  </CardTitle>
                  <CardDescription>各分数段的商户数量分布</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analyticsData.scoreDistribution.map((item, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-4 h-4 rounded ${getScoreBgColor(parseInt(item.range.split('-')[0]))}`}></div>
                          <span className="font-medium">{item.range}分</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-600">{item.count}个</span>
                          <span className="text-sm font-medium">{item.percentage}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* 行业分析 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-blue-600">行业分析</CardTitle>
                  <CardDescription>各行业的评价情况对比</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analyticsData.industryAnalysis.map((item, index) => (
                      <div key={index} className="p-3 bg-gray-50 rounded-lg">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-medium">{item.industry}</span>
                          <span className={`font-bold ${getScoreColor(item.averageScore)}`}>
                            {item.averageScore}分
                          </span>
                        </div>
                        <div className="flex justify-between text-sm text-gray-600">
                          <span>商户: {item.merchantCount}个</span>
                          <span>评价: {item.evaluationCount}次</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 优秀表现者 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-green-600 flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    优秀表现者
                  </CardTitle>
                  <CardDescription>评分最高的商户</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analyticsData.topPerformers.map((merchant, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                        <div>
                          <div className="font-medium">{merchant.merchantName}</div>
                          <div className="text-sm text-gray-600">{merchant.industry}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-green-600">{merchant.score}分</div>
                          <div className="text-xs text-gray-500">{merchant.evaluationDate}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* 需要改进 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-red-600 flex items-center gap-2">
                    <TrendingDown className="h-5 w-5" />
                    需要改进
                  </CardTitle>
                  <CardDescription>评分较低需要关注的商户</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analyticsData.improvementNeeded.map((merchant, index) => (
                      <div key={index} className="p-3 bg-red-50 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <div className="font-medium">{merchant.merchantName}</div>
                            <div className="text-sm text-gray-600">{merchant.industry}</div>
                          </div>
                          <div className="font-bold text-red-600">{merchant.score}分</div>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {merchant.issues.map((issue, issueIndex) => (
                            <span key={issueIndex} className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded">
                              {issue}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
}