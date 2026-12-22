'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AdminNav from '@/components/admin-nav';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  const [selectedBatchKey, setSelectedBatchKey] = useState('');
  const [periods, setPeriods] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchReportData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchReportData = async (batchKey?: string) => {
    setLoading(true);
    setError('');
    try {
      const [year, semester] = (batchKey || '').split('-');
      const url = batchKey
        ? `/api/dashboard?year=${encodeURIComponent(year)}&semester=${encodeURIComponent(semester)}`
        : '/api/dashboard';
      const res = await fetch(url, { cache: 'no-store' });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || '获取报告数据失败');
      const data = json.data;
      const detail = data.selected;
      const mapped: ReportData = {
        totalMerchants: detail.totalMerchants || detail.evaluated || 0,
        totalEvaluations: detail.evaluated || 0,
        averageScore: detail.avgScore,
        gradeDistribution: {
          excellent: detail.grades?.A || 0,
          good: detail.grades?.B || 0,
          average: detail.grades?.C || 0,
          poor: detail.grades?.D || 0,
        },
        monthlyTrend: (data.periods || []).map((p: any) => ({
          month: p.shortName,
          evaluations: p.evaluated,
          averageScore: p.avgScore,
        })),
      };
      setReportData(mapped);
      setPeriods(data.periods || []);
      setSelectedBatchKey(detail.key || data.latestKey || '');
    } catch (e) {
      console.error('获取报告数据失败:', e);
      setError(e instanceof Error ? e.message : '获取报告数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = (format: 'pdf' | 'csv') => {
    if (format === 'csv') {
      const rows = [['批次', '已评价商户', '商户总数', '平均分', 'A级', 'B级', 'C级', 'D级']];
      periods.forEach((p: any) => {
        rows.push([
          p.shortName,
          String(p.evaluated),
          String(p.totalMerchants),
          p.avgScore.toFixed(2),
          String(p.grades?.A || 0),
          String(p.grades?.B || 0),
          String(p.grades?.C || 0),
          String(p.grades?.D || 0),
        ]);
      });
      const csv = '\uFEFF' + rows.map(r => r.map(cell => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '校园商贸评价批次汇总.csv';
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    alert('将打开浏览器打印窗口，可选择“另存为 PDF”保存报告。');
    window.print();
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
      case 'excellent': return 'A级 优秀';
      case 'good': return 'B级 良好';
      case 'average': return 'C级 合格';
      case 'poor': return 'D级 待提升';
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
              onClick={() => handleExportReport('csv')}
            >
              导出CSV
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
                <Label htmlFor="batch">评价批次</Label>
                <Select
                  value={selectedBatchKey}
                  onValueChange={(value) => {
                    setSelectedBatchKey(value);
                    fetchReportData(value);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择评价批次" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-gray-200 shadow-lg">
                    {periods.map((p: any) => (
                      <SelectItem key={p.key} value={p.key}>{p.shortName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button onClick={() => fetchReportData(selectedBatchKey)} disabled={loading}>
                  {loading ? '生成中...' : '生成报告'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {error && !loading && (
          <div className="mb-4 p-3 rounded bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
            <Button variant="outline" size="sm" className="ml-3" onClick={() => fetchReportData(selectedBatchKey)}>
              重试
            </Button>
          </div>
        )}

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
                  <CardTitle className="text-sm font-medium text-gray-600">批次商户数</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">{reportData.totalMerchants}</div>
                  <p className="text-xs text-gray-500 mt-1">本批次名册商户</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">已评价商户</CardTitle>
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
                    {reportData.totalMerchants ? Math.round((reportData.totalEvaluations / reportData.totalMerchants) * 100) : 0}%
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
                        {reportData.totalEvaluations ? Math.round((count / reportData.totalEvaluations) * 100) : 0}%
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* 月度趋势 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-blue-600">学期趋势</CardTitle>
                <CardDescription>各评价批次的评价数量和平均分数变化趋势</CardDescription>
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