'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminNav from '@/components/admin-nav';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Edit, Trash2, Save, X, Settings, Calculator, Target, History, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { FormulaItem, GradeThreshold, FormulaVersion } from '@/models/formula';
import { DeductionRule, DeductionRecord, DeductionType } from '@/models/deduction';

// Mock data for formula items
const mockFormulaItems: FormulaItem[] = [
  {
    _id: '1',
    code: 'SERVICE_QUALITY',
    name: '基础服务质量',
    formula: '(service_score * 0.4 + environment_score * 0.3 + efficiency_score * 0.3)',
    weight: 0.4,
    category: 'CORE',
    description: '基础服务质量评价公式',
    isActive: true,
    createdAt: new Date('2023-01-01'),
    updatedAt: new Date('2023-01-01')
  },
  {
    _id: '2',
    code: 'ENVIRONMENT_HYGIENE',
    name: '环境卫生',
    formula: '(cleanliness_score * 0.6 + facility_score * 0.4)',
    weight: 0.3,
    category: 'CORE',
    description: '环境卫生评价公式',
    isActive: true,
    createdAt: new Date('2023-01-02'),
    updatedAt: new Date('2023-01-02')
  },
  {
    _id: '3',
    code: 'BUSINESS_COMPLIANCE',
    name: '经营合规',
    formula: '(license_score * 0.5 + regulation_score * 0.5)',
    weight: 0.3,
    category: 'DEDUCTION',
    description: '经营合规性评价公式',
    isActive: true,
    createdAt: new Date('2023-01-03'),
    updatedAt: new Date('2023-01-03')
  }
];

// Mock data for grade thresholds
const mockGradeThresholds: GradeThreshold[] = [
  {
    _id: '1',
    grade: 'A',
    minScore: 90,
    maxScore: 100,
    description: '优秀',
    color: '#10B981',
    isActive: true,
    createdAt: new Date('2023-01-01'),
    updatedAt: new Date('2023-01-01')
  },
  {
    _id: '2',
    grade: 'B',
    minScore: 80,
    maxScore: 89,
    description: '良好',
    color: '#3B82F6',
    isActive: true,
    createdAt: new Date('2023-01-02'),
    updatedAt: new Date('2023-01-02')
  },
  {
    _id: '3',
    grade: 'C',
    minScore: 70,
    maxScore: 79,
    description: '一般',
    color: '#F59E0B',
    isActive: true,
    createdAt: new Date('2023-01-03'),
    updatedAt: new Date('2023-01-03')
  },
  {
    _id: '4',
    grade: 'D',
    minScore: 0,
    maxScore: 69,
    description: '不合格',
    color: '#EF4444',
    isActive: true,
    createdAt: new Date('2023-01-04'),
    updatedAt: new Date('2023-01-04')
  }
];

// Mock data for formula versions
const mockFormulaVersions: FormulaVersion[] = [
  {
    _id: '1',
    version: 'v1.0.0',
    name: '初始版本',
    description: '系统初始评价公式版本',
    formulaItems: ['1', '2', '3'],
    gradeThresholds: ['1', '2', '3', '4'],
    isActive: false,
    createdAt: new Date('2023-01-01'),
    updatedAt: new Date('2023-01-01')
  },
  {
    _id: '2',
    version: 'v1.1.0',
    name: '优化版本',
    description: '优化权重分配和计算逻辑',
    formulaItems: ['1', '2'],
    gradeThresholds: ['1', '2', '3'],
    isActive: true,
    createdAt: new Date('2023-06-01'),
    updatedAt: new Date('2023-06-01')
  },
  {
    _id: '3',
    version: 'v1.2.0',
    name: '测试版本',
    description: '新增食品安全专项评价',
    formulaItems: ['1'],
    gradeThresholds: ['1', '2'],
    isActive: false,
    createdAt: new Date('2023-12-01'),
    updatedAt: new Date('2023-12-01')
  }
];

// Mock data for deduction rules
const mockDeductionRules: DeductionRule[] = [
  {
    _id: '1',
    name: '无证经营',
    type: 'no_license',
    points: -15,
    description: '商户未取得有效经营许可证进行经营活动',
    recoveryCondition: '证照齐全',
    recoveryPeriod: '次年免除',
    isActive: true,
    createdAt: new Date('2023-01-01'),
    updatedAt: new Date('2023-01-01')
  },
  {
    _id: '2',
    name: '重复问题',
    type: 'repeated_issue',
    points: -15,
    description: '同一问题在短期内多次出现',
    recoveryCondition: '整改完成',
    recoveryPeriod: '次年免除',
    isActive: true,
    createdAt: new Date('2023-01-02'),
    updatedAt: new Date('2023-01-02')
  },
  {
    _id: '3',
    name: '优质服务',
    type: 'custom',
    points: 10,
    description: '提供优质服务，获得用户好评',
    recoveryCondition: '',
    recoveryPeriod: '',
    isActive: true,
    createdAt: new Date('2023-01-03'),
    updatedAt: new Date('2023-01-03')
  }
];

