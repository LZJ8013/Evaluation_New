'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Save, Calculator } from 'lucide-react';
import Link from 'next/link';
import { EvaluationBatch } from '@/models/evaluation';

export default function NewMainEvaluationPage() {
  const params = useParams();
  const router = useRouter();
  const batchId = params.batchId as string;
  
  const [batch, setBatch] = useState<EvaluationBatch | null>(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    merchantNumber: '',
    enterpriseStrength: '',
    hardwareFacilities: '',
    operationStatus: '',
    totalScore: '',
    evaluator: '',
    notes: ''
  });

  useEffect(() => {
    fetchBatch();
  }, [batchId]);

  useEffect(() => {
    // 自动计算总分
    const enterprise = parseFloat(formData.enterpriseStrength) || 0;
    const hardware = parseFloat(formData.hardwareFacilities) || 0;
    const operation = parseFloat(formData.operationStatus) || 0;
    
    if (enterprise > 0 || hardware > 0 || operation > 0) {
      const total = Math.round((enterprise + hardware + operation) / 3 * 100) / 100;
      setFormData(prev => ({
        ...prev,
        totalScore: total.toString()
      }));
    }
  }, [formData.enterpriseStrength, formData.hardwareFacilities, formData.operationStatus]);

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
        enterpriseStrength: formData.enterpriseStrength ? parseFloat(formData.enterpriseStrength) : undefined,
        hardwareFacilities: formData.hardwareFacilities ? parseFloat(formData.hardwareFacilities) : undefined,
        operationStatus: formData.operationStatus ? parseFloat(formData.operationStatus) : undefined,
        totalScore: formData.totalScore ? parseFloat(formData.totalScore) : undefined,
        evaluator: formData.evaluator || undefined,
        notes: formData.notes || undefined
      };

      const response = await fetch('/api/evaluations/main', {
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

      router.push(`/admin/evaluations/${batchId}/main`);
    } catch (error) {
      console.error('创建主评价数据失败:', error);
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

  const validateScore = (value: string) => {
    const num = parseFloat(value);
    return value === '' || (!isNaN(num) && num >= 0 && num <= 100);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* 页面标题 */}
        <div className="flex items-center gap-4 mb-6">
          <Link href={`/admin/evaluations/${batchId}/main`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">新增主评价数据</h1>
            <p className="text-gray-600">
              {batch ? `${batch.name} - 企业实力、硬件设施、运营情况评价` : '加载中...'}
            </p>
          </div>
        </div>

        {/* 表单 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              评价信息
            </CardTitle>
            <CardDescription>
              请填写商户的主要评价数据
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

              {/* 评分项目 */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">评分项目 (0-100分)</h3>
                
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="enterpriseStrength">企业实力</Label>
                    <Input
                      id="enterpriseStrength"
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={formData.enterpriseStrength}
                      onChange={(e) => {
                        if (validateScore(e.target.value)) {
                          handleInputChange('enterpriseStrength', e.target.value);
                        }
                      }}
                      placeholder="0-100"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="hardwareFacilities">硬件设施</Label>
                    <Input
                      id="hardwareFacilities"
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={formData.hardwareFacilities}
                      onChange={(e) => {
                        if (validateScore(e.target.value)) {
                          handleInputChange('hardwareFacilities', e.target.value);
                        }
                      }}
                      placeholder="0-100"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="operationStatus">运营情况</Label>
                    <Input
                      id="operationStatus"
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={formData.operationStatus}
                      onChange={(e) => {
                        if (validateScore(e.target.value)) {
                          handleInputChange('operationStatus', e.target.value);
                        }
                      }}
                      placeholder="0-100"
                    />
                  </div>
                </div>
              </div>

              {/* 总分 */}
              <div className="space-y-2">
                <Label htmlFor="totalScore">总分 (自动计算)</Label>
                <Input
                  id="totalScore"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={formData.totalScore}
                  onChange={(e) => {
                    if (validateScore(e.target.value)) {
                      handleInputChange('totalScore', e.target.value);
                    }
                  }}
                  placeholder="可手动调整"
                />
                <p className="text-sm text-gray-500">
                  总分会根据三项评分自动计算平均值，也可手动调整
                </p>
              </div>

              {/* 评价人 */}
              <div className="space-y-2">
                <Label htmlFor="evaluator">评价人</Label>
          <Input
            id="evaluator"
            value={formData.evaluator}
            onChange={(e) => handleInputChange('evaluator', e.target.value)}
                  placeholder="评价人姓名或ID（可选）"
                />
              </div>

              {/* 备注 */}
              <div className="space-y-2">
                <Label htmlFor="notes">备注</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  placeholder="评价备注（可选）"
                  rows={3}
                />
              </div>

              {/* 提交按钮 */}
              <div className="flex justify-end gap-4">
                <Link href={`/admin/evaluations/${batchId}/main`}>
                  <Button type="button" variant="outline">
                    取消
                  </Button>
                </Link>
                <Button type="submit" disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? '保存中...' : '保存评价'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}