'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AdminNav from '@/components/admin-nav';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface ReportData {
  totalMerchants: number;
  totalEvaluations: number;
  averageScore: number;
  gradeDistribution: {
    excellent: number;
    good: number;
    average: number;
    poor: number;
  };
  monthlyTrend: {
    month: string;
    evaluations: number;
    averageScore: number;
  }[];
}

export default function ReportsPage() {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('last30days');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchReportData();
  }, [dateRange]);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // 模拟数据
      const mockData: ReportData = {
        totalMerchants: 156,
        totalEvaluations: 324,
        averageScore: 82.5,
        gradeDistribution: {
          excellent: 45,
          good: 89,
          average: 67,
          poor: 23
        },
        monthlyTrend: [
          { month: '2024-01', evaluations: 28, averageScore: 81.2 },
          { month: '2024-02', evaluations: 32, averageScore: 82.1 },
          { month: '2024-03', evaluations: 35, averageScore: 83.4 },
          { month: '2024-04', evaluations: 41, averageScore: 82.8 },
          { month: '2024-05', evaluations: 38, averageScore: 84.2 },
          { month: '2024-06', evaluations: 42, averageScore: 82.5 }
        ]
      };
      
      setReportData(mockData);
    } catch (error) {
      console.error('获取报告数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = (format: 'pdf' | 'excel') => {
    // 这里可以添加导出报告的逻辑
    alert(`正在导出 ${format.toUpperCase()} 格式的报告...`);
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'excellent': return 'bg-green-100 text-green-800';
      case 'good': return 'bg-blue-100 text-blue-800';
      case 'average': return 'bg-yellow-100 text-yellow-800';
      case 'poor': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getGradeName = (grade: string) => {
    switch (grade) {
      case 'excellent': return '优秀';
      case 'good': return '良好';
      case 'average': return '一般';
      case 'poor': return '较差';
      default: return '未知';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">评价报告</h1>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => handleExportReport('excel')}
            >
              导出Excel
            </Button>
            <Button 
              onClick={() => handleExportReport('pdf')}
              className="bg-blue-500 hover:bg-blue-600"
            >
              导出PDF
            </Button>
          </div>
        </div>

        {/* 筛选条件 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-blue-600">报告筛选</CardTitle>
            <CardDescription>选择报告的时间范围和条件</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="dateRange">时间范围</Label>
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger>
                    <SelectValue placeholder="选择时间范围" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-gray-200 shadow-lg">
                    <SelectItem value="last7days">最近7天</SelectItem>
                    <SelectItem value="last30days">最近30天</SelectItem>
                    <SelectItem value="last3months">最近3个月</SelectItem>
                    <SelectItem value="last6months">最近6个月</SelectItem>
                    <SelectItem value="lastyear">最近1年</SelectItem>
                    <SelectItem value="custom">自定义</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {dateRange === 'custom' && (
                <>
                  <div>
                    <Label htmlFor="startDate">开始日期</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="endDate">结束日期</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                </>
              )}
              <div className="flex items-end">
                <Button onClick={fetchReportData} disabled={loading}>
                  {loading ? '生成中...' : '生成报告'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {loading && (
          <div className="text-center py-8">
            <p className="text-gray-500">正在生成报告...</p>
          </div>
        )}

        {reportData && !loading && (
          <>
            {/* 概览统计 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">商户总数</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">{reportData.totalMerchants}</div>
                  <p className="text-xs text-gray-500 mt-1">已注册商户</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">评价总数</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{reportData.totalEvaluations}</div>
                  <p className="text-xs text-gray-500 mt-1">完成评价</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">平均分数</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-600">{reportData.averageScore}</div>
                  <p className="text-xs text-gray-500 mt-1">综合评分</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">评价率</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">
                    {Math.round((reportData.totalEvaluations / reportData.totalMerchants) * 100)}%
                  </div>
                  <p className="text-xs text-gray-500 mt-1">商户评价覆盖率</p>
                </CardContent>
              </Card>
            </div>

            {/* 评级分布 */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="text-blue-600">评级分布</CardTitle>
                <CardDescription>各评级等级的商户数量分布</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(reportData.gradeDistribution).map(([grade, count]) => (
                    <div key={grade} className="text-center">
                      <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getGradeColor(grade)}`}>
                        {getGradeName(grade)}
                      </div>
                      <div className="text-2xl font-bold mt-2">{count}</div>
                      <div className="text-sm text-gray-500">
                        {Math.round((count / reportData.totalEvaluations) * 100)}%
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* 月度趋势 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-blue-600">月度趋势</CardTitle>
                <CardDescription>评价数量和平均分数的月度变化趋势</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {reportData.monthlyTrend.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="font-medium">{item.month}</div>
                      <div className="flex items-center gap-4">
                        <div className="text-sm text-gray-600">
                          评价数量: <span className="font-medium text-blue-600">{item.evaluations}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          平均分数: <span className="font-medium text-green-600">{item.averageScore}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}