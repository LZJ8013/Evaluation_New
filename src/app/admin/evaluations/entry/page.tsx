'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Check, ChevronsUpDown, Plus, Save, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import AdminNav from '@/components/admin-nav'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command'

// 商户接口
interface Merchant {
  _id: string
  name: string
  code: string
  category: string
  address: string
  phone: string
  businessLicense: string
}

// 评价录入表单接口 - 根据新CSV文件重新设计
interface EvaluationEntry {
  _id?: string
  merchantId: string
  merchantName: string
  merchantCode: string
  // 基本信息
  companyName: string // 公司名称
  merchantShortName: string // 商户简称
  totalRegisteredCapital: number // 总公司注册资金（万元）
  projectRegisteredCapital: number // 本项目注册资金（万元）
  businessYears: number // 经营年限（年）
  brandName: string // 商业品牌名称
  businessType: string // 企业性质
  socialInsuranceCount: number // 社保缴纳人数(人)
  missingDocuments: number // 缺少文件项目数量（项）
  isChainStore: boolean // 是否连锁企业
  missingProfessionalStaff: number // 缺少专业人员项数
  professionalTraining: string // 专业人员任命与培训
  // 面积信息
  indoorArea: number // 室内面积（㎡）
  outdoorArea: number // 室外面积（㎡）
  totalArea: number // 总面积（㎡）
  totalInvestment: number // 总投入（万元）（装修费用+设备投入费用）
  unitAreaInvestment: number // 单位面积投入（万元/㎡）
  depreciationRate: number // 折旧率
  // 服务能力
  hasHomeService: boolean // 是否有自主投入上门服务
  hasLogisticsService: boolean // 是否有自主投入物流配送
  hasSharedEquipment: boolean // 是否有自主投入共享设备
  publicPriceVarieties: number // 对外公示价格的商品种类数或服务种类数
  priceEvaluation: string // 评价商品价格
  has24HourService: boolean // 是否有24小时营业，自主送货小时达等措施计数
  // 经营数据
  averageRevenue3Years: number // 近三年营业额均值(万元)
  businessArea: number // 经营面积
  areaEfficiency: number // 坪效值
  // 评价分数
  publicSatisfactionScore: number // 群众满意度调查分值
  publicReviewScore: number // 大众点评分值
  checkScore: number // 清点评分值
  departmentEvaluationScore: number // 二级单位评价百分制分值
  // 违规情况
  complaintsCount: number // 校内/外投诉（件）
  resolvedCount: number // 整改、解决（件）
  seriousViolations: number // 严重违规行为（个）
  generalViolations: number // 一般违规行为（个）
  foodSafetyScore: number // 食品安全评估分数百分比
  remarks: string // 备注
  createdAt: Date
  updatedAt: Date
}

