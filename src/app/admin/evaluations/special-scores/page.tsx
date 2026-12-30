'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Plus, Save, Search, X, Trash2, Edit, Eye, Filter } from 'lucide-react'
import { cn } from '@/lib/utils'
import AdminNav from '@/components/admin-nav'
import { SpecialScoreEntry, SpecialScoreItem, CreateSpecialScoreEntryInput } from '@/models/special-score-entry'
import { DeductionRule } from '@/models/deduction'
import { Merchant } from '@/models/merchant'
import { EvaluationBatch } from '@/models/evaluation'
import { getBatchUiStateLabel, isBatchEditable } from '@/lib/evaluation-batch-state'

// 加分规则接口（临时，后续可能需要创建专门的加分规则模型）
interface BonusRule {
  _id: string
  name: string
  description: string
  points: number
  isActive: boolean
}

export default function SpecialScoresPage() {
  const router = useRouter()
  const [entries, setEntries] = useState<SpecialScoreEntry[]>([])
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [deductionRules, setDeductionRules] = useState<DeductionRule[]>([])
  const [bonusRules, setBonusRules] = useState<BonusRule[]>([])
  const [evaluationBatches, setEvaluationBatches] = useState<EvaluationBatch[]>([])
  const [currentUser, setCurrentUser] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<SpecialScoreEntry | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchField, setSearchField] = useState('name')
  // 当前操作的批次：专项分录入必须落在具体批次下，历史批次只读
  const [selectedBatchId, setSelectedBatchId] = useState('')
  const [rosterMerchants, setRosterMerchants] = useState<Merchant[]>([])

  const [selectedStatus, setSelectedStatus] = useState('')
  const [selectedMerchant, setSelectedMerchant] = useState<Merchant | null>(null)
  const [isMerchantSelectDialogOpen, setIsMerchantSelectDialogOpen] = useState(false)
  
  // 表单状态
  const [formData, setFormData] = useState<Partial<CreateSpecialScoreEntryInput>>({
    batchId: '',
    merchantNumber: '',
    merchantName: '',
    evaluationDate: new Date(),
    evaluationPeriod: '',
    scoreItems: [],
    entryPerson: '',
    remarks: ''
  })
  
  const [currentScoreItem, setCurrentScoreItem] = useState<Partial<SpecialScoreItem>>({
    ruleId: '',
    ruleName: '',
    ruleType: 'deduction',
    points: 0,
    description: '',
    evidence: ''
  })

  // 加载数据
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [entriesRes, merchantsRes, deductionRulesRes, batchesRes] = await Promise.all([
        fetch('/api/evaluations/special-scores?limit=1000'),
        fetch('/api/merchants'),
        fetch('/api/evaluations/deduction-rules'),
        fetch('/api/evaluations/batches')
      ])
      
      if (entriesRes.ok) {
        const entriesData = await entriesRes.json()
        setEntries(entriesData.data?.entries || [])
      }
      
      if (merchantsRes.ok) {
        const merchantsData = await merchantsRes.json()
        setMerchants(merchantsData.data || [])
      }
      
      if (deductionRulesRes.ok) {
        const deductionRulesData = await deductionRulesRes.json()
        const allRules = deductionRulesData.data || []
        
        // 分离减分项和加分项
        const deductionItems = allRules.filter((rule: any) => rule.points < 0)
        const bonusItems = allRules.filter((rule: any) => rule.points > 0)
        
        setDeductionRules(deductionItems)
        setBonusRules(bonusItems)
      }
      
      let loadedBatches: EvaluationBatch[] = []
      if (batchesRes.ok) {
        const batchesData = await batchesRes.json()
        loadedBatches = Array.isArray(batchesData) ? batchesData : batchesData.data || []
        setEvaluationBatches(loadedBatches)
      }
      
      // 获取当前用户信息
      let currentUserName = '系统用户'
      try {
        const userRes = await fetch('/api/auth/me')
        if (userRes.ok) {
          const userData = await userRes.json()
          currentUserName = userData.username || '系统用户'
          setCurrentUser(currentUserName)
        } else {
          setCurrentUser(currentUserName)
        }
      } catch (error) {
        setCurrentUser(currentUserName)
      }
      
      // 初始化表单数据，设置默认的评价批次为最新的活跃批次
      const activeBatches = loadedBatches.filter(batch => batch.status === 'active')
      if (activeBatches.length > 0) {
        // 按创建时间排序，选择最新的批次
        const latestBatch = activeBatches.sort((a, b) => {
          const dateA = new Date(a.createdAt || a.startDate)
          const dateB = new Date(b.createdAt || b.startDate)
          return dateB.getTime() - dateA.getTime()
        })[0]
        
        setFormData({
          batchId: latestBatch.batchId,
          merchantNumber: '',
          merchantName: '',
          evaluationDate: new Date(),
          evaluationPeriod: latestBatch.name,
          scoreItems: [],
          entryPerson: currentUserName,
          remarks: ''
        })
      } else {
        setFormData({
          batchId: '',
          merchantNumber: '',
          merchantName: '',
          evaluationDate: new Date(),
          evaluationPeriod: '',
          scoreItems: [],
          entryPerson: currentUserName,
          remarks: ''
        })
      }
    } catch (error) {
      console.error('加载数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  // 默认选中当前进行中的批次；历史批次仍可在下拉中查看（只读）
  useEffect(() => {
    if (selectedBatchId || evaluationBatches.length === 0) return
    const editable = evaluationBatches.filter((batch) => isBatchEditable(batch))
    const pool = editable.length > 0 ? editable : evaluationBatches
    const pick = [...pool].sort(
      (a: any, b: any) =>
        new Date(b.startDate || b.createdAt || 0).getTime() -
        new Date(a.startDate || a.createdAt || 0).getTime()
    )[0]
    if (pick) setSelectedBatchId(String(pick._id))
  }, [evaluationBatches, selectedBatchId])

  // 按当前批次所属年度+学期加载名册，避免把其他学期商户选进来
  useEffect(() => {
    const batch = evaluationBatches.find((item) => String(item._id) === selectedBatchId)
    if (!batch) {
      setRosterMerchants([])
      return
    }
    const semester = String(batch.semester || '') === 'autumn' ? 'autumn' : 'spring'
    fetch(`/api/merchants?year=${batch.year}&semester=${semester}`)
      .then((res) => res.json())
      .then((json) => setRosterMerchants(json.data || []))
      .catch((error) => console.error('加载批次名册失败:', error))
  }, [selectedBatchId, evaluationBatches])

  const currentBatch = evaluationBatches.find((batch) => String(batch._id) === selectedBatchId) || null
  const readOnly = !!currentBatch && !isBatchEditable(currentBatch)
  const batchAliases = currentBatch
    ? [String(currentBatch._id), (currentBatch as any).batchId].filter(Boolean)
    : []
  const batchEntries = batchAliases.length
    ? entries.filter((entry) => batchAliases.includes(String(entry.batchId || '')))
    : entries

  // 添加分数项目
  const handleAddScoreItem = () => {
    if (!currentScoreItem.ruleId || !currentScoreItem.description) {
      alert('请填写完整的分数项目信息')
      return
    }
    
    const newItem: SpecialScoreItem = {
      ruleId: currentScoreItem.ruleId!,
      ruleName: currentScoreItem.ruleName!,
      ruleType: currentScoreItem.ruleType!,
      points: currentScoreItem.points!,
      description: currentScoreItem.description!,
      evidence: currentScoreItem.evidence,
      status: 'active'
    }
    
    setFormData(prev => ({
      ...prev,
      scoreItems: [...(prev.scoreItems || []), newItem]
    }))
    
    // 重置当前分数项目
    setCurrentScoreItem({
      ruleId: '',
      ruleName: '',
      ruleType: 'deduction',
      points: 0,
      description: '',
      evidence: ''
    })
  }

  // 删除分数项目
  const handleRemoveScoreItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      scoreItems: prev.scoreItems?.filter((_, i) => i !== index) || []
    }))
  }

  // 选择规则时自动填充信息
  const handleRuleSelect = (ruleId: string, ruleType: 'deduction' | 'bonus') => {
    let rule: DeductionRule | BonusRule | undefined
    
    if (ruleType === 'deduction') {
      rule = deductionRules.find(r => r._id === ruleId)
    } else {
      rule = bonusRules.find(r => r._id === ruleId)
    }
    
    if (rule) {
      setCurrentScoreItem(prev => ({
        ...prev,
        ruleId,
        ruleName: rule!.name,
        ruleType,
        points: ruleType === 'deduction' ? -Math.abs(rule!.points) : Math.abs(rule!.points)
      }))
    }
  }

  // 重置表单数据
  const resetFormData = () => {
    setFormData({
      batchId: currentBatch ? (currentBatch as any).batchId : '',
      merchantNumber: '',
      merchantName: '',
      evaluationDate: new Date(),
      evaluationPeriod: currentBatch?.name || '',
      scoreItems: [],
      entryPerson: currentUser || '系统用户',
      remarks: ''
    })
    setSelectedMerchant(null)
  }

  // 创建专项分数录入
  const handleCreateEntry = async () => {
    try {
      if (readOnly) {
        alert('该批次已结束或已归档，专项分只读，不能新增')
        return
      }
      if (!formData.batchId) {
        alert('请先选择进行中的评价批次')
        return
      }
      if (!formData.merchantNumber) {
        alert('请选择商户')
        return
      }
      if (!formData.entryPerson) {
        alert('录入人信息缺失，请刷新页面重试')
        return
      }
      if (!formData.scoreItems || formData.scoreItems.length === 0) {
        alert('请至少添加一个分数项目')
        return
      }
      
      const response = await fetch('/api/evaluations/special-scores', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })
      
      if (response.ok) {
        alert('专项分数录入创建成功')
        setIsCreateDialogOpen(false)
        loadData()
        // 重置表单
        resetFormData()
      } else {
        const errorData = await response.json()
        alert(`创建失败: ${errorData.error}`)
      }
    } catch (error) {
      console.error('创建专项分数录入失败:', error)
      alert('创建失败，请重试')
    }
  }

  // 删除专项分数录入
  const handleDeleteEntry = async (entryId: string) => {
    if (!confirm('确定要删除这条专项分数录入吗？')) {
      return
    }
    
    try {
      const response = await fetch(`/api/evaluations/special-scores/${entryId}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        alert('删除成功')
        loadData()
      } else {
        const errorData = await response.json()
        alert(`删除失败: ${errorData.error}`)
      }
    } catch (error) {
      console.error('删除专项分数录入失败:', error)
      alert('删除失败，请重试')
    }
  }

  // 选择商户并跳转到填报页面
  const handleSelectMerchant = (merchant: Merchant) => {
    setIsMerchantSelectDialogOpen(false)
    router.push(`/admin/evaluations/special-scores/new?merchantId=${merchant._id?.toString()}`)
  }

  // 快速录入 - 选择商户后直接在当前页面录入（批次固定为当前所选批次）
  const handleQuickEntry = (merchant: Merchant) => {
    if (readOnly) {
      alert('该批次已结束或已归档，专项分只读，不能新增')
      return
    }
    setSelectedMerchant(merchant)
    setFormData(prev => ({
      ...prev,
      batchId: currentBatch ? (currentBatch as any).batchId : prev.batchId,
      evaluationPeriod: currentBatch?.name || prev.evaluationPeriod,
      merchantNumber: merchant.merchantNumber || '',
      merchantName: merchant.name || '',
      entryPerson: currentUser || '系统用户',
      evaluationDate: new Date()
    }))
    setIsMerchantSelectDialogOpen(false)
    setIsCreateDialogOpen(true)
  }

  // 重置筛选条件
  const handleResetFilters = () => {
    setSearchTerm('')
    setSearchField('name')
    setSelectedStatus('')
  }

  // 查看专项分数录入详情
  const handleViewEntry = (entry: SpecialScoreEntry) => {
    setEditingEntry(entry)
    // 填充表单数据用于查看
    setFormData({
      batchId: entry.batchId,
      merchantNumber: entry.merchantNumber,
      merchantName: entry.merchantName,
      evaluationDate: new Date(entry.evaluationDate),
      evaluationPeriod: entry.evaluationPeriod,
      scoreItems: entry.scoreItems,
      entryPerson: entry.entryInfo.entryPerson,
      remarks: entry.remarks
    })
    setIsEditDialogOpen(true)
  }

  // 编辑专项分数录入
  const handleEditEntry = (entry: SpecialScoreEntry) => {
    setEditingEntry(entry)
    // 填充表单数据用于编辑
    setFormData({
      batchId: entry.batchId,
      merchantNumber: entry.merchantNumber,
      merchantName: entry.merchantName,
      evaluationDate: new Date(entry.evaluationDate),
      evaluationPeriod: entry.evaluationPeriod,
      scoreItems: entry.scoreItems,
      entryPerson: entry.entryInfo.entryPerson,
      remarks: entry.remarks
    })
    setIsEditDialogOpen(true)
  }

  // 更新专项分数录入
  const handleUpdateEntry = async () => {
    if (!editingEntry?._id) return
    
    try {
      const response = await fetch(`/api/evaluations/special-scores/${editingEntry._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })
      
      if (response.ok) {
        alert('更新成功')
        setIsEditDialogOpen(false)
        setEditingEntry(null)
        loadData()
        resetFormData()
      } else {
        const errorData = await response.json()
        alert(`更新失败: ${errorData.error}`)
      }
    } catch (error) {
      console.error('更新专项分数录入失败:', error)
      alert('更新失败，请重试')
    }
  }


  
  // 计算过滤后的商户（只取当前批次名册，避免跨学期选错商户）
  const merchantPool = currentBatch ? rosterMerchants : merchants
  const filteredMerchants = merchantPool.filter(merchant => {
    let matchesSearch = true
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      switch (searchField) {
        case 'merchantNumber':
          matchesSearch = merchant.merchantNumber?.toLowerCase().includes(searchLower) || false
          break
        case 'name':
          matchesSearch = merchant.name?.toLowerCase().includes(searchLower) || false
          break
        case 'address':
          matchesSearch = merchant.location?.toLowerCase().includes(searchLower) || false
          break
        case 'contact':
          matchesSearch = merchant.phone?.toLowerCase().includes(searchLower) || false
          break
        default:
          matchesSearch = merchant.merchantNumber?.toLowerCase().includes(searchLower) ||
                        merchant.name?.toLowerCase().includes(searchLower) || false
      }
    }
    
    return matchesSearch
  })
  
  // 计算过滤后的录入记录（只显示当前批次）
  const filteredEntries = batchEntries.filter(entry => {
    const merchant = merchants.find(m => m.merchantNumber === entry.merchantNumber)
    const matchesSearch = !searchTerm || 
      entry.merchantNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      merchant?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.entryInfo?.entryPerson?.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = !selectedStatus || entry.status === selectedStatus
    
    return matchesSearch && matchesStatus
  })

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <AdminNav />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">加载中...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">专项分数录入管理</h1>
            <p className="text-gray-600 mt-2">
              专项分按批次录入：进行中的批次可新增，历史批次只读查看
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={selectedBatchId} onValueChange={setSelectedBatchId}>
              <SelectTrigger className="w-[280px] bg-white">
                <SelectValue placeholder="选择评价批次" />
              </SelectTrigger>
              <SelectContent className="bg-white border border-gray-200 shadow-lg">
                {evaluationBatches.map((batch: any) => (
                  <SelectItem key={String(batch._id)} value={String(batch._id)}>
                    {batch.name}
                    {isBatchEditable(batch) ? '（进行中）' : '（只读）'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {currentBatch ? (
          <div
            className={
              readOnly
                ? 'mb-6 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800'
                : 'mb-6 flex items-center gap-2 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800'
            }
          >
            <span className="font-medium">
              当前批次：{currentBatch.name}（{getBatchUiStateLabel(currentBatch)}）
            </span>
            <span>
              {readOnly
                ? '历史批次只读：可查看历史专项分，不能新增、编辑或删除；如需录入请切换到进行中的批次'
                : `本批次已记录 ${batchEntries.length} 条专项分`}
            </span>
          </div>
        ) : (
          <div className="mb-6 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            暂无可操作的批次，请先在「评价批次与录入」中创建/开始评价批次
          </div>
        )}

        <div className="flex justify-between items-center mb-6">
          <div className="text-sm text-gray-500">
            {currentBatch ? `${currentBatch.year} 年${currentBatch.semester === 'autumn' ? '秋季' : '春季'}学期 · 名册 ${rosterMerchants.length} 家` : ''}
          </div>
          <div className="flex gap-2">
            <Dialog open={isMerchantSelectDialogOpen} onOpenChange={setIsMerchantSelectDialogOpen}>
              <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>选择商户</DialogTitle>
                  <DialogDescription>
                    选择要进行专项分数录入的商户
                  </DialogDescription>
                </DialogHeader>
                
                {/* 商户搜索区域 */}
                <div className="space-y-4">
                  {/* 搜索栏 */}
                  <div className="flex gap-4">
                    <div className="flex items-center gap-2">
                      <Search className="h-4 w-4 text-gray-400" />
                      <span className="text-sm font-medium">搜索商户</span>
                    </div>
                    <Select value={searchField} onValueChange={setSearchField}>
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="name">商户名称</SelectItem>
                        <SelectItem value="merchantNumber">商户编号</SelectItem>
                        <SelectItem value="address">地址</SelectItem>
                        <SelectItem value="contact">联系方式</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="flex-1">
                      <Input
                        placeholder={`请输入${searchField === 'name' ? '商户名称' : searchField === 'merchantNumber' ? '商户编号' : searchField === 'address' ? '地址' : '联系方式'}`}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    {searchTerm && (
                      <Button variant="outline" size="sm" onClick={() => setSearchTerm('')}>
                        清除
                      </Button>
                    )}
                  </div>
                  
                  {/* 搜索结果统计 */}
                  {searchTerm && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-sm font-medium text-blue-900">
                          搜索结果：共找到 {filteredMerchants.length} 个商户
                        </span>
                        <span className="text-xs text-blue-700">
                          搜索条件: {searchField === 'name' ? '商户名称' : searchField === 'merchantNumber' ? '商户编号' : searchField === 'address' ? '地址' : '联系方式'} - "{searchTerm}"
                        </span>
                      </div>
                    </div>
                  )}
                  
                  {/* 商户列表 */}
                  <div className="border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>商户编号</TableHead>
                          <TableHead>商户名称</TableHead>
                          <TableHead>服务类别</TableHead>
                          <TableHead>经营项目</TableHead>
                          <TableHead>位置</TableHead>
                          <TableHead>操作</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredMerchants.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                              {searchTerm ? '未找到匹配的商户' : '请输入搜索条件查找商户'}
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredMerchants.map((merchant) => (
                            <TableRow key={merchant._id?.toString() || merchant.merchantNumber}>
                              <TableCell className="font-medium">{merchant.merchantNumber}</TableCell>
                              <TableCell>{merchant.name}</TableCell>
                              <TableCell>{merchant.primaryCategory}</TableCell>
                              <TableCell>{merchant.businessScope}</TableCell>
                              <TableCell>{merchant.location}</TableCell>
                              <TableCell>
                                <Button 
                                  size="sm" 
                                  disabled={readOnly}
                                  onClick={() => {
                                    setSelectedMerchant(merchant)
                                    setFormData(prev => ({
                      ...prev,
                      batchId: currentBatch ? (currentBatch as any).batchId : prev.batchId,
                      evaluationPeriod: currentBatch?.name || prev.evaluationPeriod,
                      merchantNumber: merchant.merchantNumber,
                      merchantName: merchant.name,
                      entryPerson: currentUser || '系统用户',
                      evaluationDate: new Date()
                    }))
                                    setIsMerchantSelectDialogOpen(false)
                                    setIsCreateDialogOpen(true)
                                  }}
                                >
                                  选择
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
            setIsCreateDialogOpen(open)
            if (!open) {
              resetFormData()
            }
          }}>
            <DialogTrigger asChild>
              <div style={{display: 'none'}} />
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white">
              <DialogHeader>
                <DialogTitle>新增专项分数录入</DialogTitle>
                <DialogDescription>
                  录入商户的专项加减分信息
                </DialogDescription>
              </DialogHeader>
              
              {selectedMerchant && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span className="font-medium text-blue-900">当前选择商户：</span>
                    <span className="text-blue-700">{selectedMerchant.merchantNumber} - {selectedMerchant.name}</span>
                  </div>
                </div>
              )}
              
              <div className="space-y-6">
                {/* 基本信息 */}
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <Label htmlFor="batchSelect">选择评价批次 *</Label>
                    <Select 
                      value={formData.batchId || ''} 
                      onValueChange={(value) => {
                        const selectedBatch = evaluationBatches.find(batch => batch.batchId === value)
                        if (selectedBatch) {
                          setFormData(prev => ({ 
                            ...prev, 
                            batchId: selectedBatch.batchId,
                            evaluationPeriod: selectedBatch.name
                          }))
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择正在评价的批次" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        {evaluationBatches
                          .filter(batch => batch.status === 'active')
                          .map(batch => (
                            <SelectItem key={batch.batchId} value={batch.batchId}>
                              {batch.name} - {batch.year}年 ({batch.batchId})
                            </SelectItem>
                          ))
                        }
                        {evaluationBatches.filter(batch => batch.status === 'active').length === 0 && (
                          <SelectItem value="" disabled>
                            暂无进行中的评价批次
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="merchantNumber">商户编号 *</Label>
                    <Input
                      id="merchantNumber"
                      value={formData.merchantNumber || ''}
                      readOnly
                      placeholder="通过商户选择自动填充"
                      className="bg-gray-50"
                    />
                  </div>
                  <div>
                    <Label htmlFor="merchantName">商户名称</Label>
                    <Input
                      id="merchantName"
                      value={formData.merchantName || ''}
                      readOnly
                      placeholder="通过商户选择自动填充"
                      className="bg-gray-50"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="evaluationDate">评价日期 *</Label>
                    <Input
                      id="evaluationDate"
                      type="date"
                      value={formData.evaluationDate ? new Date(formData.evaluationDate).toISOString().split('T')[0] : ''}
                      readOnly
                      className="bg-gray-50"
                    />
                  </div>
                  <div>
                    <Label htmlFor="entryPerson">录入人 *</Label>
                    <Input
                      id="entryPerson"
                      value={formData.entryPerson || ''}
                      readOnly
                      className="bg-gray-50"
                      placeholder="自动填入当前登录用户"
                    />
                  </div>
                </div>
                
                {/* 分数项目录入 */}
                <div className="border rounded-lg p-4">
                  <h3 className="text-lg font-semibold mb-4">分数项目录入</h3>
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <Label htmlFor="ruleType">项目类型</Label>
                      <Select 
                        value={currentScoreItem.ruleType} 
                        onValueChange={(value: 'deduction' | 'bonus') => 
                          setCurrentScoreItem(prev => ({ ...prev, ruleType: value, ruleId: '', ruleName: '', points: 0 }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white border border-gray-200 shadow-lg">
                          <SelectItem value="deduction">减分项</SelectItem>
                          <SelectItem value="bonus">加分项</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="rule">选择规则</Label>
                      <Select 
                        value={currentScoreItem.ruleId} 
                        onValueChange={(value) => handleRuleSelect(value, currentScoreItem.ruleType!)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="选择规则" />
                        </SelectTrigger>
                        <SelectContent className="bg-white border border-gray-200 shadow-lg">
                          {currentScoreItem.ruleType === 'deduction' 
                            ? deductionRules.filter(rule => rule.isActive).map(rule => (
                                <SelectItem key={rule._id?.toString()} value={rule._id?.toString() || ''}>
                                  {rule.name} ({rule.points}分)
                                </SelectItem>
                              ))
                            : bonusRules.filter(rule => rule.isActive).map(rule => (
                                <SelectItem key={rule._id?.toString()} value={rule._id?.toString() || ''}>
                                  {rule.name} (+{rule.points}分)
                                </SelectItem>
                              ))
                          }
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <Label htmlFor="points">分数</Label>
                      <Input
                        id="points"
                        type="number"
                        value={currentScoreItem.points || 0}
                        onChange={(e) => setCurrentScoreItem(prev => ({ ...prev, points: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="evidence">证据</Label>
                      <Input
                        id="evidence"
                        value={currentScoreItem.evidence || ''}
                        onChange={(e) => setCurrentScoreItem(prev => ({ ...prev, evidence: e.target.value }))}
                        placeholder="证据描述或链接"
                      />
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <Label htmlFor="description">具体描述 *</Label>
                    <Textarea
                      id="description"
                      value={currentScoreItem.description || ''}
                      onChange={(e) => setCurrentScoreItem(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="请详细描述该项目的具体情况"
                      rows={3}
                    />
                  </div>
                  
                  <Button onClick={handleAddScoreItem} className="mb-4">
                    <Plus className="mr-2 h-4 w-4" />
                    添加分数项目
                  </Button>
                  
                  {/* 已添加的分数项目列表 */}
                  {formData.scoreItems && formData.scoreItems.length > 0 && (
                    <div className="border rounded p-4">
                      <h4 className="font-medium mb-2">已添加的分数项目</h4>
                      <div className="space-y-2">
                        {formData.scoreItems.map((item, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <Badge variant={item.ruleType === 'deduction' ? 'destructive' : 'default'}>
                                  {item.ruleType === 'deduction' ? '减分' : '加分'}
                                </Badge>
                                <span className="font-medium">{item.ruleName}</span>
                                <span className={cn(
                                  "font-bold",
                                  item.points > 0 ? "text-green-600" : "text-red-600"
                                )}>
                                  {item.points > 0 ? '+' : ''}{item.points}分
                                </span>
                              </div>
                              <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                              {item.evidence && (
                                <p className="text-xs text-gray-500 mt-1">证据: {item.evidence}</p>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveScoreItem(index)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                      
                      {/* 分数汇总 */}
                      <div className="mt-4 p-3 bg-blue-50 rounded">
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-red-600 font-medium">
                              总减分: -{(formData.scoreItems || []).filter(item => item.points < 0).reduce((sum, item) => sum + Math.abs(item.points), 0)}分
                            </span>
                          </div>
                          <div>
                            <span className="text-green-600 font-medium">
                              总加分: +{(formData.scoreItems || []).filter(item => item.points > 0).reduce((sum, item) => sum + item.points, 0)}分
                            </span>
                          </div>
                          <div>
                            <span className="font-bold">
                              净分数: {(formData.scoreItems || []).reduce((sum, item) => sum + item.points, 0)}分
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* 备注 */}
                <div>
                  <Label htmlFor="remarks">备注</Label>
                  <Textarea
                    id="remarks"
                    value={formData.remarks || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, remarks: e.target.value }))}
                    placeholder="其他备注信息"
                    rows={3}
                  />
                </div>
                
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    取消
                  </Button>
                  <Button onClick={handleCreateEntry}>
                    <Save className="mr-2 h-4 w-4" />
                    保存
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* 商户搜索选择（仅进行中的批次允许录入） */}
        {readOnly && (
          <div className="mb-6 rounded-md border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600">
            当前为历史批次，只读查看专项分明细；如需录入请切换到进行中的批次。
          </div>
        )}
        {!readOnly && (
          <>
        <div className="flex items-center space-x-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">选择商户：</span>
          </div>
          <Select value={searchField} onValueChange={setSearchField}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="选择搜索字段" />
            </SelectTrigger>
            <SelectContent className="bg-white border border-gray-200 shadow-lg">
              <SelectItem value="name">商户名称</SelectItem>
              <SelectItem value="merchantNumber">商户编号</SelectItem>
              <SelectItem value="primaryCategory">一级分类</SelectItem>
              <SelectItem value="businessScope">经营项目</SelectItem>
              <SelectItem value="location">位置</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex-1 max-w-md relative">
            <Input
              placeholder={`请输入${searchField === 'name' ? '商户名称' : searchField === 'merchantNumber' ? '商户编号' : searchField === 'primaryCategory' ? '一级分类' : searchField === 'businessScope' ? '经营项目' : '位置'}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pr-20"
            />
            {searchTerm && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSearchTerm('')}
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 px-2"
              >
                清除
              </Button>
            )}
          </div>
          <span className="text-sm text-gray-500">找到 {filteredMerchants.length} 个商户</span>
        </div>
        
        {/* 商户选择列表 */}
        {searchTerm && (
          <Card className="mb-6">
            <CardContent className="p-0">
              <div className="max-h-60 overflow-y-auto">
                {filteredMerchants.length > 0 ? (
                  <div className="divide-y">
                    {filteredMerchants.map((merchant) => (
                      <div 
                        key={merchant._id?.toString()}
                        className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => {
                          handleQuickEntry(merchant);
                          setSearchTerm('');
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <h4 className="font-medium">{merchant.name}</h4>
                              <Badge variant="outline" className="text-xs">{merchant.primaryCategory}</Badge>
                            </div>
                            <div className="text-sm text-gray-600 mt-1">
                              编号: {merchant.merchantNumber} | 项目: {merchant.businessScope} | 位置: {merchant.location}
                            </div>
                          </div>
                          <Button size="sm" variant="outline">
                            选择录入
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    没有找到符合条件的商户
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
          </>
        )}

        {/* 专项分数录入列表 */}
        <Card>
          <CardHeader>
            <CardTitle>专项分数录入记录</CardTitle>
            <CardDescription>查看和管理所有专项分数录入记录</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>商户编号</TableHead>
                  <TableHead>商户名称</TableHead>
                  <TableHead>评价周期</TableHead>
                  <TableHead>评价日期</TableHead>
                  <TableHead>分数项目数</TableHead>
                  <TableHead>总减分</TableHead>
                  <TableHead>总加分</TableHead>
                  <TableHead>净分数</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>录入人</TableHead>
                  <TableHead>录入时间</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEntries.map((entry) => {
                  return (
                    <TableRow key={entry._id?.toString()}>
                      <TableCell className="font-medium">{entry.merchantNumber}</TableCell>
                      <TableCell>{entry.merchantName}</TableCell>
                      <TableCell>{entry.evaluationPeriod}</TableCell>
                      <TableCell>{new Date(entry.evaluationDate).toLocaleDateString()}</TableCell>
                      <TableCell>{entry.scoreItems.length}</TableCell>
                      <TableCell className="text-red-600 font-medium">
                        -{entry.totalDeductionPoints}
                      </TableCell>
                      <TableCell className="text-green-600 font-medium">
                        +{entry.totalBonusPoints}
                      </TableCell>
                      <TableCell className={cn(
                        "font-bold",
                        entry.netPoints > 0 ? "text-green-600" : entry.netPoints < 0 ? "text-red-600" : "text-gray-600"
                      )}>
                        {entry.netPoints > 0 ? '+' : ''}{entry.netPoints}
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          entry.status === 'approved' ? 'default' :
                          entry.status === 'rejected' ? 'destructive' :
                          entry.status === 'submitted' ? 'secondary' : 'outline'
                        }>
                          {entry.status === 'draft' ? '草稿' :
                           entry.status === 'submitted' ? '已提交' :
                           entry.status === 'reviewed' ? '已审核' :
                           entry.status === 'approved' ? '已通过' : '已拒绝'}
                        </Badge>
                      </TableCell>
                      <TableCell>{entry.entryInfo.entryPerson}</TableCell>
                      <TableCell>{new Date(entry.entryInfo.entryDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleViewEntry(entry)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            查看
                          </Button>
                          {!readOnly && (
                            <>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleEditEntry(entry)}
                              >
                                <Edit className="h-4 w-4 mr-1" />
                                编辑
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleDeleteEntry(entry._id!.toString())}
                              >
                                <Trash2 className="h-4 w-4 mr-1" />
                                删除
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        
        {/* 编辑对话框 */}
        <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
          setIsEditDialogOpen(open)
          if (!open) {
            setEditingEntry(null)
            resetFormData()
          }
        }}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white">
            <DialogHeader>
              <DialogTitle>{editingEntry ? '编辑专项分数录入' : '查看专项分数录入'}</DialogTitle>
              <DialogDescription>
                {editingEntry ? '修改商户的专项加减分信息' : '查看商户的专项加减分信息'}
              </DialogDescription>
            </DialogHeader>
            
            {editingEntry && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="font-medium text-blue-900">商户信息：</span>
                  <span className="text-blue-700">{editingEntry.merchantNumber} - {editingEntry.merchantName}</span>
                </div>
              </div>
            )}
            
            <div className="space-y-6">
              {/* 基本信息 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>评价批次</Label>
                  <Input value={formData.batchId || ''} disabled />
                </div>
                <div>
                  <Label>评价周期</Label>
                  <Input value={formData.evaluationPeriod || ''} disabled />
                </div>
                <div>
                  <Label>商户编号</Label>
                  <Input value={formData.merchantNumber || ''} disabled />
                </div>
                <div>
                  <Label>商户名称</Label>
                  <Input value={formData.merchantName || ''} disabled />
                </div>
                <div>
                  <Label>录入人</Label>
                  <Input value={formData.entryPerson || ''} disabled />
                </div>
                <div>
                  <Label>评价日期</Label>
                  <Input 
                    value={formData.evaluationDate ? formData.evaluationDate.toISOString().split('T')[0] : ''} 
                    disabled 
                  />
                </div>
              </div>
              
              {/* 分数项目 */}
              <div>
                <Label className="text-base font-semibold">分数项目</Label>
                <div className="mt-2 space-y-2">
                  {(formData.scoreItems || []).map((item, index) => (
                    <div key={index} className="flex items-center gap-4 p-3 border rounded-lg">
                      <div className="flex-1">
                        <span className="font-medium">{item.ruleName}</span>
                        <p className="text-sm text-gray-600">{item.description}</p>
                      </div>
                      <div className="text-right">
                        <span className={`font-bold ${
                          item.points > 0 ? 'text-green-600' : item.points < 0 ? 'text-red-600' : 'text-gray-600'
                        }`}>
                          {item.points > 0 ? '+' : ''}{item.points} 分
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                
                {/* 总分显示 */}
                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">总分：</span>
                    <span className={`text-xl font-bold ${
                      (formData.scoreItems || []).reduce((sum, item) => sum + item.points, 0) > 0 
                        ? 'text-green-600' 
                        : (formData.scoreItems || []).reduce((sum, item) => sum + item.points, 0) < 0 
                        ? 'text-red-600' 
                        : 'text-gray-600'
                    }`}>
                      {(formData.scoreItems || []).reduce((sum, item) => sum + item.points, 0) > 0 ? '+' : ''}
                      {(formData.scoreItems || []).reduce((sum, item) => sum + item.points, 0)} 分
                    </span>
                  </div>
                </div>
              </div>
              
              {/* 备注 */}
              <div>
                <Label htmlFor="remarks">备注</Label>
                <Textarea
                  id="remarks"
                  value={formData.remarks}
                  onChange={(e) => setFormData(prev => ({ ...prev, remarks: e.target.value }))}
                  placeholder="请输入备注信息"
                  rows={3}
                  disabled={!editingEntry} // 查看模式下禁用
                />
              </div>
              
              {/* 操作按钮 */}
              <div className="flex justify-end gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setIsEditDialogOpen(false)
                    setEditingEntry(null)
                    resetFormData()
                  }}
                >
                  {editingEntry ? '取消' : '关闭'}
                </Button>
                {editingEntry && (
                  <Button onClick={handleUpdateEntry}>
                    <Save className="h-4 w-4 mr-2" />
                    保存修改
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}