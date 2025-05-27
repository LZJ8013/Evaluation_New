'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeftIcon, PlusIcon, Pencil, Trash2, AlertTriangle } from 'lucide-react';
import AdminNav from '@/components/admin-nav';
// import { DeductionRule, DeductionRecord, DeductionType } from '@/models/deduction';

interface ScoringRule {
  _id: { toString: () => string }
  type: string
  name: string
  description: string
  points: number
  category: 'deduction' | 'bonus'
  recoveryCondition?: string
  recoveryPeriod?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

interface ScoringRecord {
  _id: { toString: () => string }
  batchId: string
  merchantId: string
  merchantName: string
  ruleId: string
  ruleName: string
  points: number
  category: 'deduction' | 'bonus'
  description: string
  evidence?: string
  status: 'active' | 'recovered'
  recorder: string
  recordedAt: Date
  recoveredAt?: Date
  recoveryNotes?: string
  createdAt: Date
  updatedAt: Date
}

// 模拟数据 - 实际应用中应从API获取
const mockScoringRules: ScoringRule[] = [
  // 减分规则
  {
    _id: { toString: () => '1' } as any,
    type: 'no_license',
    name: '无证经营',
    description: '商户未取得有效经营许可证进行经营活动',
    points: -15,
    category: 'deduction',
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
    category: 'deduction',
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
    category: 'deduction',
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
    category: 'deduction',
    recoveryCondition: '恢复营业',
    recoveryPeriod: '恢复营业满一年免除',
    isActive: true,
    createdAt: new Date('2023-01-04'),
    updatedAt: new Date('2023-01-04')
  },
  // 加分规则
  {
    _id: { toString: () => '5' } as any,
    type: 'excellent_service',
    name: '优质服务',
    description: '提供优质服务，获得用户好评',
    points: 10,
    category: 'bonus',
    isActive: true,
    createdAt: new Date('2023-01-05'),
    updatedAt: new Date('2023-01-05')
  },
  {
    _id: { toString: () => '6' } as any,
    type: 'innovation',
    name: '创新经营',
    description: '在经营模式或服务方式上有创新',
    points: 15,
    category: 'bonus',
    isActive: true,
    createdAt: new Date('2023-01-06'),
    updatedAt: new Date('2023-01-06')
  },
  {
    _id: { toString: () => '7' } as any,
    type: 'social_responsibility',
    name: '社会责任',
    description: '积极承担社会责任，参与公益活动',
    points: 20,
    category: 'bonus',
    isActive: true,
    createdAt: new Date('2023-01-07'),
    updatedAt: new Date('2023-01-07')
  }
];

const mockScoringRecords: ScoringRecord[] = [
  {
    _id: { toString: () => '1' } as any,
    batchId: '2023-spring',
    merchantId: '1',
    merchantName: '金鼎轩酒楼',
    ruleId: '1',
    ruleName: '无证经营',
    points: -15,
    category: 'deduction',
    description: '未取得食品经营许可证',
    evidence: '检查照片',
    status: 'active',
    recorder: '张三',
    recordedAt: new Date('2023-03-15'),
    createdAt: new Date('2023-03-15'),
    updatedAt: new Date('2023-03-15')
  },
  {
    _id: { toString: () => '2' } as any,
    batchId: '2023-spring',
    merchantId: '2',
    merchantName: '华联超市',
    ruleId: '2',
    ruleName: '重复问题',
    points: -15,
    category: 'deduction',
    description: '卫生问题多次整改不到位',
    status: 'recovered',
    recoveredAt: new Date('2023-09-20'),
    recoveryNotes: '已完成整改并通过复查',
    recorder: '李四',
    recordedAt: new Date('2023-04-10'),
    createdAt: new Date('2023-04-10'),
    updatedAt: new Date('2023-09-20')
  }
];

interface RuleFormData {
  type: string;
  name: string;
  description: string;
  points: number;
  category: 'deduction' | 'bonus';
  recoveryCondition: string;
  recoveryPeriod: string;
  isActive: boolean;
}

export default function ParametersPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('rules');
  const [rules, setRules] = useState<ScoringRule[]>(mockScoringRules);
  const [records, setRecords] = useState<ScoringRecord[]>(mockScoringRecords);
  const [loading, setLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [currentRuleId, setCurrentRuleId] = useState<string | null>(null);
  const [formData, setFormData] = useState<RuleFormData>({
    type: 'custom',
    name: '',
    description: '',
    points: -5,
    category: 'deduction',
    recoveryCondition: '',
    recoveryPeriod: '',
    isActive: true
  });

  useEffect(() => {
    // 实际应用中应从API获取数据
    // fetchRules();
    // fetchRecords();
  }, []);

  const handleInputChange = (field: keyof RuleFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleEditRule = (rule: ScoringRule) => {
    setCurrentRuleId(rule._id?.toString() || null);
    setFormData({
      type: rule.type,
      name: rule.name,
      description: rule.description,
      points: rule.points,
      category: rule.category,
      recoveryCondition: rule.recoveryCondition || '',
      recoveryPeriod: rule.recoveryPeriod || '',
      isActive: rule.isActive
    });
    setIsDialogOpen(true);
  };

  const handleDeleteRule = (id: string) => {
    setCurrentRuleId(id);
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteRule = () => {
    if (currentRuleId) {
      // 实际应用中应调用API删除规则
      setRules(rules.filter(rule => rule._id?.toString() !== currentRuleId));
      setIsDeleteDialogOpen(false);
      setCurrentRuleId(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (currentRuleId) {
        // 更新规则
        const updatedRules = rules.map(rule => {
          if (rule._id?.toString() === currentRuleId) {
            return {
              ...rule,
              ...formData,
              updatedAt: new Date()
            };
          }
          return rule;
        });
        setRules(updatedRules);
      } else {
        // 创建新规则
        const newRule: ScoringRule = {
          ...formData,
          _id: { toString: () => (rules.length + 1).toString() } as any,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        setRules([...rules, newRule]);
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('保存减分规则失败:', error);
      alert('保存失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCurrentRuleId(null);
    setFormData({
      type: 'custom',
      name: '',
      description: '',
      points: -5,
      recoveryCondition: '',
      recoveryPeriod: '',
      isActive: true,
      category: 'deduction'
    });
  };

  const getTypeText = (type: string) => {
    const typeMap: Record<string, string> = {
      no_license: '无证经营',
      repeated_issue: '重复问题',
      inspection_resistance: '抗拒检查',
      food_safety: '食品安全',
      excellent_service: '优质服务',
      innovation: '创新经营',
      social_responsibility: '社会责任',
      custom: '自定义'
    };
    return typeMap[type] || '未知类型';
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { color: string; text: string }> = {
      active: { color: 'bg-red-100 text-red-800', text: '生效中' },
      recovered: { color: 'bg-green-100 text-green-800', text: '已恢复' },
      cancelled: { color: 'bg-gray-100 text-gray-800', text: '已取消' }
    };
    const config = statusConfig[status] || { color: 'bg-gray-100 text-gray-800', text: '未知状态' };
    return <Badge className={config.color}>{config.text}</Badge>;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/admin/evaluations">
              <Button variant="outline" size="sm">
                <ArrowLeftIcon className="h-4 w-4 mr-2" />
                返回
              </Button>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">评价参数设置</h1>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="rules">评分规则</TabsTrigger>
            <TabsTrigger value="records">评分记录</TabsTrigger>
          </TabsList>
          
          <TabsContent value="rules" className="mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>评分规则列表</CardTitle>
                  <CardDescription>管理评价加减分规则</CardDescription>
                </div>
                <Button onClick={() => { resetForm(); setIsDialogOpen(true); }}>
                  <PlusIcon className="h-4 w-4 mr-2" />
                  新增规则
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>规则名称</TableHead>
                      <TableHead>类型</TableHead>
                      <TableHead>分值</TableHead>
                      <TableHead>恢复条件</TableHead>
                      <TableHead>恢复周期</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rules.map((rule) => (
                      <TableRow key={rule._id?.toString()}>
                        <TableCell className="font-medium">{rule.name}</TableCell>
                        <TableCell>{getTypeText(rule.type)}</TableCell>
                        <TableCell className={rule.points < 0 ? 'text-red-600' : 'text-green-600'}>
                          {rule.points > 0 ? '+' : ''}{rule.points}
                        </TableCell>
                        <TableCell>{rule.recoveryCondition}</TableCell>
                        <TableCell>{rule.recoveryPeriod}</TableCell>
                        <TableCell>
                          <Badge className={rule.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                            {rule.isActive ? '启用' : '禁用'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleEditRule(rule)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="sm" className="text-red-600" onClick={() => handleDeleteRule(rule._id?.toString() || '')}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="records" className="mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>减分记录列表</CardTitle>
                  <CardDescription>查看商户减分记录</CardDescription>
                </div>
                <Link href="/admin/evaluations/deductions/new">
                  <Button>
                    <PlusIcon className="h-4 w-4 mr-2" />
                    新增记录
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>商户名称</TableHead>
                      <TableHead>减分项</TableHead>
                      <TableHead>分值</TableHead>
                      <TableHead>记录时间</TableHead>
                      <TableHead>记录人</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((record) => (
                      <TableRow key={record._id?.toString()}>
                        <TableCell className="font-medium">{record.merchantName}</TableCell>
                        <TableCell>{record.ruleName}</TableCell>
                        <TableCell className="text-red-600">{record.points}</TableCell>
                        <TableCell>{record.recordedAt.toLocaleDateString()}</TableCell>
                        <TableCell>{record.recorder}</TableCell>
                        <TableCell>{getStatusBadge(record.status)}</TableCell>
                        <TableCell className="text-right">
                          <Link href={`/admin/evaluations/deductions/${record._id?.toString()}`}>
                            <Button variant="outline" size="sm">
                              查看
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* 新增/编辑规则对话框 */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{currentRuleId ? '编辑评分规则' : '新增评分规则'}</DialogTitle>
            <DialogDescription>
              {currentRuleId ? '修改评分规则信息' : '创建新的评分规则'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">分类</Label>
                  <Select value={formData.category} onValueChange={(value: 'deduction' | 'bonus') => handleInputChange('category', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择分类" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="deduction">减分项</SelectItem>
                      <SelectItem value="bonus">加分项</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="type">规则类型</Label>
                  <Select value={formData.type} onValueChange={(value: string) => handleInputChange('type', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择类型" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no_license">无证经营</SelectItem>
                      <SelectItem value="repeated_issue">重复问题</SelectItem>
                      <SelectItem value="inspection_resistance">抗拒检查</SelectItem>
                      <SelectItem value="food_safety">食品安全</SelectItem>
                      <SelectItem value="excellent_service">优质服务</SelectItem>
                      <SelectItem value="innovation">创新经营</SelectItem>
                      <SelectItem value="social_responsibility">社会责任</SelectItem>
                      <SelectItem value="custom">自定义</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">规则名称</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="输入规则名称"
                    required
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">规则描述</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="输入规则描述"
                  rows={3}
                  required
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="points">分值</Label>
                  <Input
                    id="points"
                    type="number"
                    value={formData.points}
                    onChange={(e) => handleInputChange('points', parseInt(e.target.value))}
                    required
                  />
                  <p className="text-sm text-gray-500">
                    {formData.category === 'deduction' ? '减分项请输入负数，如 -5、-10' : '加分项请输入正数，如 5、10'}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="isActive">状态</Label>
                  <Select value={formData.isActive ? 'true' : 'false'} onValueChange={(value) => handleInputChange('isActive', value === 'true')}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">启用</SelectItem>
                      <SelectItem value="false">禁用</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="recoveryCondition">恢复条件</Label>
                  <Input
                    id="recoveryCondition"
                    value={formData.recoveryCondition}
                    onChange={(e) => handleInputChange('recoveryCondition', e.target.value)}
                    placeholder="输入恢复条件"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="recoveryPeriod">恢复周期</Label>
                  <Input
                    id="recoveryPeriod"
                    value={formData.recoveryPeriod}
                    onChange={(e) => handleInputChange('recoveryPeriod', e.target.value)}
                    placeholder="如：次年免除、整改半年后免除"
                    required
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>取消</Button>
              <Button type="submit" disabled={loading}>{loading ? '保存中...' : '保存'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              确认删除
            </DialogTitle>
            <DialogDescription>
              您确定要删除这条减分规则吗？此操作不可恢复。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>取消</Button>
            <Button type="button" variant="destructive" onClick={confirmDeleteRule}>确认删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}