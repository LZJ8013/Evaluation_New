'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Edit, Trash2, Save, X, Settings, Calculator, Target, History } from 'lucide-react'
import { FormulaItem, GradeThreshold, FormulaVersion } from '@/models/formula'
import { DeductionRule, DeductionRecord, DeductionType } from '@/models/deduction'
import AdminNav from '@/components/admin-nav'

// 模拟数据
const mockFormulaItems: FormulaItem[] = [
  {
    _id: 'mock-formula-item-1', // Replace with actual ObjectId when integrated with backend
    code: 'ENTERPRISE_STRENGTH',
    name: '企业实力',
    description: '企业注册资本、经营年限、资质等级等综合评估',
    weight: 22,
    category: 'CORE',
    formula: 'registeredCapital * 0.4 + operatingYears * 0.3 + qualificationLevel * 0.3',
    isActive: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    _id: 'mock-formula-item-2', // Replace with actual ObjectId when integrated with backend
    code: 'HARDWARE_FACILITIES',
    name: '硬件设施',
    description: '店面装修、设备配置、环境卫生等硬件条件评估',
    weight: 10,
    category: 'CORE',
    formula: 'decoration * 0.4 + equipment * 0.4 + hygiene * 0.2',
    isActive: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    _id: 'mock-formula-item-3', // Replace with actual ObjectId when integrated with backend
    code: 'OPERATION_STATUS',
    name: '运营情况',
    description: '销售业绩、客户满意度、服务质量等运营指标评估',
    weight: 68,
    category: 'CORE',
    formula: 'salesPerformance * 0.5 + customerSatisfaction * 0.3 + serviceQuality * 0.2',
    isActive: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  }
]

const mockGradeThresholds: GradeThreshold[] = [
  {
    _id: 'mock-threshold-1', // Replace with actual ObjectId when integrated with backend
    grade: 'A',
    minScore: 90,
    maxScore: 100,
    description: '优秀',
    color: '#22c55e',
    isActive: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    _id: 'mock-threshold-2', // Replace with actual ObjectId when integrated with backend
    grade: 'B',
    minScore: 80,
    maxScore: 89,
    description: '良好',
    color: '#3b82f6',
    isActive: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    _id: 'mock-threshold-3', // Replace with actual ObjectId when integrated with backend
    grade: 'C',
    minScore: 70,
    maxScore: 79,
    description: '合格',
    color: '#f59e0b',
    isActive: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    _id: 'mock-threshold-4', // Replace with actual ObjectId when integrated with backend
    grade: 'D',
    minScore: 0,
    maxScore: 69,
    description: '不合格',
    color: '#ef4444',
    isActive: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  }
]

const mockFormulaVersions: FormulaVersion[] = [
  {
    _id: 'mock-version-1', // Replace with actual ObjectId when integrated with backend
    version: 'v1.0',
    name: '初始版本',
    description: '清华大学商贸项目考核评定体系初始版本',
    formulaItems: mockFormulaItems.map(item => item._id!),
    gradeThresholds: mockGradeThresholds.map(threshold => threshold._id!),
    isActive: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  }
]

// 减分规则模拟数据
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
  }
]

// 减分记录模拟数据
const mockDeductionRecords: DeductionRecord[] = [
  {
    _id: { toString: () => '1' } as any,
    batchId: '2023-spring',
    merchantId: '1',
    merchantName: '金鼎轩酒楼',
    ruleId: '1',
    ruleName: '无证经营',
    points: -15,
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
    description: '卫生问题多次整改不到位',
    status: 'recovered',
    recoveredAt: new Date('2023-09-20'),
    recoveryNotes: '已完成整改并通过复查',
    recorder: '李四',
    recordedAt: new Date('2023-06-10'),
    createdAt: new Date('2023-06-10'),
    updatedAt: new Date('2023-09-20')
  }
]

