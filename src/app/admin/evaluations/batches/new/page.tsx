'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AdminNav from '@/components/admin-nav';
import { ArrowLeftIcon, CalendarIcon, UsersIcon } from 'lucide-react';

interface BatchFormData {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  evaluator: string;
  status: 'draft' | 'active' | 'completed';
  targetMerchants: string[];
}

export default function NewBatchPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<BatchFormData>({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    evaluator: '',
    status: 'draft',
    targetMerchants: []
  });

  const handleInputChange = (field: keyof BatchFormData, value: string | string[]) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // 验证表单数据
      if (!formData.name || !formData.startDate || !formData.endDate || !formData.evaluator) {
        alert('请填写所有必填字段');
        return;
      }

      if (new Date(formData.startDate) >= new Date(formData.endDate)) {
        alert('结束日期必须晚于开始日期');
        return;
      }

      // 获取所有商户作为目标商户
      const merchantsResponse = await fetch('/api/merchants');
      if (!merchantsResponse.ok) {
        throw new Error('获取商户列表失败');
      }
      const merchants = await merchantsResponse.json();
      const allMerchantIds = merchants.map((m: any) => m._id?.toString() || m.id);
      
      // 创建批次数据
      const batchData = {
        ...formData,
        targetMerchants: allMerchantIds, // 包含所有商户
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      // 调用API创建批次
      const response = await fetch('/api/evaluations/batches', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(batchData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || '创建批次失败');
      }
      
      const result = await response.json();
      console.log('批次创建成功:', result);
      
      // 创建成功后跳转
      router.push('/admin/evaluations');
    } catch (error) {
      console.error('创建批次失败:', error);
      alert(error instanceof Error ? error.message : '创建批次失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const mockEvaluators = [
    { id: '1', name: '张三' },
    { id: '2', name: '李四' },
    { id: '3', name: '王五' },
    { id: '4', name: '赵六' }
  ];

  const mockMerchants = [
    { id: '1', name: '金鼎轩酒楼' },
    { id: '2', name: '华联超市' },
    { id: '3', name: '如家酒店' },
    { id: '4', name: '美发沙龙' },
    { id: '5', name: '咖啡厅' },
    { id: '6', name: '小食店' }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      
      <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/admin/evaluations">
              <Button variant="outline" size="sm">
                <ArrowLeftIcon className="h-4 w-4 mr-2" />
                返回
              </Button>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">新建评价批次</h1>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* 基本信息 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-blue-600 flex items-center gap-2">
                  <CalendarIcon className="h-5 w-5" />
                  基本信息
                </CardTitle>
                <CardDescription>设置评价批次的基本信息</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">批次名称 *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      placeholder="请输入批次名称"
                      required
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="evaluator">评价员 *</Label>
                    <Select value={formData.evaluator} onValueChange={(value) => handleInputChange('evaluator', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="选择评价员" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        {mockEvaluators.map((evaluator) => (
                          <SelectItem key={evaluator.id} value={evaluator.id}>
                            {evaluator.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="description">批次描述</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    placeholder="请输入批次描述"
                    rows={3}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="startDate">开始日期 *</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => handleInputChange('startDate', e.target.value)}
                      required
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="endDate">结束日期 *</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={formData.endDate}
                      onChange={(e) => handleInputChange('endDate', e.target.value)}
                      required
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="status">状态</Label>
                    <Select value={formData.status} onValueChange={(value: 'draft' | 'active' | 'completed') => handleInputChange('status', value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="draft">草稿</SelectItem>
                        <SelectItem value="active">进行中</SelectItem>
                        <SelectItem value="completed">已完成</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 评价范围说明 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-blue-600 flex items-center gap-2">
                  <UsersIcon className="h-5 w-5" />
                  评价范围
                </CardTitle>
                <CardDescription>此批次将包含所有商户</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-gray-600 p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span>本批次将自动包含系统中的所有商户进行评价</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 操作按钮 */}
            <div className="flex justify-end gap-4">
              <Link href="/admin/evaluations">
                <Button type="button" variant="outline">
                  取消
                </Button>
              </Link>
              <Button type="submit" disabled={loading} className="bg-blue-500 hover:bg-blue-600">
                {loading ? '创建中...' : '创建批次'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}