export default function EvaluationEntryPage() {
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [selectedMerchant, setSelectedMerchant] = useState<Merchant | null>(null)
  const [evaluationEntries, setEvaluationEntries] = useState<EvaluationEntry[]>([])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<EvaluationEntry | null>(null)
  const [merchantSearchOpen, setMerchantSearchOpen] = useState(false)
  const [merchantSearchValue, setMerchantSearchValue] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null)
  
  // 表单状态
  const [form, setForm] = useState<Partial<EvaluationEntry>>({
    companyName: '',
    totalRegisteredCapital: 0,
    projectRegisteredCapital: 0,
    businessYears: 0,
    brandName: '',
    businessType: '',
    socialInsuranceCount: 0,
    missingDocuments: 0,
    isChainStore: false,
    missingProfessionalStaff: 0,
    professionalTraining: '',
    indoorArea: 0,
    outdoorArea: 0,
    totalArea: 0,
    totalInvestment: 0,
    unitAreaInvestment: 0,
    depreciationRate: 0,
    hasHomeService: false,
    hasLogisticsService: false,
    hasSharedEquipment: false,
    publicPriceVarieties: 0,
    priceEvaluation: '',
    has24HourService: false,
    averageRevenue3Years: 0,
    businessArea: 0,
    areaEfficiency: 0,
    publicSatisfactionScore: 0,
    publicReviewScore: 0,
    checkScore: 0,
    departmentEvaluationScore: 0,
    complaintsCount: 0,
    resolvedCount: 0,
    seriousViolations: 0,
    generalViolations: 0,
    foodSafetyScore: 0,
    remarks: ''
  })

  // 获取商户数据
  useEffect(() => {
    const fetchMerchants = async () => {
      try {
        const response = await fetch('/api/merchants')
        if (response.ok) {
          const merchantsData = await response.json()
          // 转换数据格式以匹配Merchant接口
          const formattedMerchants: Merchant[] = merchantsData.map((merchant: any) => ({
            _id: merchant._id,
            name: merchant.name || merchant.companyName,
            code: merchant.merchantId || merchant.merchantNumber || merchant._id?.toString().slice(-6) || '无编号',
            category: merchant.serviceType,
            address: merchant.location,
            phone: merchant.phone,
            businessLicense: merchant.license
          }))
          setMerchants(formattedMerchants)
          
          // 检查URL参数，如果有指定商户则自动选择并打开对话框
          const urlParams = new URLSearchParams(window.location.search)
          const merchantId = urlParams.get('merchant')
          const batchId = urlParams.get('batch')
          
          if (merchantId && batchId) {
            const targetMerchant = formattedMerchants.find(m => m._id === merchantId)
            if (targetMerchant) {
              handleMerchantSelect(targetMerchant)
              setSelectedBatchId(batchId)
              setIsDialogOpen(true)
            }
          }
        } else {
          console.error('获取商户数据失败')
        }
      } catch (error) {
        console.error('获取商户数据错误:', error)
      }
    }
    
    fetchMerchants()

    // 模拟评价录入数据
    const mockData: EvaluationEntry = {
        merchantId: '1',
        merchantName: '校园餐厅',
        merchantCode: 'M001',
        companyName: '校园餐饮服务有限公司',
        merchantShortName: '校园餐厅',
        totalRegisteredCapital: 100,
        projectRegisteredCapital: 50,
        businessYears: 3,
        brandName: '中式快餐',
        businessType: '个体工商户',
        socialInsuranceCount: 8,
        missingDocuments: 0,
        isChainStore: false,
        missingProfessionalStaff: 0,
        professionalTraining: '已完成',
        indoorArea: 180,
        outdoorArea: 40,
        totalArea: 220,
        totalInvestment: 15,
        unitAreaInvestment: 0.068,
        depreciationRate: 0.1,
        hasHomeService: false,
        hasLogisticsService: true,
        hasSharedEquipment: false,
        publicPriceVarieties: 50,
        priceEvaluation: '合理',
        has24HourService: false,
        averageRevenue3Years: 120,
        businessArea: 200,
        areaEfficiency: 0.6,
        publicSatisfactionScore: 85,
        publicReviewScore: 4.2,
        checkScore: 88,
        departmentEvaluationScore: 85,
        complaintsCount: 2,
        resolvedCount: 2,
        seriousViolations: 0,
        generalViolations: 1,
        foodSafetyScore: 85,
        remarks: '服务态度良好，价格合理',
        createdAt: new Date('2024-01-15'),
        updatedAt: new Date('2024-01-15')
      }
    
    const mockEntries: EvaluationEntry[] = [mockData]
    setEvaluationEntries(mockEntries)
  }, [])

  // 重置表单
  const resetForm = () => {
    setForm({
      companyName: '',
      totalRegisteredCapital: 0,
      projectRegisteredCapital: 0,
      businessYears: 0,
      brandName: '',
      businessType: '',
      socialInsuranceCount: 0,
      missingDocuments: 0,
      isChainStore: false,
      missingProfessionalStaff: 0,
      professionalTraining: '',
      indoorArea: 0,
      outdoorArea: 0,
      totalArea: 0,
      totalInvestment: 0,
      unitAreaInvestment: 0,
      depreciationRate: 0,
      hasHomeService: false,
      hasLogisticsService: false,
      hasSharedEquipment: false,
      publicPriceVarieties: 0,
      priceEvaluation: '',
      has24HourService: false,
      averageRevenue3Years: 0,
      businessArea: 0,
      areaEfficiency: 0,
      publicSatisfactionScore: 0,
      publicReviewScore: 0,
      checkScore: 0,
      departmentEvaluationScore: 0,
      complaintsCount: 0,
      resolvedCount: 0,
      seriousViolations: 0,
      generalViolations: 0,
      foodSafetyScore: 0,
      remarks: ''
    })
    setSelectedMerchant(null)
    setEditingEntry(null)
    setIsDialogOpen(false)
  }

  // 选择商户
  const handleMerchantSelect = (merchant: Merchant) => {
    setSelectedMerchant(merchant)
    setForm(prev => ({
      ...prev,
      merchantId: merchant._id,
      merchantName: merchant.name,
      merchantCode: merchant.code,
      companyName: merchant.name
    }))
    setMerchantSearchOpen(false)
    setMerchantSearchValue('')
  }

  // 获取商户分类列表
  const getCategories = () => {
    const categories = Array.from(new Set(merchants.map(m => m.category).filter(Boolean)))
    return ['all', ...categories]
  }

  // 过滤商户列表
  const getFilteredMerchants = () => {
    let filtered = merchants
    
    // 按分类过滤
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(m => m.category === selectedCategory)
    }
    
    // 按搜索关键词过滤
    if (merchantSearchValue) {
      const searchLower = merchantSearchValue.toLowerCase()
      filtered = filtered.filter(m => 
        m.name.toLowerCase().includes(searchLower) ||
        m.code.toLowerCase().includes(searchLower) ||
        (m.category && m.category.toLowerCase().includes(searchLower))
      )
    }
    
    return filtered
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="container mx-auto py-8 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">评价录入管理</h1>
            <p className="text-muted-foreground">
              校园商贸服务项目评价信息采集与录入
            </p>
          </div>
          <div className="flex gap-3">
            <Button 
            variant="outline" 
            onClick={() => window.location.href = '/admin/evaluations/import'}
          >
            导入数据
          </Button>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => { setEditingEntry(null); resetForm(); }}>
                  <Plus className="w-4 h-4 mr-2" />
                  新增评价录入
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white border border-gray-200 shadow-lg">
                <DialogHeader>
                  <DialogTitle>{editingEntry ? '编辑评价录入' : '新增评价录入'}</DialogTitle>
                  <DialogDescription>
                    填写校园商贸服务项目评价信息
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-6 py-4">
              {/* 商户选择 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>商户选择</Label>
                  <div className="space-y-2">
                    {/* 分类筛选 */}
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="选择分类" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="all">全部分类</SelectItem>
                        {getCategories().filter(cat => cat !== 'all').map((category) => (
                          <SelectItem key={category} value={category}>
                            {category || '未分类'}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {/* 商户搜索选择 */}
                    <Popover open={merchantSearchOpen} onOpenChange={setMerchantSearchOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={merchantSearchOpen}
                          className="w-full justify-between"
                        >
                          {selectedMerchant
                            ? selectedMerchant.name
                            : "搜索并选择商户..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[400px] p-0 bg-white border border-gray-200 shadow-lg">
                        <Command>
                          <CommandInput 
                            placeholder="搜索商户名称、编号或分类..." 
                            value={merchantSearchValue}
                            onValueChange={setMerchantSearchValue}
                          />
                          <CommandEmpty>未找到匹配的商户</CommandEmpty>
                          <CommandGroup className="max-h-64 overflow-y-auto">
                            {getFilteredMerchants().map((merchant) => (
                              <CommandItem
                                key={merchant._id}
                                value={merchant._id}
                                onSelect={() => handleMerchantSelect(merchant)}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedMerchant?._id === merchant._id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span className="font-medium">{merchant.name || '未知商户'}</span>
                                  <span className="text-sm text-gray-500">
                                    {merchant.code || '无编号'} - {merchant.category || '未分类'}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
                <div>
                  <Label>商户编号</Label>
                  <Input
                    value={selectedMerchant?.code || ''}
                    disabled
                    placeholder="自动填充"
                  />
                </div>
              </div>

              {/* 基本信息 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">基本信息</h3>
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <Label htmlFor="companyName">公司名称</Label>
                    <Input
                      id="companyName"
                      value={form.companyName}
                      onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                      placeholder="公司全称"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="totalRegisteredCapital">总公司注册资金（万元）</Label>
                    <Input
                      id="totalRegisteredCapital"
                      type="number"
                      value={form.totalRegisteredCapital}
                      onChange={(e) => setForm({ ...form, totalRegisteredCapital: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="projectRegisteredCapital">本项目注册资金（万元）</Label>
                    <Input
                      id="projectRegisteredCapital"
                      type="number"
                      value={form.projectRegisteredCapital}
                      onChange={(e) => setForm({ ...form, projectRegisteredCapital: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="businessYears">经营年限（年）</Label>
                    <Input
                      id="businessYears"
                      type="number"
                      value={form.businessYears}
                      onChange={(e) => setForm({ ...form, businessYears: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="brandName">商业品牌名称</Label>
                    <Input
                      id="brandName"
                      value={form.brandName}
                      onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                      placeholder="品牌名称"
                    />
                  </div>
                  <div>
                    <Label htmlFor="businessType">企业性质</Label>
                    <Select value={form.businessType} onValueChange={(value) => setForm({ ...form, businessType: value })}>
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="选择企业性质" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="个体工商户" className="hover:bg-gray-50">个体工商户</SelectItem>
                        <SelectItem value="有限责任公司" className="hover:bg-gray-50">有限责任公司</SelectItem>
                        <SelectItem value="股份有限公司" className="hover:bg-gray-50">股份有限公司</SelectItem>
                        <SelectItem value="合伙企业" className="hover:bg-gray-50">合伙企业</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* 人员和文件信息 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">人员和文件信息</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="socialInsuranceCount">社保缴纳人数（人）</Label>
                    <Input
                      id="socialInsuranceCount"
                      type="number"
                      value={form.socialInsuranceCount}
                      onChange={(e) => setForm({ ...form, socialInsuranceCount: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="missingDocuments">缺少文件项目数量（项）</Label>
                    <Input
                      id="missingDocuments"
                      type="number"
                      value={form.missingDocuments}
                      onChange={(e) => setForm({ ...form, missingDocuments: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="missingProfessionalStaff">缺少专业人员项数</Label>
                    <Input
                      id="missingProfessionalStaff"
                      type="number"
                      value={form.missingProfessionalStaff}
                      onChange={(e) => setForm({ ...form, missingProfessionalStaff: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="isChainStore">是否连锁企业</Label>
                    <Select value={form.isChainStore ? 'true' : 'false'} onValueChange={(value) => setForm({ ...form, isChainStore: value === 'true' })}>
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="选择是否连锁企业" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="true" className="hover:bg-gray-50">是</SelectItem>
                        <SelectItem value="false" className="hover:bg-gray-50">否</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="professionalTraining">专业人员任命与培训</Label>
                    <Input
                      id="professionalTraining"
                      value={form.professionalTraining}
                      onChange={(e) => setForm({ ...form, professionalTraining: e.target.value })}
                      placeholder="专业人员任命与培训情况"
                    />
                  </div>
                </div>
              </div>

              {/* 经营信息 */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="brandName">商业品牌名称</Label>
                <Input
                  id="brandName"
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                    placeholder="如：中式快餐、小炒"
                  />
                </div>
                <div>
                  <Label htmlFor="businessType">企业性质</Label>
                  <Select value={form.businessType} onValueChange={(value) => setForm({ ...form, businessType: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择企业性质" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-gray-200 shadow-lg">
                      <SelectItem value="个体工商户">个体工商户</SelectItem>
                      <SelectItem value="有限责任公司">有限责任公司</SelectItem>
                      <SelectItem value="股份有限公司">股份有限公司</SelectItem>
                      <SelectItem value="合伙企业">合伙企业</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* 面积信息 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">面积信息</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="indoorArea">室内面积（㎡）</Label>
                    <Input
                      id="indoorArea"
                      type="number"
                      value={form.indoorArea}
                      onChange={(e) => setForm({ ...form, indoorArea: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="outdoorArea">室外面积（㎡）</Label>
                    <Input
                      id="outdoorArea"
                      type="number"
                      value={form.outdoorArea}
                      onChange={(e) => setForm({ ...form, outdoorArea: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="totalArea">总面积（㎡）</Label>
                    <Input
                      id="totalArea"
                      type="number"
                      value={form.totalArea}
                      onChange={(e) => setForm({ ...form, totalArea: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                </div>
              </div>

              {/* 投资信息 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">投资信息</h3>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="totalInvestment">总投入（万元）（装修费用+设备投入费用）</Label>
                    <Input
                      id="totalInvestment"
                      type="number"
                      value={form.totalInvestment}
                      onChange={(e) => setForm({ ...form, totalInvestment: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="totalInvestment">总投入（万元）</Label>
                    <Input
                      id="totalInvestment"
                      type="number"
                      value={form.totalInvestment}
                      onChange={(e) => setForm({ ...form, totalInvestment: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="unitAreaInvestment">单位面积投入（万元/㎡）</Label>
                    <Input
                      id="unitAreaInvestment"
                      type="number"
                      step="0.01"
                      value={form.unitAreaInvestment}
                      onChange={(e) => setForm({ ...form, unitAreaInvestment: Number(e.target.value) })}
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="depreciationRate">折旧率</Label>
                    <Input
                      id="depreciationRate"
                      type="number"
                      step="0.01"
                      value={form.depreciationRate}
                      onChange={(e) => setForm({ ...form, depreciationRate: Number(e.target.value) })}
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>

              {/* 服务能力 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">服务能力</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="hasHomeService">是否有自主投入上门服务</Label>
                    <Select value={form.hasHomeService ? 'true' : 'false'} onValueChange={(value) => setForm({ ...form, hasHomeService: value === 'true' })}>
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="选择是否有上门服务" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="true" className="hover:bg-gray-50">是</SelectItem>
                        <SelectItem value="false" className="hover:bg-gray-50">否</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="hasLogisticsService">是否有自主投入物流配送</Label>
                    <Select value={form.hasLogisticsService ? 'true' : 'false'} onValueChange={(value) => setForm({ ...form, hasLogisticsService: value === 'true' })}>
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="选择是否有物流配送" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="true" className="hover:bg-gray-50">是</SelectItem>
                        <SelectItem value="false" className="hover:bg-gray-50">否</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="hasSharedEquipment">是否有自主投入共享设备</Label>
                    <Select value={form.hasSharedEquipment ? 'true' : 'false'} onValueChange={(value) => setForm({ ...form, hasSharedEquipment: value === 'true' })}>
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="选择是否有共享设备" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="true" className="hover:bg-gray-50">是</SelectItem>
                        <SelectItem value="false" className="hover:bg-gray-50">否</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* 经营数据 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">经营数据</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="publicPriceVarieties">对外公示价格的商品种类数或服务种类数</Label>
                    <Input
                      id="publicPriceVarieties"
                      type="number"
                      value={form.publicPriceVarieties}
                      onChange={(e) => setForm({ ...form, publicPriceVarieties: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="priceEvaluation">评价商品价格</Label>
                    <Input
                      id="priceEvaluation"
                      value={form.priceEvaluation}
                      onChange={(e) => setForm({ ...form, priceEvaluation: e.target.value })}
                      placeholder="商品价格评价"
                    />
                  </div>
                  <div>
                    <Label htmlFor="has24HourService">是否有24小时营业，自主送货小时达等措施计数</Label>
                    <Select value={form.has24HourService ? 'true' : 'false'} onValueChange={(value) => setForm({ ...form, has24HourService: value === 'true' })}>
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="选择是否有24小时服务" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="true">是</SelectItem>
                        <SelectItem value="false">否</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="averageRevenue3Years">近三年营业额均值(万元)</Label>
                    <Input
                      id="averageRevenue3Years"
                      type="number"
                      value={form.averageRevenue3Years}
                      onChange={(e) => setForm({ ...form, averageRevenue3Years: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="businessArea">经营面积</Label>
                    <Input
                      id="businessArea"
                      type="number"
                      value={form.businessArea}
                      onChange={(e) => setForm({ ...form, businessArea: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="areaEfficiency">坪效值</Label>
                    <Input
                      id="areaEfficiency"
                      type="number"
                      step="0.01"
                      value={form.areaEfficiency}
                      onChange={(e) => setForm({ ...form, areaEfficiency: Number(e.target.value) })}
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>
              {/* 评分信息 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">评分信息</h3>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="publicSatisfactionScore">群众满意度调查分值</Label>
                    <Input
                      id="publicSatisfactionScore"
                      type="number"
                      step="0.01"
                      value={form.publicSatisfactionScore}
                      onChange={(e) => setForm({ ...form, publicSatisfactionScore: Number(e.target.value) })}
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="publicReviewScore">大众点评分值</Label>
                    <Input
                      id="publicReviewScore"
                      type="number"
                      step="0.01"
                      value={form.publicReviewScore}
                      onChange={(e) => setForm({ ...form, publicReviewScore: Number(e.target.value) })}
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="checkScore">清点评分值</Label>
                    <Input
                      id="checkScore"
                      type="number"
                      step="0.01"
                      value={form.checkScore}
                      onChange={(e) => setForm({ ...form, checkScore: Number(e.target.value) })}
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="departmentEvaluationScore">二级单位评价百分制分值</Label>
                    <Input
                      id="departmentEvaluationScore"
                      type="number"
                      step="0.01"
                      value={form.departmentEvaluationScore}
                      onChange={(e) => setForm({ ...form, departmentEvaluationScore: Number(e.target.value) })}
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>

              {/* 违规信息 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">违规信息</h3>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="complaintsCount">校内/外投诉（件）</Label>
                    <Input
                      id="complaintsCount"
                      type="number"
                      value={form.complaintsCount}
                      onChange={(e) => setForm({ ...form, complaintsCount: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="resolvedCount">整改、解决（件）</Label>
                    <Input
                      id="resolvedCount"
                      type="number"
                      value={form.resolvedCount}
                      onChange={(e) => setForm({ ...form, resolvedCount: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="seriousViolations">严重违规行为（个）</Label>
                    <Input
                      id="seriousViolations"
                      type="number"
                      value={form.seriousViolations}
                      onChange={(e) => setForm({ ...form, seriousViolations: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="generalViolations">一般违规行为（个）</Label>
                    <Input
                      id="generalViolations"
                      type="number"
                      value={form.generalViolations}
                      onChange={(e) => setForm({ ...form, generalViolations: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="foodSafetyScore">食品安全评估分数百分比</Label>
                    <Input
                      id="foodSafetyScore"
                      type="number"
                      step="0.01"
                      value={form.foodSafetyScore}
                      onChange={(e) => setForm({ ...form, foodSafetyScore: Number(e.target.value) })}
                      placeholder="0.00"
                    />
                  </div>
                  <div></div>
                  <div></div>
                </div>
              </div>
              {/* 备注 */}
              <div>
                <Label htmlFor="remarks">备注</Label>
                <Textarea
                  id="remarks"
                  value={form.remarks}
                  onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                  placeholder="其他说明信息"
                  rows={3}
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
        </div>

      {/* 评价录入列表 */}
      <Card>
        <CardHeader>
          <CardTitle>评价录入记录</CardTitle>
          <CardDescription>查看和管理所有评价录入记录</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>序号</TableHead>
                <TableHead>商户名称</TableHead>
                <TableHead>商户编号</TableHead>
                <TableHead>类别</TableHead>
                <TableHead>项目内容</TableHead>
                <TableHead>综合评价</TableHead>
                <TableHead>录入时间</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {evaluationEntries.map((entry, index) => (
                <TableRow key={entry._id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell className="font-medium">{entry.merchantName}</TableCell>
                  <TableCell>{entry.merchantCode}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{entry.businessType}</Badge>
                  </TableCell>
                  <TableCell>{entry.companyName}</TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <span className="font-medium">{entry.departmentEvaluationScore}</span>
                <Badge variant={entry.departmentEvaluationScore >= 90 ? 'default' :
                  entry.departmentEvaluationScore >= 80 ? 'secondary' : 'destructive'}>
                  {entry.departmentEvaluationScore >= 90 ? '优秀' :
                    entry.departmentEvaluationScore >= 80 ? '良好' : '待改进'}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>{entry.createdAt.toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => {}}>
                        查看
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => {}}>
                        编辑
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => {}}>
                        删除
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      </div>
    </div>
  )
}