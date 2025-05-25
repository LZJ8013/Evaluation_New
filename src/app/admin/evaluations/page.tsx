'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlusIcon, ArrowLeftIcon, CalendarIcon, BarChartIcon } from '@radix-ui/react-icons';
import { EvaluationBatch } from '@/models/evaluation';

export default function AdminEvaluationsPage() {
  const [batches, setBatches] = useState<EvaluationBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchBatches();
  }, []);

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
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">加载中...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-red-600">错误: {error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">评价批次管理</h1>
        <div className="flex items-center space-x-2">
          <Link href="/admin/evaluations/batches/new">
            <Button>
              <PlusIcon className="mr-2 h-4 w-4" />
              新建批次
            </Button>
          </Link>
          <Link href="/admin">
            <Button variant="outline">
              <ArrowLeftIcon className="mr-2 h-4 w-4" />
              返回管理后台
            </Button>
          </Link>
        </div>
      </div>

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
            <Card key={batch._id?.toString()} className="hover:shadow-lg transition-shadow">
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
                  <Link href={`/admin/evaluations/batches/${batch._id}/main`}>
                    <Button variant="outline" size="sm">
                      <BarChartIcon className="mr-1 h-3 w-3" />
                      主评价
                    </Button>
                  </Link>
                  <Link href={`/admin/evaluations/batches/${batch._id}/upgrade-downgrade`}>
                    <Button variant="outline" size="sm">
                      升降级
                    </Button>
                  </Link>
                </div>
                <div className="flex space-x-2">
                  <Link href={`/admin/evaluations/batches/${batch._id}/edit`}>
                    <Button variant="outline" size="sm">
                      编辑
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={() => deleteBatch(batch._id!.toString(), batch.name)}
                  >
                    删除
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}