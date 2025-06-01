'use client';

import { useState, useEffect } from 'react';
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
import { Plus, Edit, Trash2, Save, X, Settings, Calculator, Target, History, ArrowLeft, Play, CheckCircle, XCircle } from 'lucide-react';
import Link from 'next/link';
import { FormulaItem, GradeThreshold, FormulaVersion } from '@/models/formula';
import { DeductionRule, DeductionRecord } from '@/models/deduction';
import { FormulaTooltip } from '@/components/FormulaTooltip';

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
    points: -15,
    description: '商户未取得有效经营许可证进行经营活动',
    recoveryCondition: '证照齐全',
    isActive: true,
    createdAt: new Date('2023-01-01'),
    updatedAt: new Date('2023-01-01')
  },
  {
    _id: '2',
    name: '重复问题',
    points: -15,
    description: '同一问题在短期内多次出现',
    recoveryCondition: '整改完成',
    isActive: true,
    createdAt: new Date('2023-01-02'),
    updatedAt: new Date('2023-01-02')
  },
  {
    _id: '3',
    name: '优质服务',
    points: 10,
    description: '提供优质服务，获得用户好评',
    recoveryCondition: '',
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
    merchantNumber: 'merchant1',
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
    merchantNumber: 'merchant2',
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
  const [deductionRules, setDeductionRules] = useState<DeductionRule[]>([]);
  const [deductionRecords, setDeductionRecords] = useState<DeductionRecord[]>(mockDeductionRecords);
  const [loading, setLoading] = useState(false);
  
  // 公式测试相关状态
  const [showFormulaTest, setShowFormulaTest] = useState(false);
  const [testContext, setTestContext] = useState({
    totalCompanyCapital: 1000000,
    storeCapital: 500000,
    maxTotalCapital: 30000000,
    maxStoreCapital: 10000000,
    currentYear: 2024,
    registrationYear: 2020,
    enterpriseType: '有限责任公司',
    indoorArea: 100,
    outdoorArea: 50,
    baselineArea: 80,
    totalInvestment: 200000,
    depreciationRate: 0.1,
    years: 3,
    area: 100,
    priceType: '调研报告',
    weightedAverage: 0.1,
    chainUnifiedPrice: true,
    unmarkedPriceCount: 0,
    averageRevenue3Years: 500000,
    businessArea: 100,
    baselineEfficiency: 5000,
    dianpingScore: 4.5,
    qingdianpingScore: 4.2,
    secondaryUnitScore: 4.0,
    questionnaireScore: 4.3
  });
  const [testResults, setTestResults] = useState<any>(null);
  const [testLoading, setTestLoading] = useState(false);
  
  const [editingFormulaItem, setEditingFormulaItem] = useState<FormulaItem | null>(null);
  const [editingGradeThreshold, setEditingGradeThreshold] = useState<GradeThreshold | null>(null);
  const [editingDeductionRule, setEditingDeductionRule] = useState<DeductionRule | null>(null);
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('formula-items');
  
  // Form state for deduction rule
  const [ruleForm, setRuleForm] = useState({
    name: '',
    points: 0,
    description: '',
    recoveryCondition: '',
    isActive: true
  });

  // Load data from API
  const loadDeductionRules = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/evaluations/deduction-rules');
      if (response.ok) {
        const data = await response.json();
        setDeductionRules(data.data || []);
      } else {
        console.error('Failed to load deduction rules');
      }
    } catch (error) {
      console.error('Error loading deduction rules:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadFormulaItems = async () => {
    try {
      const response = await fetch('/api/evaluations/formula-items');
      if (response.ok) {
        const data = await response.json();
        setFormulaItems(data.data || []);
      } else {
        console.error('Failed to load formula items');
      }
    } catch (error) {
      console.error('Error loading formula items:', error);
    }
  };

  const loadGradeThresholds = async () => {
    try {
      const response = await fetch('/api/evaluations/grade-thresholds');
      if (response.ok) {
        const data = await response.json();
        setGradeThresholds(data.data || []);
      } else {
        console.error('Failed to load grade thresholds');
      }
    } catch (error) {
      console.error('Error loading grade thresholds:', error);
    }
  };

  useEffect(() => {
    loadDeductionRules();
    loadFormulaItems();
    loadGradeThresholds();
  }, []);

  // Event handlers
  const handleEditFormulaItem = (item: FormulaItem) => {
    setEditingFormulaItem(item);
  };

  const handleEditGradeThreshold = (threshold: GradeThreshold) => {
    setEditingGradeThreshold(threshold);
  };

  const handleEditDeductionRule = (rule: DeductionRule) => {
    setEditingDeductionRule(rule);
    setRuleForm({
      name: rule.name,
      points: rule.points,
      description: rule.description,
      recoveryCondition: rule.recoveryCondition,
      isActive: rule.isActive
    });
  };
  
  const handleNewDeductionRule = () => {
    setEditingDeductionRule({} as any);
    setRuleForm({
      name: '',
      points: 0,
      description: '',
      recoveryCondition: '',
      isActive: true
    });
  };
  
  const resetRuleForm = () => {
    setEditingDeductionRule(null);
    setRuleForm({
      name: '',
      points: 0,
      description: '',
      recoveryCondition: '',
      isActive: true
    });
  };

  const handleDeleteItem = (itemId: string) => {
    setDeleteItemId(itemId);
  };

  const confirmDeleteItem = async () => {
    if (deleteItemId) {
      try {
        setLoading(true);
        
        // Check which type of item it is
        const isDeductionRule = deductionRules.some(rule => rule._id === deleteItemId);
        const isFormulaItem = formulaItems.some(item => item._id === deleteItemId);
        const isGradeThreshold = gradeThresholds.some(threshold => threshold._id === deleteItemId);
        
        if (isDeductionRule) {
          const response = await fetch(`/api/evaluations/deduction-rules?id=${deleteItemId}`, {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
            },
          });
          
          if (response.ok) {
            await loadDeductionRules(); // Reload data
          } else {
            console.error('Failed to delete deduction rule');
            alert('删除减分项规则失败');
          }
        } else if (isFormulaItem) {
          const response = await fetch(`/api/evaluations/formula-items?id=${deleteItemId}`, {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
            },
          });
          
          if (response.ok) {
            await loadFormulaItems(); // Reload data
          } else {
            console.error('Failed to delete formula item');
            alert('删除公式项目失败');
          }
        } else if (isGradeThreshold) {
          const response = await fetch(`/api/evaluations/grade-thresholds?id=${deleteItemId}`, {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
            },
          });
          
          if (response.ok) {
            await loadGradeThresholds(); // Reload data
          } else {
            console.error('Failed to delete grade threshold');
            alert('删除等级阈值失败');
          }
        }
        
        setDeleteItemId(null);
      } catch (error) {
        console.error('Error deleting item:', error);
        alert('删除失败');
      } finally {
        setLoading(false);
      }
    }
  };

  // 公式测试函数
  const handleFormulaTest = async () => {
    setTestLoading(true);
    try {
      const response = await fetch('/api/evaluations/calculate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          context: testContext
        }),
      });

      if (!response.ok) {
        throw new Error('计算失败');
      }

      const result = await response.json();
      setTestResults(result.data);
    } catch (error) {
      console.error('公式测试失败:', error);
      alert('公式测试失败，请检查参数设置');
    } finally {
      setTestLoading(false);
    }
  };

  // 验证单个公式
  const validateFormula = async (formula: string) => {
    try {
      const response = await fetch(`/api/evaluations/calculate/validate?formula=${encodeURIComponent(formula)}`);
      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('公式验证失败:', error);
      return { isValid: false, error: '验证失败' };
    }
  };

  const handleFormulaItemSubmit = async (data: any) => {
    try {
      setLoading(true);
      if (editingFormulaItem && editingFormulaItem._id) {
        // Update existing item
        const response = await fetch(`/api/evaluations/formula-items?id=${editingFormulaItem._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
        
        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            await loadFormulaItems(); // Reload data
            setEditingFormulaItem(null);
          } else {
            throw new Error(result.error || 'Failed to update formula item');
          }
        } else {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to update formula item');
        }
      } else {
        // Create new item
        const response = await fetch('/api/evaluations/formula-items', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
        
        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            await loadFormulaItems(); // Reload data
            setEditingFormulaItem(null);
          } else {
            throw new Error(result.error || 'Failed to create formula item');
          }
        } else {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to create formula item');
        }
      }
    } catch (error) {
      console.error('Error submitting formula item:', error);
      alert(`保存失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleGradeThresholdSubmit = async (data: any) => {
    try {
      setLoading(true);
      if (editingGradeThreshold && editingGradeThreshold._id) {
        // Update existing threshold
        const response = await fetch(`/api/evaluations/grade-thresholds?id=${editingGradeThreshold._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
        
        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            await loadGradeThresholds(); // Reload data
            setEditingGradeThreshold(null);
          } else {
            throw new Error(result.error || 'Failed to update grade threshold');
          }
        } else {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to update grade threshold');
        }
      } else {
        // Create new threshold
        const response = await fetch('/api/evaluations/grade-thresholds', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
        
        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            await loadGradeThresholds(); // Reload data
            setEditingGradeThreshold(null);
          } else {
            throw new Error(result.error || 'Failed to create grade threshold');
          }
        } else {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to create grade threshold');
        }
      }
    } catch (error) {
      console.error('Error submitting grade threshold:', error);
      alert(`保存失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDeductionRuleSubmit = async () => {
    const data = ruleForm;
    try {
      setLoading(true);
      if (editingDeductionRule && editingDeductionRule._id) {
        // Update existing rule
        const response = await fetch(`/api/evaluations/deduction-rules?id=${editingDeductionRule._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
        
        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            await loadDeductionRules(); // Reload data
            resetRuleForm();
          } else {
            throw new Error(result.error || 'Failed to update deduction rule');
          }
        } else {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to update deduction rule');
        }
      } else {
        // Create new rule
        const response = await fetch('/api/evaluations/deduction-rules', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
        
        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            await loadDeductionRules(); // Reload data
            resetRuleForm();
          } else {
            throw new Error(result.error || 'Failed to create deduction rule');
          }
        } else {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to create deduction rule');
        }
      }
    } catch (error) {
      console.error('Error submitting deduction rule:', error);
      // 显示用户友好的错误信息
      alert(`保存失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setLoading(false);
    }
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

        <div className="flex justify-between items-center mb-6">
          <div></div>
          <Button 
            onClick={() => setShowFormulaTest(true)}
            className="flex items-center gap-2"
            variant="outline"
          >
            <Play className="w-4 h-4" />
            公式测试
          </Button>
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
                        <TableCell className="font-mono text-sm">
                          <FormulaTooltip formula={item.formula} />
                        </TableCell>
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
                <Button onClick={handleNewDeductionRule}>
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
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          <div className="flex items-center justify-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                            正在加载数据...
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : deductionRules.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                          暂无加减分项规则，点击上方按钮添加
                        </TableCell>
                      </TableRow>
                    ) : (
                      deductionRules.map((rule) => (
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
                              <Button variant="outline" size="sm" onClick={() => handleEditDeductionRule(rule)} disabled={loading}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="outline" size="sm" className="text-red-600" onClick={() => handleDeleteItem(String(rule._id))} disabled={loading}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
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

        {/* 编辑公式项目对话框 */}
        <Dialog open={editingFormulaItem !== null} onOpenChange={(open) => !open && setEditingFormulaItem(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingFormulaItem?._id ? '编辑公式项目' : '新增公式项目'}</DialogTitle>
              <DialogDescription>
                配置评价计算公式的各个项目
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div>
                <Label htmlFor="formula-name">项目名称</Label>
                <Input
                  id="formula-name"
                  value={editingFormulaItem?.name || ''}
                  onChange={(e) => setEditingFormulaItem(prev => prev ? { ...prev, name: e.target.value } : { name: e.target.value } as any)}
                  placeholder="如：服务态度"
                />
              </div>
              <div>
                <Label htmlFor="formula-category">分类</Label>
                <Input
                  id="formula-category"
                  value={editingFormulaItem?.category || ''}
                  onChange={(e) => setEditingFormulaItem(prev => prev ? { ...prev, category: e.target.value } : { category: e.target.value } as any)}
                  placeholder="如：服务质量"
                />
              </div>
              <div>
                <Label htmlFor="formula-weight">权重</Label>
                <Input
                  id="formula-weight"
                  type="number"
                  step="0.1"
                  min="0"
                  max="1"
                  value={editingFormulaItem?.weight || ''}
                  onChange={(e) => setEditingFormulaItem(prev => prev ? { ...prev, weight: Number(e.target.value) } : { weight: Number(e.target.value) } as any)}
                  placeholder="如：0.3"
                />
              </div>
              <div>
                <Label htmlFor="formula-formula">计算公式</Label>
                <Input
                  id="formula-formula"
                  value={editingFormulaItem?.formula || ''}
                  onChange={(e) => setEditingFormulaItem(prev => prev ? { ...prev, formula: e.target.value } : { formula: e.target.value } as any)}
                  placeholder="如：score * weight"
                />
              </div>
              <div>
                <Label htmlFor="formula-description">描述</Label>
                <Textarea
                  id="formula-description"
                  value={editingFormulaItem?.description || ''}
                  onChange={(e) => setEditingFormulaItem(prev => prev ? { ...prev, description: e.target.value } : { description: e.target.value } as any)}
                  placeholder="详细描述该项目的评价内容"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setEditingFormulaItem(null)} disabled={loading}>
                <X className="w-4 h-4 mr-2" />
                取消
              </Button>
              <Button onClick={() => handleFormulaItemSubmit(editingFormulaItem)} disabled={loading}>
                <Save className="w-4 h-4 mr-2" />
                {loading ? '保存中...' : '保存'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* 编辑等级阈值对话框 */}
        <Dialog open={editingGradeThreshold !== null} onOpenChange={(open) => !open && setEditingGradeThreshold(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingGradeThreshold?._id ? '编辑等级阈值' : '新增等级阈值'}</DialogTitle>
              <DialogDescription>
                设置不同评价等级的分数阈值
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div>
                <Label htmlFor="grade-name">等级名称</Label>
                <Input
                  id="grade-name"
                  value={editingGradeThreshold?.grade || ''}
                  onChange={(e) => setEditingGradeThreshold(prev => prev ? { ...prev, grade: e.target.value } : { grade: e.target.value } as any)}
                  placeholder="如：A+"
                />
              </div>
              <div>
                <Label htmlFor="grade-min">最低分数</Label>
                <Input
                  id="grade-min"
                  type="number"
                  min="0"
                  max="100"
                  value={editingGradeThreshold?.minScore || ''}
                  onChange={(e) => setEditingGradeThreshold(prev => prev ? { ...prev, minScore: Number(e.target.value) } : { minScore: Number(e.target.value) } as any)}
                  placeholder="如：95"
                />
              </div>
              <div>
                <Label htmlFor="grade-max">最高分数</Label>
                <Input
                  id="grade-max"
                  type="number"
                  min="0"
                  max="100"
                  value={editingGradeThreshold?.maxScore || ''}
                  onChange={(e) => setEditingGradeThreshold(prev => prev ? { ...prev, maxScore: Number(e.target.value) } : { maxScore: Number(e.target.value) } as any)}
                  placeholder="如：100"
                />
              </div>
              <div>
                <Label htmlFor="grade-color">颜色</Label>
                <Input
                  id="grade-color"
                  type="color"
                  value={editingGradeThreshold?.color || '#52c41a'}
                  onChange={(e) => setEditingGradeThreshold(prev => prev ? { ...prev, color: e.target.value } : { color: e.target.value } as any)}
                />
              </div>
              <div>
                <Label htmlFor="grade-description">描述</Label>
                <Input
                  id="grade-description"
                  value={editingGradeThreshold?.description || ''}
                  onChange={(e) => setEditingGradeThreshold(prev => prev ? { ...prev, description: e.target.value } : { description: e.target.value } as any)}
                  placeholder="如：优秀"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setEditingGradeThreshold(null)} disabled={loading}>
                <X className="w-4 h-4 mr-2" />
                取消
              </Button>
              <Button onClick={() => handleGradeThresholdSubmit(editingGradeThreshold)} disabled={loading}>
                <Save className="w-4 h-4 mr-2" />
                {loading ? '保存中...' : '保存'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* 编辑加减分项对话框 */}
        <Dialog open={editingDeductionRule !== null} onOpenChange={(open) => !open && resetRuleForm()}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingDeductionRule?._id ? '编辑加减分项' : '新增加减分项'}</DialogTitle>
              <DialogDescription>
                配置评价加分和减分规则
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div>
                <Label htmlFor="rule-name">规则名称</Label>
                <Input
                  id="rule-name"
                  value={ruleForm.name}
                  onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
                  placeholder="如：无证经营"
                />
              </div>
              <div>
                <Label htmlFor="rule-description">规则描述</Label>
                <Textarea
                  id="rule-description"
                  value={ruleForm.description}
                  onChange={(e) => setRuleForm({ ...ruleForm, description: e.target.value })}
                  placeholder="详细描述加减分规则"
                />
              </div>
              <div>
                <Label htmlFor="rule-points">分值（负数为减分，正数为加分）</Label>
                <Input
                  id="rule-points"
                  type="number"
                  value={ruleForm.points}
                  onChange={(e) => setRuleForm({ ...ruleForm, points: Number(e.target.value) })}
                  placeholder="如：-15 或 +10"
                />
              </div>
              <div>
                <Label htmlFor="recovery-condition">恢复条件</Label>
                <Input
                  id="recovery-condition"
                  value={ruleForm.recoveryCondition}
                  onChange={(e) => setRuleForm({ ...ruleForm, recoveryCondition: e.target.value })}
                  placeholder="如：证照齐全"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={resetRuleForm} disabled={loading}>
                <X className="w-4 h-4 mr-2" />
                取消
              </Button>
              <Button onClick={handleDeductionRuleSubmit} disabled={loading}>
                <Save className="w-4 h-4 mr-2" />
                {loading ? '保存中...' : '保存'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* 公式测试对话框 */}
        <Dialog open={showFormulaTest} onOpenChange={setShowFormulaTest}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>公式测试</DialogTitle>
              <DialogDescription>
                输入测试数据，验证公式计算结果
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-6">
              {/* 测试参数输入 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4">
                  <h4 className="font-medium">企业基本信息</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>总公司实缴资金</Label>
                      <Input
                        type="number"
                        value={testContext.totalCompanyCapital}
                        onChange={(e) => setTestContext(prev => ({ ...prev, totalCompanyCapital: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label>本店实缴资金</Label>
                      <Input
                        type="number"
                        value={testContext.storeCapital}
                        onChange={(e) => setTestContext(prev => ({ ...prev, storeCapital: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label>注册年份</Label>
                      <Input
                        type="number"
                        value={testContext.registrationYear}
                        onChange={(e) => setTestContext(prev => ({ ...prev, registrationYear: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label>企业类型</Label>
                      <Input
                        value={testContext.enterpriseType}
                        onChange={(e) => setTestContext(prev => ({ ...prev, enterpriseType: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <h4 className="font-medium">硬件设施</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>室内面积</Label>
                      <Input
                        type="number"
                        value={testContext.indoorArea}
                        onChange={(e) => setTestContext(prev => ({ ...prev, indoorArea: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label>室外面积</Label>
                      <Input
                        type="number"
                        value={testContext.outdoorArea}
                        onChange={(e) => setTestContext(prev => ({ ...prev, outdoorArea: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label>装修设备投入</Label>
                      <Input
                        type="number"
                        value={testContext.totalInvestment}
                        onChange={(e) => setTestContext(prev => ({ ...prev, totalInvestment: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label>经营年数</Label>
                      <Input
                        type="number"
                        value={testContext.years}
                        onChange={(e) => setTestContext(prev => ({ ...prev, years: Number(e.target.value) }))}
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4">
                  <h4 className="font-medium">运营情况</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>近三年均营业额</Label>
                      <Input
                        type="number"
                        value={testContext.averageRevenue3Years}
                        onChange={(e) => setTestContext(prev => ({ ...prev, averageRevenue3Years: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label>经营面积</Label>
                      <Input
                        type="number"
                        value={testContext.businessArea}
                        onChange={(e) => setTestContext(prev => ({ ...prev, businessArea: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label>价格类型</Label>
                      <Input
                        value={testContext.priceType}
                        onChange={(e) => setTestContext(prev => ({ ...prev, priceType: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label>未明码标价次数</Label>
                      <Input
                        type="number"
                        value={testContext.unmarkedPriceCount}
                        onChange={(e) => setTestContext(prev => ({ ...prev, unmarkedPriceCount: Number(e.target.value) }))}
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <h4 className="font-medium">满意度评分</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>大众点评分数</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        max="5"
                        value={testContext.dianpingScore}
                        onChange={(e) => setTestContext(prev => ({ ...prev, dianpingScore: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label>清点评分数</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        max="5"
                        value={testContext.qingdianpingScore}
                        onChange={(e) => setTestContext(prev => ({ ...prev, qingdianpingScore: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label>二级单位评分</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        max="5"
                        value={testContext.secondaryUnitScore}
                        onChange={(e) => setTestContext(prev => ({ ...prev, secondaryUnitScore: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label>问卷评分</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        max="5"
                        value={testContext.questionnaireScore}
                        onChange={(e) => setTestContext(prev => ({ ...prev, questionnaireScore: Number(e.target.value) }))}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 测试按钮 */}
              <div className="flex justify-center">
                <Button 
                  onClick={handleFormulaTest} 
                  disabled={testLoading}
                  className="flex items-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  {testLoading ? '计算中...' : '开始测试'}
                </Button>
              </div>

              {/* 测试结果 */}
              {testResults && (
                <div className="space-y-4">
                  <h4 className="font-medium">测试结果</h4>
                  <div className="grid gap-4">
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <div className="text-lg font-semibold">总分: {testResults.totalScore}</div>
                        <div className="text-sm text-gray-600">等级: {testResults.grade} - {testResults.gradeDescription}</div>
                      </div>
                      <div 
                        className="w-6 h-6 rounded-full"
                        style={{ backgroundColor: testResults.gradeColor }}
                      ></div>
                    </div>
                    
                    <div className="space-y-2">
                      <h5 className="font-medium">各项得分详情</h5>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>项目名称</TableHead>
                            <TableHead>权重</TableHead>
                            <TableHead>得分</TableHead>
                            <TableHead>加权得分</TableHead>
                            <TableHead>公式</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {testResults.itemDetails?.map((item: any, index: number) => (
                            <TableRow key={index}>
                              <TableCell>{item.name}</TableCell>
                              <TableCell>{(item.weight * 100).toFixed(1)}%</TableCell>
                              <TableCell>{item.score}</TableCell>
                              <TableCell>{item.weightedScore}</TableCell>
                              <TableCell className="max-w-xs">
                                <FormulaTooltip formula={item.formula} className="truncate" />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="flex justify-end space-x-2 mt-6">
              <Button variant="outline" onClick={() => setShowFormulaTest(false)}>
                关闭
              </Button>
            </div>
          </DialogContent>
        </Dialog>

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