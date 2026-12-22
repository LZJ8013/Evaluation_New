'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AdminNav from '@/components/admin-nav';
import { EvaluationBatch, EvaluationBatchStats } from '@/models/evaluation';

function normalizeSemester(value?: unknown): 'spring' | 'autumn' {
  const raw = String(value ?? '').trim().toLowerCase();
  return raw === 'autumn' || raw === 'fall' ? 'autumn' : 'spring';
}

function semesterLabel(semester?: unknown) {
  return normalizeSemester(semester) === 'autumn' ? '秋季' : '春季';
}

export default function EditBatchPage() {
  const router = useRouter();
  const params = useParams();
  const batchId = params.batchId as string;
  
  const [batch, setBatch] = useState<EvaluationBatch | null>(null);
  const [stats, setStats] = useState<EvaluationBatchStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    evaluator: '',
    year: new Date().getFullYear(),
    semester: 'spring' as 'spring' | 'autumn',
    startDate: '',
    endDate: '',
    status: 'draft' as 'draft' | 'active' | 'completed'
  });

  const isArchived = batch?.status === 'completed' || !!batch?.archivedAt;

  useEffect(() => {
    if (batchId) {
      fetchBatch();
    }
  }, [batchId]);

  const fetchBatch = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/evaluations/batches/${batchId}`);
      const result = await response.json();
      
      if (result.success) {
        const batchData = result.data;
        setBatch(batchData);
        setStats(result.stats || null);
        setFormData({
          name: batchData.name || '',
          description: batchData.description || '',
          evaluator: batchData.evaluator || '',
          year: batchData.year || new Date().getFullYear(),
          semester: normalizeSemester(batchData.semester),
          startDate: batchData.startDate ? new Date(batchData.startDate).toISOString().split('T')[0] : '',
          endDate: batchData.endDate ? new Date(batchData.endDate).toISOString().split('T')[0] : '',
          status: batchData.status || 'draft'
        });
      } else {
        setError(result.error || '获取批次信息失败');
      }
    } catch (err) {
      console.error('获取批次信息失败:', err);
      setError('获取批次信息失败');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      setError('批次名称不能为空');
      return;
    }
    if (!formData.startDate) {
      setError('开始日期不能为空');
      return;
    }
    if (formData.endDate && new Date(formData.startDate) >= new Date(formData.endDate)) {
      setError('结束日期必须晚于开始日期');
      return;
    }
    if (formData.status !== batch?.status) {
      if (formData.status === 'active') {
        if (!confirm(`开始评价后将锁定 ${formData.year} 年${semesterLabel(formData.semester)}学期评分规则，锁定后不可修改。确定开始评价吗？`)) {
          return;
        }
      }
      if (formData.status === 'completed') {
        if (!confirm('结束评价后将归档该批次全部商户的评价数据、评分结果与评分规则快照，归档后不可再修改。确定结束并归档吗？')) {
          return;
        }
      }
    }

    try {
      setSaving(true);
      setError(null);
      
      const response = await fetch(`/api/evaluations/batches/${batchId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          evaluator: formData.evaluator,
          description: formData.description,
          status: formData.status,
          startDate: formData.startDate ? new Date(formData.startDate) : null,
          endDate: formData.endDate ? new Date(formData.endDate) : null,
        }),
      });
      
      const result = await response.json();
      
      if (response.ok && result.success) {
        router.push('/admin/evaluations');
      } else {
        setError(result.error || '保存失败');
      }
    } catch (err) {
      console.error('保存失败:', err);
      setError('保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      setError(null);
      
      const response = await fetch(`/api/evaluations/batches/${batchId}`, {
        method: 'DELETE',
      });
      
      const result = await response.json();
      
      if (response.ok && result.success) {
        router.push('/admin/evaluations');
      } else {
        setError(result.error || '删除失败');
        setShowDeleteDialog(false);
      }
    } catch (err) {
      console.error('删除失败:', err);
      setError('删除失败');
      setShowDeleteDialog(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <AdminNav />
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="flex justify-center items-center h-64">
            <div className="text-lg">加载中...</div>
          </div>
        </div>
      </div>
    );
  }

  const statusOptions = batch?.status === 'draft'
    ? [
        { value: 'draft', label: '草稿' },
        { value: 'active', label: '开始评价（锁定规则）' },
      ]
    : batch?.status === 'active'
      ? [
          { value: 'active', label: '进行中' },
          { value: 'completed', label: '结束评价并归档' },
        ]
      : [{ value: 'completed', label: '已完成（已归档）' }];

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              onClick={() => router.push('/admin/evaluations')}
              className="flex items-center space-x-2"
            >
              <ArrowLeft size={16} />
              <span>返回</span>
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">编辑评价批次</h1>
              {batch && (
                <p className="text-sm text-gray-500 mt-1">
                  {batch.year} 年{semesterLabel(batch.semester)}学期 · 批次编号 {batch.batchId}
                </p>
              )}
            </div>
          </div>
          {!isArchived && (
            <div className="flex items-center space-x-2">
              {batch?.status === 'draft' && (
                <Button
                  variant="destructive"
                  onClick={() => setShowDeleteDialog(true)}
                  disabled={deleting}
                  className="flex items-center space-x-2"
                >
                  <Trash2 size={16} />
                  <span>删除批次</span>
                </Button>
              )}
              <Button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center space-x-2"
              >
                <Save size={16} />
                <span>{saving ? '保存中...' : '保存'}</span>
              </Button>
            </div>
          )}
        </div>

        {isArchived && (
          <Alert className="mb-6 border-blue-200 bg-blue-50">
            <AlertDescription className="text-blue-800">
              该批次已于 {batch?.archivedAt ? new Date(batch.archivedAt).toLocaleString() : '结束评价时'} 结束归档，归档商户 {stats?.archiveCount ?? batch?.archiveCount ?? 0} 家，所有信息只读，不可再修改或删除。
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertDescription className="text-red-700">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {stats && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">当前进度</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-xl font-bold text-blue-600">{stats.totalMerchants}</div>
                  <div className="text-xs text-gray-500">名册商户</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-green-600">{stats.evaluatedMerchants}</div>
                  <div className="text-xs text-gray-500">已评价</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-orange-600">{stats.unevaluatedMerchants}</div>
                  <div className="text-xs text-gray-500">未评价</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-purple-600">{stats.averageScore.toFixed(1)}</div>
                  <div className="text-xs text-gray-500">平均分</div>
                </div>
              </div>
              <div className="mt-3 text-sm text-gray-600">
                评分规则：{stats.ruleStatus === 'locked' ? '已锁定' : '未锁定'}
                {stats.ruleVersion ? `（版本 ${stats.ruleVersion}）` : ''}
                {!stats.rosterReady && ' · 该学期商户名册尚未导入'}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>批次信息</CardTitle>
            <CardDescription>
              {isArchived ? '已归档批次仅可查看' : '编辑评价批次的基本信息；所属年度与学期创建后不可修改'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">批次名称 *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="请输入批次名称"
                  disabled={isArchived}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="status">状态</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => handleInputChange('status', value)}
                  disabled={isArchived}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择状态" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-gray-200 shadow-lg">
                    {statusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="year">考核年度（不可修改）</Label>
                <Input
                  id="year"
                  type="number"
                  value={formData.year}
                  disabled
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="semester">学期（不可修改）</Label>
                <Input
                  id="semester"
                  value={semesterLabel(formData.semester) + '学期'}
                  disabled
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="startDate">开始日期</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => handleInputChange('startDate', e.target.value)}
                  disabled={isArchived}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="endDate">结束日期（可选）</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => handleInputChange('endDate', e.target.value)}
                  disabled={isArchived}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="evaluator">评价员（可选）</Label>
                <Input
                  id="evaluator"
                  value={formData.evaluator}
                  onChange={(e) => handleInputChange('evaluator', e.target.value)}
                  placeholder="负责本批次评价的人员"
                  disabled={isArchived}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">描述</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="请输入批次描述"
                rows={3}
                disabled={isArchived}
              />
            </div>
          </CardContent>
        </Card>

        {/* 删除确认对话框 */}
        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>确认删除</DialogTitle>
              <DialogDescription>
                您确定要删除草稿批次 "{batch?.name}" 吗？仅未产生评价数据的草稿批次可以删除，此操作不可恢复。
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowDeleteDialog(false)}>
                取消
              </Button>
              <Button type="button" variant="destructive" onClick={handleDelete} disabled={deleting}>
                {deleting ? '删除中...' : '确认删除'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
