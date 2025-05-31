'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Plus, Search, Edit, Trash2, TrendingUp, TrendingDown, FileText } from 'lucide-react';
import Link from 'next/link';
import { UpgradeDowngradeRecord, EvaluationBatch } from '@/models/evaluation';

export default function UpgradeDowngradeRecordsPage() {
  const params = useParams();
  const router = useRouter();
  const batchId = params.batchId as string;
  
  const [batch, setBatch] = useState<EvaluationBatch | null>(null);
  const [records, setRecords] = useState<UpgradeDowngradeRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<UpgradeDowngradeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  useEffect(() => {
    fetchBatch();
    fetchRecords();
  }, [batchId]);

  useEffect(() => {
    // 搜索和类型过滤
    let filtered = records;
    
    if (searchTerm) {
      filtered = filtered.filter(record =>
        record.merchantNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.reason.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (typeFilter !== 'all') {
      filtered = filtered.filter(record => record.type === typeFilter);
    }
    
    setFilteredRecords(filtered);
  }, [searchTerm, typeFilter, records]);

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

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/evaluations/upgrades?batchId=${batchId}`);
      if (response.ok) {
        const data = await response.json();
        setRecords(data);
      }
    } catch (error) {
      console.error('获取升降级记录失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这条升降级记录吗？')) {
      return;
    }

    try {
      const response = await fetch(`/api/evaluations/upgrades/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchRecords();
      } else {
        const error = await response.json();
        alert('删除失败: ' + error.error);
      }
    } catch (error) {
      console.error('删除失败:', error);
      alert('删除失败');
    }
  };

  const getTypeIcon = (type: string) => {
    return type === 'upgrade' ? (
      <TrendingUp className="h-4 w-4" />
    ) : (
      <TrendingDown className="h-4 w-4" />
    );
  };

  const getTypeBadge = (type: string) => {
    return type === 'upgrade' ? (
      <Badge className="bg-green-100 text-green-800">
        <TrendingUp className="h-3 w-3 mr-1" />
        升级
      </Badge>
    ) : (
      <Badge className="bg-red-100 text-red-800">
        <TrendingDown className="h-3 w-3 mr-1" />
        降级
      </Badge>
    );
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
            <h1 className="text-2xl font-bold text-gray-900">升降级记录</h1>
            <p className="text-gray-600">
              {batch ? `${batch.name} - 商户升降级管理` : '加载中...'}
            </p>
          </div>
        </div>
        <Link href={`/admin/evaluations/${batchId}/upgrades/new`}>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            新增记录
          </Button>
        </Link>
      </div>

      {/* 搜索和过滤栏 */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="搜索商户编号或原因..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="类型筛选" />
              </SelectTrigger>
              <SelectContent className="bg-white border border-gray-200 shadow-lg">
                <SelectItem value="all">全部类型</SelectItem>
                <SelectItem value="upgrade">升级</SelectItem>
                <SelectItem value="downgrade">降级</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* 记录列表 */}
      {loading ? (
        <div className="text-center py-8">
          <p className="text-gray-500">加载中...</p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">
              {searchTerm || typeFilter !== 'all' ? '没有找到匹配的记录' : '暂无升降级记录'}
            </p>
            {!searchTerm && typeFilter === 'all' && (
              <Link href={`/admin/evaluations/${batchId}/upgrades/new`}>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  新增记录
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredRecords.map((record) => (
            <Card key={record._id?.toString()}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-4">
                      <h3 className="text-lg font-semibold">{record.merchantNumber}</h3>
                      {getTypeBadge(record.type)}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-500">原因</p>
                        <p className="font-medium">{record.reason}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">分值影响</p>
                        <p className="font-medium">
                          {record.scoreImpact > 0 ? '+' : ''}{record.scoreImpact}
                        </p>
                      </div>
                    </div>
                    
                    {record.reviewNotes && (
                      <div className="mb-4">
                        <p className="text-sm text-gray-500">审核备注</p>
                        <p className="text-sm">{record.reviewNotes}</p>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span>记录时间: {new Date(record.createdAt).toLocaleString()}</span>
                      {record.recorder && (
                        <span>操作人: {record.recorder}</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Link href={`/admin/evaluations/${batchId}/upgrades/${record._id}/edit`}>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(record._id?.toString() || '')}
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