// Mock data for deduction records
const mockDeductionRecords: DeductionRecord[] = [
  {
    _id: '1',
    batchId: 'batch1',
    merchantId: 'merchant1',
    merchantName: '商户A',
    ruleId: '1',
    ruleName: '无证经营',
    points: -15,
    description: '未提供有效营业执照',
    evidence: '检查照片',
    status: 'active',
    recorder: '检查员张三',
    recordedAt: new Date('2023-12-01'),
    createdAt: new Date('2023-12-01'),
    updatedAt: new Date('2023-12-01')
  },
  {
    _id: '2',
    batchId: 'batch1',
    merchantId: 'merchant2',
    merchantName: '商户B',
    ruleId: '3',
    ruleName: '优质服务',
    points: 10,
    description: '服务态度优秀，获得用户好评',
    evidence: '用户反馈',
    status: 'active',
    recorder: '检查员李四',
    recordedAt: new Date('2023-12-02'),
    createdAt: new Date('2023-12-02'),
    updatedAt: new Date('2023-12-02')
  }
];

export default function ParametersPage() {
  // State management
  const [formulaItems, setFormulaItems] = useState<FormulaItem[]>(mockFormulaItems);
  const [gradeThresholds, setGradeThresholds] = useState<GradeThreshold[]>(mockGradeThresholds);
  const [formulaVersions, setFormulaVersions] = useState<FormulaVersion[]>(mockFormulaVersions);
  const [deductionRules, setDeductionRules] = useState<DeductionRule[]>(mockDeductionRules);
  const [deductionRecords, setDeductionRecords] = useState<DeductionRecord[]>(mockDeductionRecords);
  
  const [editingFormulaItem, setEditingFormulaItem] = useState<FormulaItem | null>(null);
  const [editingGradeThreshold, setEditingGradeThreshold] = useState<GradeThreshold | null>(null);
  const [editingDeductionRule, setEditingDeductionRule] = useState<DeductionRule | null>(null);
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('formula-items');

  // Event handlers
  const handleEditFormulaItem = (item: FormulaItem) => {
    setEditingFormulaItem(item);
  };

  const handleEditGradeThreshold = (threshold: GradeThreshold) => {
    setEditingGradeThreshold(threshold);
  };

  const handleEditDeductionRule = (rule: DeductionRule) => {
    setEditingDeductionRule(rule);
  };

  const handleDeleteItem = (itemId: string) => {
    setDeleteItemId(itemId);
  };

  const confirmDeleteItem = () => {
    if (deleteItemId) {
      setFormulaItems(formulaItems.filter(item => item._id !== deleteItemId));
      setDeleteItemId(null);
    }
  };

  const handleFormulaItemSubmit = (data: any) => {
    if (editingFormulaItem) {
      setFormulaItems(formulaItems.map(item => 
        item._id === editingFormulaItem._id ? { ...item, ...data } : item
      ));
    } else {
      const newItem: FormulaItem = {
        id: Date.now().toString(),
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setFormulaItems([...formulaItems, newItem]);
    }
    setEditingFormulaItem(null);
  };

  const handleGradeThresholdSubmit = (data: any) => {
    if (editingGradeThreshold) {
      setGradeThresholds(gradeThresholds.map(threshold => 
        threshold._id === editingGradeThreshold._id ? { ...threshold, ...data } : threshold
      ));
    } else {
      const newThreshold: GradeThreshold = {
        id: Date.now().toString(),
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setGradeThresholds([...gradeThresholds, newThreshold]);
    }
    setEditingGradeThreshold(null);
  };

  const handleDeductionRuleSubmit = (data: any) => {
    if (editingDeductionRule) {
      setDeductionRules(deductionRules.map(rule => 
        rule._id === editingDeductionRule._id ? { ...rule, ...data } : rule
      ));
    } else {
      const newRule: DeductionRule = {
        id: Date.now().toString(),
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setDeductionRules([...deductionRules, newRule]);
    }
    setEditingDeductionRule(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/admin/evaluations">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                返回
              </Button>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">评价参数设置</h1>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-2xl grid-cols-4">
            <TabsTrigger value="formula-items" className="flex items-center gap-2">
              <Calculator className="h-4 w-4" />
              公式项目
            </TabsTrigger>
            <TabsTrigger value="grade-thresholds" className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              等级阈值
            </TabsTrigger>
            <TabsTrigger value="deduction-bonus" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              加减分项
            </TabsTrigger>
            <TabsTrigger value="version-management" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              版本管理
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="formula-items" className="mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>公式项目管理</CardTitle>
                  <CardDescription>配置评价计算公式的各个项目</CardDescription>
                </div>
                <Button onClick={() => setEditingFormulaItem({} as FormulaItem)}>
                  <Plus className="h-4 w-4 mr-2" />
                  新增公式项目
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>项目名称</TableHead>
                      <TableHead>公式</TableHead>
                      <TableHead>权重</TableHead>
                      <TableHead>分类</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {formulaItems.map((item) => (
                      <TableRow key={String(item._id)}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="font-mono text-sm">{item.formula}</TableCell>
                        <TableCell>{item.weight}</TableCell>
                        <TableCell>{item.category}</TableCell>
                        <TableCell>
                          <Badge className={item.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                            {item.isActive ? '启用' : '禁用'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleEditFormulaItem(item)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="sm" className="text-red-600" onClick={() => handleDeleteItem(String(item._id))}>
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
          
          <TabsContent value="grade-thresholds" className="mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>等级阈值设置</CardTitle>
                  <CardDescription>设置不同评价等级的分数阈值</CardDescription>
                </div>
                <Button onClick={() => setEditingGradeThreshold({} as GradeThreshold)}>
                  <Plus className="h-4 w-4 mr-2" />
                  新增等级阈值
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>等级名称</TableHead>
                      <TableHead>最低分数</TableHead>
                      <TableHead>最高分数</TableHead>
                      <TableHead>颜色</TableHead>
                      <TableHead>描述</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {gradeThresholds.map((threshold) => (
                      <TableRow key={String(threshold._id)}>
                        <TableCell className="font-medium">{threshold.grade}</TableCell>
                        <TableCell>{threshold.minScore}</TableCell>
                        <TableCell>{threshold.maxScore}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-4 h-4 rounded" 
                              style={{ backgroundColor: threshold.color }}
                            />
                            {threshold.color}
                          </div>
                        </TableCell>
                        <TableCell>{threshold.description}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleEditGradeThreshold(threshold)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="sm" className="text-red-600" onClick={() => handleDeleteItem(String(threshold._id))}>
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
          
          <TabsContent value="deduction-bonus" className="mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>加减分项管理</CardTitle>
                  <CardDescription>配置评价加分和减分规则</CardDescription>
                </div>
                <Button onClick={() => setEditingDeductionRule({} as DeductionRule)}>
                  <Plus className="h-4 w-4 mr-2" />
                  新增加减分项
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
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deductionRules.map((rule) => (
                      <TableRow key={String(rule._id)}>
                        <TableCell className="font-medium">{rule.name}</TableCell>
                        <TableCell>
                          <Badge className={rule.points < 0 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}>
                  {rule.points < 0 ? '减分' : '加分'}
                          </Badge>
                        </TableCell>
                        <TableCell className={rule.points < 0 ? 'text-red-600' : 'text-green-600'}>
                          {rule.points > 0 ? '+' : ''}{rule.points}
                        </TableCell>
                        <TableCell>{rule.recoveryCondition}</TableCell>
                        <TableCell>
                          <Badge className={rule.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                            {rule.isActive ? '启用' : '禁用'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleEditDeductionRule(rule)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="sm" className="text-red-600" onClick={() => handleDeleteItem(String(rule._id))}>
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
          
          <TabsContent value="version-management" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>版本管理</CardTitle>
                <CardDescription>管理评价参数的不同版本</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>版本号</TableHead>
                      <TableHead>版本名称</TableHead>
                      <TableHead>创建时间</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>描述</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {formulaVersions.map((version) => (
                      <TableRow key={String(version._id)}>
                        <TableCell className="font-medium">{version.version}</TableCell>
                        <TableCell>{version.name}</TableCell>
                        <TableCell>{version.createdAt.toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Badge className={version.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                            {version.isActive ? '当前版本' : '历史版本'}
                          </Badge>
                        </TableCell>
                        <TableCell>{version.description}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {!version.isActive && (
                              <Button variant="outline" size="sm">
                                激活
                              </Button>
                            )}
                            <Button variant="outline" size="sm">
                              查看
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
        </Tabs>

        {/* 删除确认对话框 */}
        <Dialog open={deleteItemId !== null} onOpenChange={(open) => !open && setDeleteItemId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>确认删除</DialogTitle>
              <DialogDescription>
                确定要删除这个项目吗？此操作无法撤销。
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setDeleteItemId(null)}>取消</Button>
              <Button type="button" variant="destructive" onClick={confirmDeleteItem}>确认删除</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}