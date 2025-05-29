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
  const [timeRange, setTimeRange] = useState('last30days');
  const [selectedIndustry, setSelectedIndustry] = useState('all');

  useEffect(() => {
    fetchAnalyticsData();
  }, [timeRange, selectedIndustry]);

  const fetchAnalyticsData = async () => {
    setLoading(true);
    try {
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // 模拟分析数据
      const mockData: AnalyticsData = {
        overview: {
          totalMerchants: 156,
          totalEvaluations: 324,
          averageScore: 82.5,
          completionRate: 87.2,
          monthlyGrowth: 12.5
        },
        scoreDistribution: [
          { range: '90-100', count: 45, percentage: 13.9 },
          { range: '80-89', count: 89, percentage: 27.5 },
          { range: '70-79', count: 112, percentage: 34.6 },
          { range: '60-69', count: 56, percentage: 17.3 },
          { range: '50-59', count: 18, percentage: 5.6 },
          { range: '0-49', count: 4, percentage: 1.2 }
        ],
        industryAnalysis: [
          { industry: '餐饮服务', merchantCount: 45, averageScore: 84.2, evaluationCount: 89 },
          { industry: '零售商业', merchantCount: 38, averageScore: 81.7, evaluationCount: 76 },
          { industry: '住宿服务', merchantCount: 28, averageScore: 83.5, evaluationCount: 56 },
          { industry: '生活服务', merchantCount: 32, averageScore: 80.9, evaluationCount: 64 },
          { industry: '其他', merchantCount: 13, averageScore: 79.3, evaluationCount: 39 }
        ],
        timeSeriesData: [
          { date: '2024-01-01', evaluations: 28, averageScore: 81.2 },
          { date: '2024-01-08', evaluations: 32, averageScore: 82.1 },
          { date: '2024-01-15', evaluations: 35, averageScore: 83.4 },
          { date: '2024-01-22', evaluations: 41, averageScore: 82.8 },
          { date: '2024-01-29', evaluations: 38, averageScore: 84.2 }
        ],
        topPerformers: [
          { merchantName: '金鼎轩酒楼', score: 95.8, industry: '餐饮服务', evaluationDate: '2024-01-15' },
          { merchantName: '华联超市', score: 94.2, industry: '零售商业', evaluationDate: '2024-01-14' },
          { merchantName: '如家酒店', score: 93.7, industry: '住宿服务', evaluationDate: '2024-01-13' },
          { merchantName: '美发沙龙', score: 92.5, industry: '生活服务', evaluationDate: '2024-01-12' },
          { merchantName: '咖啡厅', score: 91.8, industry: '餐饮服务', evaluationDate: '2024-01-11' }
        ],
        improvementNeeded: [
          { 
            merchantName: '小食店', 
            score: 58.3, 
            industry: '餐饮服务', 
            issues: ['卫生条件', '服务态度', '设施维护'] 
          },
          { 
            merchantName: '便利店', 
            score: 62.1, 
            industry: '零售商业', 
            issues: ['商品质量', '环境整洁'] 
          },
          { 
            merchantName: '小旅馆', 
            score: 65.4, 
            industry: '住宿服务', 
            issues: ['设施老化', '服务质量'] 
          }
        ]
      };
      
      setAnalyticsData(mockData);
    } catch (error) {
      console.error('获取分析数据失败:', error);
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
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="选择时间范围" />
              </SelectTrigger>
              <SelectContent className="bg-white border border-gray-200 shadow-lg">
                <SelectItem value="last7days">最近7天</SelectItem>
                <SelectItem value="last30days">最近30天</SelectItem>
                <SelectItem value="last3months">最近3个月</SelectItem>
                <SelectItem value="last6months">最近6个月</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={selectedIndustry} onValueChange={setSelectedIndustry}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="选择行业" />
              </SelectTrigger>
              <SelectContent className="bg-white border border-gray-200 shadow-lg">
                <SelectItem value="all">全部行业</SelectItem>
                <SelectItem value="餐饮服务">餐饮服务</SelectItem>
                <SelectItem value="零售商业">零售商业</SelectItem>
                <SelectItem value="住宿服务">住宿服务</SelectItem>
                <SelectItem value="生活服务">生活服务</SelectItem>
              </SelectContent>
            </Select>
            
            <Button onClick={fetchAnalyticsData} disabled={loading}>
              {loading ? '分析中...' : '刷新数据'}
            </Button>
          </div>
        </div>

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
                    月度增长
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-emerald-600">+{analyticsData.overview.monthlyGrowth}%</div>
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