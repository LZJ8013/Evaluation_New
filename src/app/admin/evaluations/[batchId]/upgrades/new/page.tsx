'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Save, TrendingUp, TrendingDown } from 'lucide-react';
import Link from 'next/link';
import { EvaluationBatch } from '@/models/evaluation';

export default function NewUpgradeDowngradeRecordPage() {
  const params = useParams();
  const router = useRouter();
  const batchId = params.batchId as string;
  
  const [batch, setBatch] = useState<EvaluationBatch | null>(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    merchantNumber: '',
    type: '',
    reason: '',
    fromLevel: '',
    toLevel: '',
    recorder: '',
    notes: ''
  });

  useEffect(() => {
    fetchBatch();
  }, [batchId]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const submitData = {
        batchId,
        merchantNumber: formData.merchantNumber,
        type: formData.type,
        reason: formData.reason,
        fromLevel: formData.fromLevel || undefined,
        toLevel: formData.toLevel || undefined,
        recorder: formData.recorder || undefined,
        notes: formData.notes || undefined
      };

      const response = await fetch('/api/evaluations/upgrades', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || '创建失败');
      }

      router.push(`/admin/evaluations/${batchId}/upgrades`);
    } catch (error) {
      console.error('创建升降级记录失败:', error);
      alert('创建失败: ' + (error instanceof Error ? error.message : '未知错误'));
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* 页面标题 */}
        <div className="flex items-center gap-4 mb-6">
          <Link href={`/admin/evaluations/${batchId}/upgrades`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">新增升降级记录</h1>
            <p className="text-gray-600">
              {batch ? `${batch.name} - 商户升降级管理` : '加载中...'}
            </p>
          </div>
        </div>

        {/* 表单 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                <TrendingDown className="h-5 w-5 text-red-600" />
              </div>
              升降级信息
            </CardTitle>
            <CardDescription>
              请填写商户升降级的详细信息
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* 商户编号 */}
              <div className="space-y-2">
                <Label htmlFor="merchantNumber">商户编号 *</Label>
                <Input
                  id="merchantNumber"
                  value={formData.merchantNumber}
                  onChange={(e) => handleInputChange('merchantNumber', e.target.value)}
                  placeholder="请输入商户编号"
                  required
                />
              </div>

              {/* 类型 */}
              <div className="space-y-2">
                <Label htmlFor="type">类型 *</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => handleInputChange('type', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择升降级类型" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-gray-200 shadow-lg">
                    <SelectItem value="upgrade">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-green-600" />
                        升级
                      </div>
                    </SelectItem>
                    <SelectItem value="downgrade">
                      <div className="flex items-center gap-2">
                        <TrendingDown className="h-4 w-4 text-red-600" />
                        降级
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* 原因 */}
              <div className="space-y-2">
                <Label htmlFor="reason">原因 *</Label>
                <Input
                  id="reason"
                  value={formData.reason}
                  onChange={(e) => handleInputChange('reason', e.target.value)}
                  placeholder="请输入升降级原因"
                  required
                />
              </div>

              {/* 等级变化 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fromLevel">原等级</Label>
                  <Input
                    id="fromLevel"
                    value={formData.fromLevel}
                    onChange={(e) => handleInputChange('fromLevel', e.target.value)}
                    placeholder="例如：A级"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="toLevel">新等级</Label>
                  <Input
                    id="toLevel"
                    value={formData.toLevel}
                    onChange={(e) => handleInputChange('toLevel', e.target.value)}
                    placeholder="例如：B级"
                  />
                </div>
              </div>

              {/* 操作人 */}
              <div className="space-y-2">
                <Label htmlFor="recorder">操作人</Label>
          <Input
            id="recorder"
            value={formData.recorder}
            onChange={(e) => handleInputChange('recorder', e.target.value)}
                  placeholder="操作人姓名或ID（可选）"
                />
              </div>

              {/* 备注 */}
              <div className="space-y-2">
                <Label htmlFor="notes">备注</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  placeholder="升降级备注（可选）"
                  rows={3}
                />
              </div>

              {/* 提交按钮 */}
              <div className="flex justify-end gap-4">
                <Link href={`/admin/evaluations/${batchId}/upgrades`}>
                  <Button type="button" variant="outline">
                    取消
                  </Button>
                </Link>
                <Button type="submit" disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? '保存中...' : '保存记录'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}