'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeftIcon } from 'lucide-react';
import AdminNav from '@/components/admin-nav';
import { DeductionRule, DeductionRecord } from '@/models/deduction';

// 模拟数据 - 实际应用中应从API获取
const mockDeductionRules: DeductionRule[] = [
  {
    _id: { toString: () => '1' } as any,
    type: 'no_license',
    name: '无证经营',
    description: '商户未取得有效经营许可证进行经营活动',
    points: -15,
    recoveryCondition: '证照齐全',
    recoveryPeriod: '次年免除',
    isActive: true,
    createdAt: new Date('2023-01-01'),
    updatedAt: new Date('2023-01-01')
  },
  {
    _id: { toString: () => '2' } as any,
    type: 'repeated_issue',
    name: '重复问题',
    description: '同一问题在短期内多次出现',
    points: -15,
    recoveryCondition: '整改完成',
    recoveryPeriod: '次年免除',
    isActive: true,
    createdAt: new Date('2023-01-02'),
    updatedAt: new Date('2023-01-02')
  },
  {
    _id: { toString: () => '3' } as any,
    type: 'inspection_resistance',
    name: '抗拒检查',
    description: '商户拒绝或阻挠正常检查工作',
    points: -30,
    recoveryCondition: '整改态度',
    recoveryPeriod: '整改半年后免除',
    isActive: true,
    createdAt: new Date('2023-01-03'),
    updatedAt: new Date('2023-01-03')
  },
  {
    _id: { toString: () => '4' } as any,
    type: 'food_safety',
    name: '食品安全事故',
    description: '发生食品安全事故或重大食品安全隐患',
    points: -30,
    recoveryCondition: '恢复营业',
    recoveryPeriod: '恢复营业满一年免除',
    isActive: true,
    createdAt: new Date('2023-01-04'),
    updatedAt: new Date('2023-01-04')
  }
];

// 模拟批次数据
const mockBatches = [
  { id: '2023-spring', name: '2023年春季评价' },
  { id: '2023-fall', name: '2023年秋季评价' },
  { id: '2024-spring', name: '2024年春季评价' },
];

// 模拟商户数据
const mockMerchants = [
  { id: '1', name: '金鼎轩酒楼' },
  { id: '2', name: '华联超市' },
  { id: '3', name: '星巴克咖啡' },
  { id: '4', name: '麦当劳' },
  { id: '5', name: '肯德基' },
];

interface FormData {
  batchId: string;
  merchantId: string;
  ruleId: string;
  description: string;
  evidence: string;
  recorder: string;
}

export default function NewDeductionRecordPage() {
  const router = useRouter();
  const [rules, setRules] = useState<DeductionRule[]>(mockDeductionRules);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    batchId: '',
    merchantId: '',
    ruleId: '',
    description: '',
    evidence: '',
    recorder: ''
  });

  useEffect(() => {
    // 实际应用中应从API获取数据
    // fetchRules();
    // fetchBatches();
    // fetchMerchants();
  }, []);

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // 获取选中的规则信息
      const selectedRule = rules.find(rule => rule._id?.toString() === formData.ruleId);
      if (!selectedRule) {
        throw new Error('未找到选中的减分规则');
      }

      // 获取选中的商户信息
      const selectedMerchant = mockMerchants.find(merchant => merchant.id === formData.merchantId);
      if (!selectedMerchant) {
        throw new Error('未找到选中的商户');
      }

      // 创建减分记录对象
      const newRecord: Partial<DeductionRecord> = {
        batchId: formData.batchId,
        merchantId: formData.merchantId,
        merchantName: selectedMerchant.name,
        ruleId: formData.ruleId,
        ruleName: selectedRule.name,
        points: selectedRule.points,
        description: formData.description,
        evidence: formData.evidence,
        status: 'active',
        recorder: formData.recorder,
        recordedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // 实际应用中应调用API保存记录
      console.log('新增减分记录:', newRecord);
      
      // 保存成功后跳转到减分记录列表页
      router.push('/admin/evaluations/deductions?tab=records');
    } catch (error) {
      console.error('保存减分记录失败:', error);
      alert('保存失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      
      <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/admin/evaluations/deductions">
            <Button variant="outline" size="sm">
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              返回
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">新增减分记录</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>减分记录信息</CardTitle>
            <CardDescription>为商户添加减分项记录</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="batchId">评价批次</Label>
                  <Select 
                    value={formData.batchId} 
                    onValueChange={(value) => handleInputChange('batchId', value)}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择评价批次" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockBatches.map(batch => (
                        <SelectItem key={batch.id} value={batch.id}>{batch.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="merchantId">商户</Label>
                  <Select 
                    value={formData.merchantId} 
                    onValueChange={(value) => handleInputChange('merchantId', value)}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择商户" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockMerchants.map(merchant => (
                        <SelectItem key={merchant.id} value={merchant.id}>{merchant.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="ruleId">减分规则</Label>
                <Select 
                  value={formData.ruleId} 
                  onValueChange={(value) => handleInputChange('ruleId', value)}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择减分规则" />
                  </SelectTrigger>
                  <SelectContent>
                    {rules.filter(rule => rule.isActive).map(rule => (
                      <SelectItem key={rule._id?.toString()} value={rule._id?.toString() || ''}>
                        {rule.name} ({rule.points}分)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formData.ruleId && (
                  <p className="text-sm text-gray-500 mt-1">
                    {rules.find(r => r._id?.toString() === formData.ruleId)?.description}
                  </p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">具体情况描述</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="请详细描述减分原因和具体情况"
                  rows={4}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="evidence">证据说明</Label>
                <Textarea
                  id="evidence"
                  value={formData.evidence}
                  onChange={(e) => handleInputChange('evidence', e.target.value)}
                  placeholder="请描述相关证据（如照片、视频、文件等）"
                  rows={2}
                />
                <p className="text-sm text-gray-500">实际应用中可添加文件上传功能</p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="recorder">记录人</Label>
                <Input
                  id="recorder"
                  value={formData.recorder}
                  onChange={(e) => handleInputChange('recorder', e.target.value)}
                  placeholder="输入记录人姓名"
                  required
                />
              </div>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Link href="/admin/evaluations/deductions">
                <Button type="button" variant="outline">取消</Button>
              </Link>
              <Button type="submit" disabled={loading}>
                {loading ? '保存中...' : '保存记录'}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}