export default function FormulaSettingsPage() {
  const [formulaItems, setFormulaItems] = useState<FormulaItem[]>(mockFormulaItems)
  const [gradeThresholds, setGradeThresholds] = useState<GradeThreshold[]>(mockGradeThresholds)
  const [formulaVersions, setFormulaVersions] = useState<FormulaVersion[]>(mockFormulaVersions)
  const [deductionRules, setDeductionRules] = useState<DeductionRule[]>(mockDeductionRules)
  const [deductionRecords, setDeductionRecords] = useState<DeductionRecord[]>(mockDeductionRecords)
  const [activeTab, setActiveTab] = useState('items')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<FormulaItem | null>(null)
  const [editingThreshold, setEditingThreshold] = useState<GradeThreshold | null>(null)
  const [editingVersion, setEditingVersion] = useState<FormulaVersion | null>(null)
  const [editingRule, setEditingRule] = useState<DeductionRule | null>(null)
  const [editingRecord, setEditingRecord] = useState<DeductionRecord | null>(null)

  // 公式项表单状态
  const [itemForm, setItemForm] = useState({
    code: '',
    name: '',
    description: '',
    weight: 0,
    category: 'CORE' as 'CORE' | 'DEDUCTION',
    formula: ''
  })

  // 等级阈值表单状态
  const [thresholdForm, setThresholdForm] = useState({
    grade: '',
    minScore: 0,
    maxScore: 0,
    description: '',
    color: '#000000'
  })

  // 版本表单状态
  const [versionForm, setVersionForm] = useState({
    version: '',
    name: '',
    description: ''
  })

  // 减分规则表单状态
  const [ruleForm, setRuleForm] = useState({
    type: 'no_license' as DeductionType,
    name: '',
    description: '',
    points: 0,
    recoveryCondition: '',
    recoveryPeriod: ''
  })

  // 减分记录表单状态
  const [recordForm, setRecordForm] = useState({
    batchId: '',
    merchantId: '',
    merchantName: '',
    ruleId: '',
    ruleName: '',
    points: 0,
    description: '',
    evidence: '',
    recorder: ''
  })

  const handleEditItem = (item: FormulaItem) => {
    setEditingItem(item)
    setItemForm({
      code: item.code,
      name: item.name,
      description: item.description || '', // Provide default empty string if undefined
      weight: item.weight,
      category: item.category,
      formula: item.formula
    })
    setIsDialogOpen(true)
  }

  const handleEditThreshold = (threshold: GradeThreshold) => {
    setEditingThreshold(threshold)
    setThresholdForm({
      grade: threshold.grade,
      minScore: threshold.minScore,
      maxScore: threshold.maxScore,
      description: threshold.description || '', // Provide default empty string if undefined
      color: threshold.color || '' // Provide default empty string if undefined
    })
    setIsDialogOpen(true)
  }

  const handleEditVersion = (version: FormulaVersion) => {
    setEditingVersion(version)
    setVersionForm({
      version: version.version,
      name: version.name,
      description: version.description || '' // Provide default empty string if undefined
    })
    setIsDialogOpen(true)
  }

  const handleSaveItem = () => {
    if (editingItem) {
      // 更新现有项
      setFormulaItems(items => 
        items.map(item => 
          item._id === editingItem._id 
            ? { ...item, ...itemForm, updatedAt: new Date() }
            : item
        )
      )
    } else {
      // 创建新项
      const newItem: FormulaItem = {
        _id: Date.now().toString(),
        ...itemForm,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
      setFormulaItems(items => [...items, newItem])
    }
    resetForm()
  }

  const handleSaveThreshold = () => {
    if (editingThreshold) {
      // 更新现有阈值
      setGradeThresholds(thresholds => 
        thresholds.map(threshold => 
          threshold._id === editingThreshold._id 
            ? { ...threshold, ...thresholdForm, updatedAt: new Date() }
            : threshold
        )
      )
    } else {
      // 创建新阈值
      const newThreshold: GradeThreshold = {
        _id: Date.now().toString(),
        ...thresholdForm,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
      setGradeThresholds(thresholds => [...thresholds, newThreshold])
    }
    resetForm()
  }

  const handleSaveVersion = () => {
    if (editingVersion) {
      // 更新现有版本
      setFormulaVersions(versions => 
        versions.map(version => 
          version._id === editingVersion._id 
            ? { ...version, ...versionForm, updatedAt: new Date() }
            : version
        )
      )
    } else {
      // 创建新版本
      const newVersion: FormulaVersion = {
        _id: Date.now().toString(),
        ...versionForm,
        formulaItems: formulaItems.map(item => item._id!),
        gradeThresholds: gradeThresholds.map(threshold => threshold._id!),
        isActive: false,
        createdAt: new Date(),
        updatedAt: new Date()
      }
      setFormulaVersions(versions => [...versions, newVersion])
    }
    resetForm()
  }

  const resetForm = () => {
    setIsDialogOpen(false)
    setEditingItem(null)
    setEditingThreshold(null)
    setEditingVersion(null)
    setItemForm({ code: '', name: '', description: '', weight: 0, category: 'CORE', formula: '' })
    setThresholdForm({ grade: '', minScore: 0, maxScore: 0, description: '', color: '#000000' })
    setVersionForm({ version: '', name: '', description: '' })
  }

  const handleDeleteItem = (id: string) => {
    setFormulaItems(items => items.filter(item => item._id !== id))
  }

  const handleDeleteThreshold = (id: string) => {
    setGradeThresholds(thresholds => thresholds.filter(threshold => threshold._id !== id))
  }

  const handleDeleteVersion = (id: string) => {
    setFormulaVersions(versions => versions.filter(version => version._id !== id))
  }

  const handleActivateVersion = (id: string) => {
    setFormulaVersions(versions => 
      versions.map(version => ({
        ...version,
        isActive: version._id === id
      }))
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">评价参数设置</h1>
            <p className="text-gray-600 mt-2">管理评价公式、等级阈值和版本配置</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="bg-white">
              <Calculator className="w-4 h-4 mr-2" />
              公式预览
            </Button>
            <Button className="bg-blue-500 hover:bg-blue-600">
              <Save className="w-4 h-4 mr-2" />
              保存配置
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-white">
            <TabsTrigger value="items" className="flex items-center gap-2">
              <Calculator className="w-4 h-4" />
              公式项目
            </TabsTrigger>
            <TabsTrigger value="thresholds" className="flex items-center gap-2">
              <Target className="w-4 h-4" />
              等级阈值
            </TabsTrigger>
            <TabsTrigger value="deductions" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              加减分项
            </TabsTrigger>
            <TabsTrigger value="versions" className="flex items-center gap-2">
              <History className="w-4 h-4" />
              版本管理
            </TabsTrigger>
          </TabsList>

        {/* 公式项目 */}
        <TabsContent value="items" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">公式项目管理</h2>
            <Dialog open={isDialogOpen && activeTab === 'items'} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => { setEditingItem(null); setActiveTab('items'); }}>
                  <Plus className="w-4 h-4 mr-2" />
                  添加公式项
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>{editingItem ? '编辑公式项' : '添加公式项'}</DialogTitle>
                  <DialogDescription>
                    配置评价公式的各个组成项目
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="code">代码</Label>
                      <Input
                        id="code"
                        value={itemForm.code}
                        onChange={(e) => setItemForm({ ...itemForm, code: e.target.value })}
                        placeholder="如：ENTERPRISE_STRENGTH"
                      />
                    </div>
                    <div>
                      <Label htmlFor="name">名称</Label>
                      <Input
                        id="name"
                        value={itemForm.name}
                        onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                        placeholder="如：企业实力"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">描述</Label>
                    <Textarea
                      id="description"
                      value={itemForm.description}
                      onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                      placeholder="详细描述该公式项的评估内容"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="weight">权重 (%)</Label>
                      <Input
                        id="weight"
                        type="number"
                        value={itemForm.weight}
                        onChange={(e) => setItemForm({ ...itemForm, weight: Number(e.target.value) })}
                        placeholder="如：22"
                      />
                    </div>
                    <div>
                      <Label htmlFor="category">类别</Label>
                      <Select value={itemForm.category} onValueChange={(value: 'CORE' | 'DEDUCTION') => setItemForm({ ...itemForm, category: value })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CORE">核心评分</SelectItem>
                          <SelectItem value="DEDUCTION">加减分项</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="formula">计算公式</Label>
                    <Textarea
                      id="formula"
                      value={itemForm.formula}
                      onChange={(e) => setItemForm({ ...itemForm, formula: e.target.value })}
                      placeholder="如：registeredCapital * 0.4 + operatingYears * 0.3 + qualificationLevel * 0.3"
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={resetForm}>
                    <X className="w-4 h-4 mr-2" />
                    取消
                  </Button>
                  <Button onClick={handleSaveItem}>
                    <Save className="w-4 h-4 mr-2" />
                    保存
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4">
            {formulaItems.map((item) => (
              <Card key={item._id?.toString()}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {item.name}
                        <Badge variant={item.category === 'CORE' ? 'default' : 'secondary'}>
                          {item.category === 'CORE' ? '核心' : '减分'}
                        </Badge>
                        <Badge variant="outline">{item.weight}%</Badge>
                      </CardTitle>
                      <CardDescription>{item.description}</CardDescription>
                    </div>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => handleEditItem(item)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDeleteItem(item._id?.toString()!)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="bg-gray-50 p-3 rounded-md">
                    <p className="text-sm font-mono">{item.formula}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* 等级阈值 */}
        <TabsContent value="thresholds" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">等级阈值管理</h2>
            <Dialog open={isDialogOpen && activeTab === 'thresholds'} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => { setEditingThreshold(null); setActiveTab('thresholds'); }}>
                  <Plus className="w-4 h-4 mr-2" />
                  添加等级
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingThreshold ? '编辑等级阈值' : '添加等级阈值'}</DialogTitle>
                  <DialogDescription>
                    配置评分等级的分数范围和显示样式
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="grade">等级</Label>
                      <Input
                        id="grade"
                        value={thresholdForm.grade}
                        onChange={(e) => setThresholdForm({ ...thresholdForm, grade: e.target.value })}
                        placeholder="如：A"
                      />
                    </div>
                    <div>
                      <Label htmlFor="description">描述</Label>
                      <Input
                        id="description"
                        value={thresholdForm.description}
                        onChange={(e) => setThresholdForm({ ...thresholdForm, description: e.target.value })}
                        placeholder="如：优秀"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="minScore">最低分数</Label>
                      <Input
                        id="minScore"
                        type="number"
                        value={thresholdForm.minScore}
                        onChange={(e) => setThresholdForm({ ...thresholdForm, minScore: Number(e.target.value) })}
                        placeholder="如：90"
                      />
                    </div>
                    <div>
                      <Label htmlFor="maxScore">最高分数</Label>
                      <Input
                        id="maxScore"
                        type="number"
                        value={thresholdForm.maxScore}
                        onChange={(e) => setThresholdForm({ ...thresholdForm, maxScore: Number(e.target.value) })}
                        placeholder="如：100"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="color">颜色</Label>
                    <Input
                      id="color"
                      type="color"
                      value={thresholdForm.color}
                      onChange={(e) => setThresholdForm({ ...thresholdForm, color: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={resetForm}>
                    <X className="w-4 h-4 mr-2" />
                    取消
                  </Button>
                  <Button onClick={handleSaveThreshold}>
                    <Save className="w-4 h-4 mr-2" />
                    保存
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>等级</TableHead>
                <TableHead>描述</TableHead>
                <TableHead>分数范围</TableHead>
                <TableHead>颜色</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {gradeThresholds.map((threshold) => (
                <TableRow key={threshold._id?.toString()}>
                  <TableCell>
                    <Badge style={{ backgroundColor: threshold.color, color: 'white' }}>
                      {threshold.grade}
                    </Badge>
                  </TableCell>
                  <TableCell>{threshold.description}</TableCell>
                  <TableCell>{threshold.minScore} - {threshold.maxScore}</TableCell>
                  <TableCell>
                    <div 
                      className="w-6 h-6 rounded-full border" 
                      style={{ backgroundColor: threshold.color }}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => handleEditThreshold(threshold)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDeleteThreshold(threshold._id?.toString()!)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        {/* 加减分项管理 */}
        <TabsContent value="deductions" className="space-y-6">
          <div className="grid gap-6">
            {/* 减分规则管理 */}
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>减分规则管理</CardTitle>
                    <CardDescription>管理评价减分项规则</CardDescription>
                  </div>
                  <Dialog open={isDialogOpen && activeTab === 'deductions' && editingRule !== undefined} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button onClick={() => { setEditingRule(null); setActiveTab('deductions'); }}>
                        <Plus className="w-4 h-4 mr-2" />
                        添加减分规则
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>{editingRule ? '编辑减分规则' : '添加减分规则'}</DialogTitle>
                        <DialogDescription>
                          配置评价减分项规则
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div>
                          <Label htmlFor="rule-type">减分类型</Label>
                          <Select value={ruleForm.type} onValueChange={(value: DeductionType) => setRuleForm({ ...ruleForm, type: value })}>
                            <SelectTrigger>
                              <SelectValue placeholder="选择减分类型" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="no_license">无证经营</SelectItem>
                              <SelectItem value="repeated_issue">重复问题</SelectItem>
                              <SelectItem value="inspection_resistance">抗拒检查</SelectItem>
                              <SelectItem value="food_safety">食品安全事故</SelectItem>
                              <SelectItem value="custom">自定义</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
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
                            placeholder="详细描述减分规则"
                          />
                        </div>
                        <div>
                          <Label htmlFor="rule-points">减分分值</Label>
                          <Input
                            id="rule-points"
                            type="number"
                            value={ruleForm.points}
                            onChange={(e) => setRuleForm({ ...ruleForm, points: Number(e.target.value) })}
                            placeholder="如：-15"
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
                        <div>
                          <Label htmlFor="recovery-period">恢复期限</Label>
                          <Input
                            id="recovery-period"
                            value={ruleForm.recoveryPeriod}
                            onChange={(e) => setRuleForm({ ...ruleForm, recoveryPeriod: e.target.value })}
                            placeholder="如：次年免除"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" onClick={resetForm}>
                          <X className="w-4 h-4 mr-2" />
                          取消
                        </Button>
                        <Button onClick={() => {}}>
                          <Save className="w-4 h-4 mr-2" />
                          保存
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>规则名称</TableHead>
                      <TableHead>类型</TableHead>
                      <TableHead>减分分值</TableHead>
                      <TableHead>恢复条件</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deductionRules.map((rule) => (
                      <TableRow key={rule._id?.toString()}>
                        <TableCell className="font-medium">{rule.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {rule.type === 'no_license' ? '无证经营' :
                             rule.type === 'repeated_issue' ? '重复问题' :
                             rule.type === 'inspection_resistance' ? '抗拒检查' :
                             rule.type === 'food_safety' ? '食品安全事故' : '自定义'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-red-600 font-medium">{rule.points}</span>
                        </TableCell>
                        <TableCell>{rule.recoveryCondition}</TableCell>
                        <TableCell>
                          <Badge variant={rule.isActive ? 'default' : 'secondary'}>
                            {rule.isActive ? '启用' : '禁用'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button variant="outline" size="sm" onClick={() => {}}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => {}}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* 减分记录管理 */}
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>减分记录管理</CardTitle>
                    <CardDescription>查看和管理商户减分记录</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>商户名称</TableHead>
                      <TableHead>减分项</TableHead>
                      <TableHead>减分分值</TableHead>
                      <TableHead>记录时间</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deductionRecords.map((record) => (
                      <TableRow key={record._id?.toString()}>
                        <TableCell className="font-medium">{record.merchantName}</TableCell>
                        <TableCell>{record.ruleName}</TableCell>
                        <TableCell>
                          <span className="text-red-600 font-medium">{record.points}</span>
                        </TableCell>
                        <TableCell>{record.recordedAt.toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Badge variant={record.status === 'active' ? 'destructive' : 'default'}>
                            {record.status === 'active' ? '生效中' : '已恢复'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button variant="outline" size="sm" onClick={() => {}}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            {record.status === 'active' && (
                              <Button variant="outline" size="sm" onClick={() => {}}>
                                恢复
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 版本管理 */}
        <TabsContent value="versions" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">版本管理</h2>
            <Dialog open={isDialogOpen && activeTab === 'versions'} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => { setEditingVersion(null); setActiveTab('versions'); }}>
                  <Plus className="w-4 h-4 mr-2" />
                  创建版本
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingVersion ? '编辑版本' : '创建新版本'}</DialogTitle>
                  <DialogDescription>
                    创建或编辑公式配置版本
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div>
                    <Label htmlFor="version">版本号</Label>
                    <Input
                      id="version"
                      value={versionForm.version}
                      onChange={(e) => setVersionForm({ ...versionForm, version: e.target.value })}
                      placeholder="如：v1.1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="name">版本名称</Label>
                    <Input
                      id="name"
                      value={versionForm.name}
                      onChange={(e) => setVersionForm({ ...versionForm, name: e.target.value })}
                      placeholder="如：优化版本"
                    />
                  </div>
                  <div>
                    <Label htmlFor="description">版本描述</Label>
                    <Textarea
                      id="description"
                      value={versionForm.description}
                      onChange={(e) => setVersionForm({ ...versionForm, description: e.target.value })}
                      placeholder="描述此版本的主要变更内容"
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={resetForm}>
                    <X className="w-4 h-4 mr-2" />
                    取消
                  </Button>
                  <Button onClick={handleSaveVersion}>
                    <Save className="w-4 h-4 mr-2" />
                    保存
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4">
            {formulaVersions.map((version) => (
              <Card key={version._id?.toString()}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {version.name}
                        <Badge variant="outline">{version.version}</Badge>
                        {version.isActive && (
                          <Badge variant="default">当前版本</Badge>
                        )}
                      </CardTitle>
                      <CardDescription>{version.description}</CardDescription>
                    </div>
                    <div className="flex space-x-2">
                      {!version.isActive && (
                        <Button variant="outline" size="sm" onClick={() => handleActivateVersion(version._id?.toString()!)}>
                          <Settings className="w-4 h-4 mr-2" />
                          激活
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => handleEditVersion(version)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDeleteVersion(version._id?.toString()!)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-gray-600">
                    <p>包含 {version.formulaItems.length} 个公式项，{version.gradeThresholds.length} 个等级阈值</p>
                    <p>创建时间：{version.createdAt.toLocaleDateString()}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
      </div>
    </div>
  )
}