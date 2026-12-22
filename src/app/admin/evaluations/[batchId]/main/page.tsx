'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Plus, Search, Edit, Trash2, FileText } from 'lucide-react';
import Link from 'next/link';
import { MainEvaluation, EvaluationBatch } from '@/models/evaluation';

export default function MainEvaluationsPage() {
  const params = useParams();
  const router = useRouter();
  const batchId = params.batchId as string;
  
  const [batch, setBatch] = useState<EvaluationBatch | null>(null);
  const [evaluations, setEvaluations] = useState<MainEvaluation[]>([]);
  const [filteredEvaluations, setFilteredEvaluations] = useState<MainEvaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchBatch();
    fetchEvaluations();
  }, [batchId]);

  useEffect(() => {
    // 搜索过滤
    if (searchTerm) {
      const filtered = evaluations.filter(evaluation =>
        evaluation.merchantNumber.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredEvaluations(filtered);
    } else {
      setFilteredEvaluations(evaluations);
    }
  }, [searchTerm, evaluations]);

  const fetchBatch = async () => {
    try {
      const response = await fetch(`/api/evaluations/batches/${batchId}`);
      if (response.ok) {
        const data = await response.json();
        setBatch(data);
      }
    } catch (error) {
      console.error('获取批次信息失败:', error);
    }
  };

  const fetchEvaluations = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/evaluations/main?batchId=${batchId}`);
      if (response.ok) {
        const data = await response.json();
        setEvaluations(data);
      }
    } catch (error) {
      console.error('获取主评价数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这条评价记录吗？')) {
      return;
    }

    try {
      const response = await fetch(`/api/evaluations/main/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchEvaluations();
      } else {
        const error = await response.json();
        alert('删除失败: ' + error.error);
      }
    } catch (error) {
      console.error('删除失败:', error);
      alert('删除失败');
    }
  };

  const getScoreColor = (score?: number) => {
    if (!score) return 'bg-gray-100 text-gray-800';
    if (score >= 90) return 'bg-green-100 text-green-800';
    if (score >= 80) return 'bg-blue-100 text-blue-800';
    if (score >= 70) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* 页面标题 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link href="/admin/evaluations">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">主评价数据</h1>
            <p className="text-gray-600">
              {batch ? `${batch.name} - 企业实力、硬件设施、运营情况评价` : '加载中...'}
            </p>
          </div>
        </div>
        <Link href={`/admin/evaluations/${batchId}/main/new`}>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            新增评价
          </Button>
        </Link>
      </div>

      {/* 搜索栏 */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="搜索商户编号..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 评价列表 */}
      {loading ? (
        <div className="text-center py-8">
          <p className="text-gray-500">加载中...</p>
        </div>
      ) : filteredEvaluations.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">
              {searchTerm ? '没有找到匹配的评价记录' : '暂无评价数据'}
            </p>
            {!searchTerm && (
              <Link href={`/admin/evaluations/${batchId}/main/new`}>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  新增评价
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredEvaluations.map((evaluation) => (
            <Card key={evaluation._id?.toString()}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-4">
                      <h3 className="text-lg font-semibold">{evaluation.merchantNumber}</h3>
                      {evaluation.totalScore && (
                        <Badge className={getScoreColor(evaluation.totalScore)}>
                          总分: {evaluation.totalScore}
                        </Badge>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-500">企业实力</p>
                        <p className="font-medium">
                          {evaluation.enterpriseStrength?.score ?? '未评分'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">硬件设施</p>
                        <p className="font-medium">
                          {evaluation.hardwareFacilities?.score ?? '未评分'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">运营情况</p>
                        <p className="font-medium">
                          {evaluation.operationStatus?.score ?? '未评分'}
                        </p>
                      </div>
                    </div>
                    

                    
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span>评价时间: {new Date(evaluation.createdAt).toLocaleString()}</span>
                      {evaluation.evaluator && (
                        <span>评价人: {evaluation.evaluator}</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Link href={`/admin/evaluations/entry?merchant=${evaluation.merchantNumber || ''}&batch=${batchId}&mode=edit`}>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(evaluation._id?.toString() || '')}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}