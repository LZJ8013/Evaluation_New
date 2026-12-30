'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Plus, Save, Search, X, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import AdminNav from '@/components/admin-nav'
import { Merchant } from '@/models/merchant'
import { getBatchUiStateLabel, isBatchEditable } from '@/lib/evaluation-batch-state'

// 评价录入表单接口 - 根据CSV文件重新设计
interface EvaluationEntry {
  _id?: string
  batchId?: string
  merchantNumber: string // 商户编号（关联商户信息，不重复录入商户名称等基础信息）
  // 基本信息
  merchantShortName: string // 商户简称
  totalRegisteredCapital: number // 总公司注册资金（万元）
  projectRegisteredCapital: number // 本项目注册资金（万元）
  campusBusinessStartDate: string // 在校内开始经营日期
  businessYears?: number // 经营年限（年，无开始日期时按此计分）
  businessType: string // 企业性质
  socialInsuranceCount: number // 社保缴纳人数(人)
  missingDocuments: number // 缺少文件项目数量（项）
  isChainStore: boolean // 是否连锁企业
  missingProfessionalStaff: number // 缺少专业人员项数
  // 面积信息
  indoorArea: number // 室内面积（㎡）
  outdoorArea: number // 室外面积（㎡）
  totalArea: number // 总面积（㎡）
  decorationCost: number // 门店装修费用（万元）
  equipmentCost: number // 设备投入费用（万元）
  totalInvestment: number // 总投入（万元）（装修费用+设备投入费用，自动计算）
  unitAreaInvestment: number // 单位面积投入（万元/㎡）
  renovationDate: string // 装修改造日期
  depreciationRate: number // 折旧率（自动计算）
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
  // 2026 秋季学期评分表口径字段
  totalPaidInCapital?: number // 总公司实缴资金（万元）
  paidInCapital?: number // 本项目实缴资金（万元）
  brandName?: string // 商业品牌名称
  brandRatingScore?: number // 商业品牌直接评分（0-3）
  categoryVarietyCount?: number // 现场 SKU/服务品类数量
  timelinessCount?: number // 24小时营业/小时达等措施计数
  adminPenaltyCount?: number // 专业领域行政处罚次数
  businessOrderScore?: number // 商贸秩序日常检查得分（0-100）
  foodInvolvement?: string // 是否涉及食品（是/否）
  responsibleAccident?: boolean | string // 是否发生责任事故（直接评级 E）
  // 评分基准值（评分表分母）
  baselineCapitalTotal?: number
  baselineCapitalProject?: number
  baselineArea?: number
  baselineCategoryVariety?: number
  baselineEfficiency?: number
  baselineSocial?: number
  baselineSocialMax?: number
  entryInfo?: { entryPerson?: string }
  createdAt: Date
  updatedAt: Date
}

export default function EvaluationEntryPage() {
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [selectedMerchant, setSelectedMerchant] = useState<Merchant | null>(null)
  const [evaluationEntries, setEvaluationEntries] = useState<EvaluationEntry[]>([])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<EvaluationEntry | null>(null)
  const [merchantSearchValue, setMerchantSearchValue] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null)
  const [batches, setBatches] = useState<any[]>([])
  const [initDone, setInitDone] = useState(false)
  
  // 表单状态 - 与CSV文件字段完全匹配
  const [form, setForm] = useState({
    merchantNumber: '', // 商户编号（关联商户信息）
    merchantShortName: '', // 商户简称
    totalRegisteredCapital: 0, // 总公司注册资金（万元）
    projectRegisteredCapital: 0, // 本项目注册资金（万元）
    campusBusinessStartDate: '', // 在校内开始经营日期
    businessYears: 0, // 经营年限（年）- 自动计算
    businessType: '', // 企业性质
    socialInsuranceCount: 0, // 社保缴纳人数(人)
    missingDocuments: 0, // 缺少文件项目数量（项）
    isChainStore: false, // 是否连锁企业
    missingProfessionalStaff: 0, // 缺少专业人员项数
    indoorArea: 0, // 室内面积（㎡）
    outdoorArea: 0, // 室外面积（㎡）
    totalArea: 0, // 总面积（㎡）
    decorationCost: 0, // 门店装修费用（万元）
    equipmentCost: 0, // 设备投入费用（万元）
    totalInvestment: 0, // 总投入（万元）（装修费用+设备投入费用，自动计算）
    unitAreaInvestment: 0, // 单位面积投入（万元/㎡）
    renovationDate: '', // 装修改造日期
    depreciationRate: 0, // 折旧率（自动计算）
    hasHomeService: false, // 是否有自主投入上门服务
    hasLogisticsService: false, // 是否有自主投入物流配送
    hasSharedEquipment: false, // 是否有自主投入共享设备
    publicPriceVarieties: 0, // 对外公示价格的商品种类数或服务种类数
    priceEvaluation: '', // 评价商品价格
    has24HourService: false, // 是否有24小时营业，自主送货小时达等措施计数
    averageRevenue3Years: 0, // 近三年营业额均值(万元)
    businessArea: 0, // 经营面积
    areaEfficiency: 0, // 坪效值
    publicSatisfactionScore: 0, // 群众满意度调查分值
    publicReviewScore: 0, // 大众点评分值
    checkScore: 0, // 清点评分值
    departmentEvaluationScore: 0, // 二级单位评价百分制分值
    complaintsCount: 0, // 校内/外投诉（件）
    resolvedCount: 0, // 整改、解决（件）
    seriousViolations: 0, // 严重违规行为（个）
    generalViolations: 0, // 一般违规行为（个）
    foodSafetyScore: 0, // 食品安全评估分数百分比
    remarks: '', // 备注
    // 2026 秋季学期评分表口径字段
    totalPaidInCapital: 0,
    paidInCapital: 0,
    brandName: '',
    brandRatingScore: 0,
    categoryVarietyCount: 0,
    timelinessCount: 0,
    adminPenaltyCount: 0,
    businessOrderScore: 100,
    foodInvolvement: '',
    responsibleAccident: false,
    // 评分基准值（评分表分母，选商户时自动带出）
    baselineCapitalTotal: 0,
    baselineCapitalProject: 0,
    baselineArea: 0,
    baselineCategoryVariety: 0,
    baselineEfficiency: 0,
    baselineSocial: 0,
    baselineSocialMax: 0
  })
  const [baselineSource, setBaselineSource] = useState('') // 基准值来源提示
  const [entryPersonName, setEntryPersonName] = useState('') // 录入人（人工填报核对用）

  // 录入只允许绑定进行中的批次；已完成/已归档批次只读查看
  const selectedBatch = batches.find((batch: any) => String(batch._id) === String(selectedBatchId)) || null
  const editableBatches = batches.filter((batch: any) => isBatchEditable(batch))
  const readOnly = !!selectedBatch && !isBatchEditable(selectedBatch)
  const enteredMerchantNumbers = new Set(evaluationEntries.map((entry) => entry.merchantNumber))

  // 获取评价录入数据（按当前批次过滤）
  const fetchEvaluationEntries = async (batchId?: string | null) => {
    try {
      const targetBatch = batchId === undefined ? selectedBatchId : batchId
      const params = new URLSearchParams()
      if (targetBatch) params.set('batchId', targetBatch)
      params.set('limit', '500')
      const response = await fetch(`/api/evaluations/entries?${params.toString()}`)
      if (response.ok) {
        const result = await response.json()
        if (result.success && result.data) {
          setEvaluationEntries(result.data.entries || [])
        }
      } else {
        console.error('获取评价录入数据失败')
      }
    } catch (error) {
      console.error('获取评价录入数据错误:', error)
    }
  }

  // 载入该商户在本学期的评分基准值（优先沿用正式评分表录入的基准，保证与正式结果可比）
  const loadScoringBaselines = async (merchant: Merchant, batch: any, currentBatchId: string) => {
    const year = batch?.year
    const semester = String(batch?.semester || '').toLowerCase() === 'autumn' ? 'autumn' : 'spring'
    if (!year) return
    try {
      const [standardRes, entriesRes] = await Promise.all([
        fetch(`/api/evaluations/standards?year=${year}&semester=${semester}&variant=${batch?.isTest ? 'test' : 'formal'}`),
        fetch(
          `/api/evaluations/entries?merchantNumber=${encodeURIComponent(merchant.merchantNumber)}` +
            `&year=${year}&semester=${semester}&limit=50`
        )
      ])
      const standardJson = await standardRes.json()
      const baselines = standardJson?.data?.baselines || {}
      const entriesJson = await entriesRes.json()
      const list: any[] = entriesJson?.data?.entries || []
      // 同一学期其它批次（正式批次）的录入即为评分表基准来源
      const reference = list.find((item: any) => String(item.batchId) !== String(currentBatchId))

      if (reference && (reference.baselineCapitalProject || reference.baselineArea)) {
        setForm(prev => ({
          ...prev,
          foodInvolvement: prev.foodInvolvement || reference.foodInvolvement || reference.merchantSnapshot?.foodInvolvement || '',
          baselineCapitalTotal: reference.baselineCapitalTotal || baselines.registeredCapitalCap || 0,
          baselineCapitalProject: reference.baselineCapitalProject || baselines.registeredCapitalCap || 0,
          baselineArea: reference.baselineArea || baselines.area || 0,
          baselineCategoryVariety: reference.baselineCategoryVariety || baselines.categoryVarietySku || 0,
          baselineEfficiency: reference.baselineEfficiency || baselines.areaEfficiency || 0,
          baselineSocial: reference.baselineSocial || baselines.socialInsuranceCap || 0,
          baselineSocialMax: reference.baselineSocialMax || 1
        }))
        setBaselineSource(`已带出 ${year} 年${semester === 'autumn' ? '秋' : '春'}季正式评分表的基准值`)
      } else {
        setForm(prev => ({
          ...prev,
          foodInvolvement:
            prev.foodInvolvement ||
            (String(merchant.foodInvolvement) === '是'
              ? '是'
              : String(merchant.foodInvolvement) === '否'
                ? '否'
                : ''),
          baselineCapitalTotal: baselines.registeredCapitalCap || 0,
          baselineCapitalProject: baselines.registeredCapitalCap || 0,
          baselineArea: baselines.area || 0,
          baselineCategoryVariety: baselines.categoryVarietySku || 0,
          baselineEfficiency: baselines.areaEfficiency || 0,
          baselineSocial: baselines.socialInsuranceCap || 0,
          baselineSocialMax: 1
        }))
        setBaselineSource('未找到同批次正式录入，基准值取评分标准默认值，可手动调整')
      }
    } catch (error) {
      console.error('载入评分基准值失败:', error)
    }
  }

  // 转换商户数据格式以匹配 Merchant 接口
  const formatMerchants = (list: any[]): Merchant[] => (list || []).map((merchant: any) => ({
    _id: merchant._id,
    merchantNumber: merchant.merchantNumber,
    name: merchant.name || merchant.companyName,
    companyName: merchant.companyName || merchant.name,
    primaryCategory: merchant.primaryCategory,
    secondaryCategory: merchant.secondaryCategory || '',
    foodInvolvement: merchant.foodInvolvement || false,
    businessType: merchant.businessScope,
    businessScope: merchant.businessScope || '',
    location: merchant.location,
    businessHours: merchant.businessHours || '',
    area: merchant.area,
    license: merchant.license,
    department: merchant.department,
    phone: merchant.phone,
    rating: merchant.rating,
    evaluationDate: merchant.evaluationDate,
    status: merchant.status || 'active',
    notes: merchant.notes,
    createdAt: merchant.createdAt || new Date(),
    updatedAt: merchant.updatedAt || new Date()
  }))

  // 按批次所属年度+学期加载商户名册
  const loadMerchantsForBatch = async (batch: any) => {
    const semester = String(batch.semester || '').toLowerCase() === 'autumn' ? 'autumn' : 'spring'
    const response = await fetch(`/api/merchants?year=${batch.year}&semester=${semester}`)
    if (!response.ok) throw new Error('获取商户数据失败')
    const merchantsData = await response.json()
    const formattedMerchants = formatMerchants(merchantsData.data || [])
    setMerchants(formattedMerchants)
    return formattedMerchants
  }

  // 切换评价批次
  const handleBatchChange = async (batchId: string) => {
    setSelectedBatchId(batchId)
    setSelectedMerchant(null)
    setBaselineSource('')
    const batch = batches.find((b: any) => String(b._id) === batchId)
    if (!batch) return
    try {
      await loadMerchantsForBatch(batch)
      await fetchEvaluationEntries(batchId)
    } catch (error) {
      console.error('切换批次加载商户失败:', error)
    }
  }

  // 获取商户数据
  useEffect(() => {
    const init = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search)
        const merchantNumber = urlParams.get('merchant')
        const batchParam = urlParams.get('batch')
        const mode = urlParams.get('mode')

        // 加载全部批次，默认选中 URL 指定批次或最新批次
        let batchList: any[] = []
        try {
          const batchRes = await fetch('/api/evaluations/batches')
          const batchJson = await batchRes.json()
          batchList = Array.isArray(batchJson) ? batchJson : batchJson.data || []
        } catch (err) {
          console.error('获取评价批次失败:', err)
        }
        setBatches(batchList)
        // 录入必须绑定批次：只接受 URL 指定批次，不再默认选中第一个批次，避免录错历史批次
        const targetBatch = batchParam
          ? batchList.find((b: any) => String(b._id) === batchParam || b.batchId === batchParam)
          : null
        if (!targetBatch) {
          if (batchParam) {
            console.error('指定的评价批次不存在:', batchParam)
          }
          return
        }
        setSelectedBatchId(String(targetBatch._id))
        await fetchEvaluationEntries(String(targetBatch._id))

        const formattedMerchants = await loadMerchantsForBatch(targetBatch)

        // 检查URL参数，如果有指定商户则自动选择；只读批次不允许打开编辑表单
        if (merchantNumber && isBatchEditable(targetBatch)) {
          const targetMerchant = formattedMerchants.find(m =>
            m._id?.toString() === merchantNumber || m.merchantNumber === merchantNumber
          )
          if (targetMerchant) {
            handleMerchantSelect(targetMerchant)
            setSelectedBatchId(String(targetBatch._id))
            if (mode === 'edit') {
              loadExistingEvaluationData(merchantNumber, String(targetBatch._id))
            }
            setIsDialogOpen(true)
          }
        }
      } catch (error) {
        console.error('获取商户数据错误:', error)
      } finally {
        setInitDone(true)
      }
    }

    init()
  }, [])

  // 查看评价录入详情
  const handleViewEntry = (entry: EvaluationEntry) => {
    setEditingEntry(entry)
    // 填充表单数据
    setForm({
      merchantNumber: entry.merchantNumber,
      merchantShortName: entry.merchantShortName,
      totalRegisteredCapital: entry.totalRegisteredCapital,
      projectRegisteredCapital: entry.projectRegisteredCapital,
      campusBusinessStartDate: entry.campusBusinessStartDate,
      businessYears: entry.businessYears || 0,
      businessType: entry.businessType,
      socialInsuranceCount: entry.socialInsuranceCount,
      missingDocuments: entry.missingDocuments,
      isChainStore: entry.isChainStore,
      missingProfessionalStaff: entry.missingProfessionalStaff,
      indoorArea: entry.indoorArea,
      outdoorArea: entry.outdoorArea,
      totalArea: entry.totalArea,
      decorationCost: entry.decorationCost,
      equipmentCost: entry.equipmentCost,
      totalInvestment: entry.totalInvestment,
      unitAreaInvestment: entry.unitAreaInvestment,
      renovationDate: entry.renovationDate,
      depreciationRate: entry.depreciationRate,
      hasHomeService: entry.hasHomeService,
      hasLogisticsService: entry.hasLogisticsService,
      hasSharedEquipment: entry.hasSharedEquipment,
      publicPriceVarieties: entry.publicPriceVarieties,
      priceEvaluation: entry.priceEvaluation,
      has24HourService: entry.has24HourService,
      averageRevenue3Years: entry.averageRevenue3Years,
      businessArea: entry.businessArea,
      areaEfficiency: entry.areaEfficiency,
      publicSatisfactionScore: entry.publicSatisfactionScore,
      publicReviewScore: entry.publicReviewScore,
      checkScore: entry.checkScore,
      departmentEvaluationScore: entry.departmentEvaluationScore,
      complaintsCount: entry.complaintsCount,
      resolvedCount: entry.resolvedCount,
      seriousViolations: entry.seriousViolations,
      generalViolations: entry.generalViolations,
      foodSafetyScore: entry.foodSafetyScore,
      remarks: entry.remarks,
      totalPaidInCapital: entry.totalPaidInCapital || 0,
      paidInCapital: entry.paidInCapital || 0,
      brandName: entry.brandName || '',
      brandRatingScore: entry.brandRatingScore || 0,
      categoryVarietyCount: entry.categoryVarietyCount || 0,
      timelinessCount: entry.timelinessCount || 0,
      adminPenaltyCount: entry.adminPenaltyCount || 0,
      businessOrderScore: entry.businessOrderScore ?? 100,
      foodInvolvement: entry.foodInvolvement || '',
      responsibleAccident: entry.responsibleAccident === true || entry.responsibleAccident === '是',
      baselineCapitalTotal: entry.baselineCapitalTotal || 0,
      baselineCapitalProject: entry.baselineCapitalProject || 0,
      baselineArea: entry.baselineArea || 0,
      baselineCategoryVariety: entry.baselineCategoryVariety || 0,
      baselineEfficiency: entry.baselineEfficiency || 0,
      baselineSocial: entry.baselineSocial || 0,
      baselineSocialMax: entry.baselineSocialMax || 0
    })
    setBaselineSource('来自该条录入记录')
    // 设置对应的商户
    const merchant = merchants.find(m => m.merchantNumber === entry.merchantNumber)
    if (merchant) {
      setSelectedMerchant(merchant)
    }
    setIsDialogOpen(true)
  }

  // 加载现有评价数据用于编辑
  const loadExistingEvaluationData = async (merchantNumber: string, batchId: string) => {
    try {
      const fetchEntries = async (url: string) => {
        const response = await fetch(url)
        if (!response.ok) return []
        const result = await response.json()
        return result.success && result.data?.entries ? result.data.entries : []
      }

      // 先按批次精确查询，兼容批次 _id / 批次编号两种关联方式
      let entries = await fetchEntries(
        `/api/evaluations/entries?merchantNumber=${encodeURIComponent(merchantNumber)}&batchId=${encodeURIComponent(batchId)}`
      )

      // 未命中时按批次所属年度+学期兜底查询
      if (entries.length === 0) {
        const batchRes = await fetch(`/api/evaluations/batches/${encodeURIComponent(batchId)}`)
        const batchJson = await batchRes.json()
        if (batchJson.success && batchJson.data?.year) {
          entries = await fetchEntries(
            `/api/evaluations/entries?merchantNumber=${encodeURIComponent(merchantNumber)}&year=${batchJson.data.year}&semester=${batchJson.data.semester || 'spring'}`
          )
        }
      }

      if (entries.length > 0) {
        handleViewEntry(entries[0]) // 复用现有的查看逻辑来填充表单
      }
    } catch (error) {
      console.error('加载现有评价数据失败:', error)
    }
  }

  // 编辑评价录入
  const handleEditEntry = (entry: EvaluationEntry) => {
    handleViewEntry(entry) // 复用查看逻辑
  }

  // 删除评价录入
  const handleDeleteEntry = async (entryId: string) => {
    if (!confirm('确定要删除这条评价录入吗？')) {
      return
    }

    try {
      const response = await fetch(`/api/evaluations/entries/${entryId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        alert('删除成功')
        fetchEvaluationEntries() // 重新获取数据
      } else {
        alert('删除失败')
      }
    } catch (error) {
      console.error('删除评价录入错误:', error)
      alert('删除失败')
    }
  }

  // 重置表单
  const resetForm = () => {
    setForm({
      merchantNumber: '',
      merchantShortName: '',
      totalRegisteredCapital: 0,
      projectRegisteredCapital: 0,
      campusBusinessStartDate: '',
      businessYears: 0,
      businessType: '',
      socialInsuranceCount: 0,
      missingDocuments: 0,
      isChainStore: false,
      missingProfessionalStaff: 0,
      indoorArea: 0,
      outdoorArea: 0,
      totalArea: 0,
      decorationCost: 0,
      equipmentCost: 0,
      totalInvestment: 0,
      unitAreaInvestment: 0,
      renovationDate: '',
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
      remarks: '',
      totalPaidInCapital: 0,
      paidInCapital: 0,
      brandName: '',
      brandRatingScore: 0,
      categoryVarietyCount: 0,
      timelinessCount: 0,
      adminPenaltyCount: 0,
      businessOrderScore: 100,
      foodInvolvement: '',
      responsibleAccident: false,
      baselineCapitalTotal: 0,
      baselineCapitalProject: 0,
      baselineArea: 0,
      baselineCategoryVariety: 0,
      baselineEfficiency: 0,
      baselineSocial: 0,
      baselineSocialMax: 0
    })
    setBaselineSource('')
    setSelectedMerchant(null)
    setEditingEntry(null)
    setIsDialogOpen(false)
  }

  // 保存评价录入
  const handleSave = async () => {
    if (readOnly) {
      alert('该批次已结束或已归档，录入数据只读，不能保存修改')
      return
    }
    if (!selectedMerchant) {
      alert('请先选择商户')
      return
    }

    try {
      // 录入必须落在当前批次：不再回退到“第一个批次”，避免写错批次
      const defaultBatchId = editingEntry?.batchId || selectedBatchId || ''
      if (!defaultBatchId) {
        alert('未选择评价批次，请从「评价批次管理 → 批次详情 → 录入数据」进入')
        return
      }

      // 获取当前用户信息作为录入人员
      const currentUser = localStorage.getItem('user')
      let entryPerson = entryPersonName.trim() || 'unknown'
      if (!entryPersonName.trim() && currentUser) {
        try {
          const userData = JSON.parse(currentUser)
          entryPerson = userData.username || userData.email || 'unknown'
        } catch (e) {
          console.error('解析用户信息失败:', e)
        }
      }

      const evaluationData = {
        batchId: defaultBatchId,
        merchantNumber: selectedMerchant.merchantNumber,
        merchantShortName: form.merchantShortName,
        totalRegisteredCapital: form.totalRegisteredCapital,
        projectRegisteredCapital: form.projectRegisteredCapital,
        businessYears: form.businessYears,
        businessType: form.businessType,
        socialInsuranceCount: form.socialInsuranceCount,
        missingDocuments: form.missingDocuments,
        missingProfessionalStaff: form.missingProfessionalStaff,
        isChainStore: form.isChainStore,
        indoorArea: form.indoorArea,
        outdoorArea: form.outdoorArea,
        totalArea: form.totalArea,
        totalInvestment: form.totalInvestment,
        unitAreaInvestment: form.unitAreaInvestment,
        depreciationRate: form.depreciationRate,
        hasHomeService: form.hasHomeService,
        hasLogisticsService: form.hasLogisticsService,
        hasSharedEquipment: form.hasSharedEquipment,
        publicPriceVarieties: form.publicPriceVarieties,
        priceEvaluation: form.priceEvaluation,
        has24HourService: form.has24HourService,
        averageRevenue3Years: form.averageRevenue3Years,
        businessArea: form.totalArea, // 经营面积等于总面积
        areaEfficiency: form.areaEfficiency,
        publicSatisfactionScore: form.publicSatisfactionScore,
        publicReviewScore: form.publicReviewScore,
        checkScore: form.checkScore,
        departmentEvaluationScore: form.departmentEvaluationScore,
        complaintsCount: form.complaintsCount,
        resolvedCount: form.resolvedCount,
        seriousViolations: form.seriousViolations,
        generalViolations: form.generalViolations,
        foodSafetyScore: form.foodSafetyScore,
        remarks: form.remarks,
        totalPaidInCapital: form.totalPaidInCapital,
        paidInCapital: form.paidInCapital,
        brandName: form.brandName,
        brandRatingScore: form.brandRatingScore,
        categoryVarietyCount: form.categoryVarietyCount,
        timelinessCount: form.timelinessCount || (form.has24HourService ? 1 : 0),
        adminPenaltyCount: form.adminPenaltyCount,
        businessOrderScore: form.businessOrderScore,
        foodInvolvement: form.foodInvolvement,
        responsibleAccident: form.responsibleAccident,
        baselineCapitalTotal: form.baselineCapitalTotal,
        baselineCapitalProject: form.baselineCapitalProject,
        baselineArea: form.baselineArea,
        baselineCategoryVariety: form.baselineCategoryVariety,
        baselineEfficiency: form.baselineEfficiency,
        baselineSocial: form.baselineSocial,
        baselineSocialMax: form.baselineSocialMax,
        entryPerson: entryPerson
      }



      // 判断是新增还是编辑
      const isEditing = editingEntry && editingEntry._id
      const url = isEditing ? `/api/evaluations/entries/${editingEntry._id}` : '/api/evaluations/entries'
      const method = isEditing ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(evaluationData)
      })

      const result = await response.json()

      if (result.success) {
        alert(isEditing ? '更新成功！' : '保存成功！')
        resetForm()
        fetchEvaluationEntries() // 重新获取数据而不是刷新页面
      } else {
        alert((isEditing ? '更新失败：' : '保存失败：') + result.error)
      }
    } catch (error) {
      console.error('保存失败:', error)
      alert('保存失败，请重试')
    }
  }

  // 选择商户
  const handleMerchantSelect = (merchant: Merchant) => {
    setSelectedMerchant(merchant)
    setForm(prev => ({
      ...prev,
      merchantNumber: merchant.merchantNumber,
      merchantShortName: merchant.name // 使用商户名称作为简称
    }))
    setMerchantSearchValue('')
    const batch = batches.find((b: any) => String(b._id) === selectedBatchId)
    if (batch) {
      loadScoringBaselines(merchant, batch, String(batch._id))
    }
  }

  // 获取商户分类列表
  const getCategories = () => {
    const categories = Array.from(new Set(merchants.map(m => m.primaryCategory).filter(Boolean)))
    return ['all', ...categories]
  }

  // 过滤商户列表
  const getFilteredMerchants = () => {
    // 新增录入时，本批次已录入的商户不再出现在可选列表，避免重复录入
    let filtered = editingEntry
      ? merchants
      : merchants.filter(m => !enteredMerchantNumbers.has(m.merchantNumber))
    
    // 按分类过滤
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(m => m.primaryCategory === selectedCategory)
    }
    
    // 按搜索关键词过滤
    if (merchantSearchValue) {
      const searchLower = merchantSearchValue.toLowerCase()
      filtered = filtered.filter(m => 
        m.name.toLowerCase().includes(searchLower) ||
        m.merchantNumber.toLowerCase().includes(searchLower) ||
        (m.primaryCategory && m.primaryCategory.toLowerCase().includes(searchLower))
      )
    }
    
    return filtered
  }

  // 批次上下文尚未解析完成时先显示加载态，避免闪出“请从批次管理进入”的提示
  if (!initDone) {
    return (
      <div className="min-h-screen bg-gray-50">
        <AdminNav />
        <div className="container mx-auto py-16 text-center text-gray-500">正在加载批次与名册…</div>
      </div>
    )
  }

  // 没有批次上下文时，不猜测批次，引导回批次管理统一入口
  if (!selectedBatchId) {
    return (
      <div className="min-h-screen bg-gray-50">
        <AdminNav />
        <div className="container mx-auto py-16">
          <Card className="mx-auto max-w-xl text-center">
            <CardHeader>
              <CardTitle>请从「评价批次管理」进入录入</CardTitle>
              <CardDescription>
                录入数据必须绑定具体批次。请先在批次列表找到进行中的批次，点击「录入数据」。
                已完成或已归档的历史批次只读，不能录入。
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/admin/evaluations">
                <Button>前往评价批次管理</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="container mx-auto py-8 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">基本情况录入管理</h1>
            <p className="text-muted-foreground">
              校园商贸服务项目评价信息采集与录入
            </p>
          </div>
          <div className="flex items-center gap-3">
            {readOnly ? (
              <Badge className="bg-slate-100 text-slate-700">
                <Lock className="mr-1 h-3 w-3" />
                {getBatchUiStateLabel(selectedBatch)}：{selectedBatch?.name}
              </Badge>
            ) : (
              <div className="flex items-center gap-2">
                <Label className="whitespace-nowrap">评价批次</Label>
                <Select value={selectedBatchId || ''} onValueChange={handleBatchChange}>
                  <SelectTrigger className="w-[240px] bg-white">
                    <SelectValue placeholder="选择可录入批次" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-gray-200 shadow-lg">
                    {editableBatches.map((batch: any) => (
                      <SelectItem key={String(batch._id)} value={String(batch._id)}>
                        {batch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <Button 
            variant="outline" 
            disabled={readOnly}
            onClick={() => window.location.href = selectedBatchId ? `/admin/evaluations/import?batch=${selectedBatchId}` : '/admin/evaluations/import'}
          >
            导入数据
          </Button>
            <Button
              variant="outline"
              onClick={() => {
                const params = new URLSearchParams()
                if (selectedBatchId) params.set('testBatch', selectedBatchId)
                window.location.href = `/admin/evaluations/compare${params.toString() ? `?${params.toString()}` : ''}`
              }}
            >
              录入结果对比
            </Button>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  disabled={readOnly}
                  onClick={() => { setEditingEntry(null); resetForm(); }}
                >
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
                    <div className="space-y-2">
                      <Input
                        placeholder="搜索商户名称、编号或分类..."
                        value={merchantSearchValue}
                        onChange={(e) => setMerchantSearchValue(e.target.value)}
                        className="w-full"
                      />
                      <Select 
                        value={selectedMerchant?._id?.toString() || ''} 
                        onValueChange={(value) => {
                          const merchant = merchants.find(m => m._id?.toString() === value)
                          if (merchant) {
                            handleMerchantSelect(merchant)
                          }
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="选择商户" />
                        </SelectTrigger>
                        <SelectContent className="bg-white border border-gray-200 shadow-lg max-h-64">
                          {getFilteredMerchants().map((merchant) => (
                            <SelectItem 
                              key={merchant._id?.toString()} 
                              value={merchant._id?.toString() || ''}
                              className="cursor-pointer hover:bg-gray-50"
                            >
                              <div className="flex flex-col">
                                <span className="font-medium">{merchant.name || '未知商户'}</span>
                                <span className="text-sm text-gray-500">
                                  {merchant.merchantNumber || '无编号'} - {merchant.primaryCategory || '未分类'}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="entryPersonName">录入人（填报核对追踪）</Label>
                    <Input
                      id="entryPersonName"
                      value={entryPersonName}
                      onChange={(e) => setEntryPersonName(e.target.value)}
                      placeholder="填写录入人姓名"
                    />
                  </div>
                  <div>
                    <Label>商户编号</Label>
                    <Input
                      value={selectedMerchant?.merchantNumber || ''}
                      disabled
                      placeholder="自动填充"
                    />
                  </div>
                </div>
              </div>

              {/* 基本信息 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">基本信息</h3>
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <Label htmlFor="merchantShortName">商户简称</Label>
                    <Input
                      id="merchantShortName"
                      value={form.merchantShortName}
                      onChange={(e) => setForm({ ...form, merchantShortName: e.target.value })}
                      placeholder="商户简称"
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
                    <Label htmlFor="campusBusinessStartDate">在校内开始经营日期</Label>
                    <Input
                      id="campusBusinessStartDate"
                      type="date"
                      value={form.campusBusinessStartDate}
                      onChange={(e) => {
                        const startDate = e.target.value
                        let businessYears = 0
                        
                        if (startDate) {
                          const startYear = new Date(startDate).getFullYear()
                          const currentYear = new Date().getFullYear()
                          businessYears = currentYear - startYear
                        }
                        
                        setForm({ 
                          ...form, 
                          campusBusinessStartDate: startDate,
                          businessYears: businessYears
                        })
                      }}
                      placeholder="选择开始经营日期"
                    />
                  </div>
                  <div>
                    <Label htmlFor="businessYears">经营年限（年，填写日期自动计算）</Label>
                    <Input
                      id="businessYears"
                      type="number"
                      step="0.1"
                      value={form.businessYears}
                      onChange={(e) => setForm({ ...form, businessYears: Number(e.target.value) })}
                      placeholder="无开始日期时按此年限计分"
                    />
                  </div>
                  <div>
                    <Label htmlFor="totalPaidInCapital">总公司实缴资金（万元）</Label>
                    <Input
                      id="totalPaidInCapital"
                      type="number"
                      step="0.01"
                      value={form.totalPaidInCapital}
                      onChange={(e) => setForm({ ...form, totalPaidInCapital: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="paidInCapital">本项目实缴资金（万元）</Label>
                    <Input
                      id="paidInCapital"
                      type="number"
                      step="0.01"
                      value={form.paidInCapital}
                      onChange={(e) => setForm({ ...form, paidInCapital: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="businessType">企业性质</Label>
                  <Select value={form.businessType} onValueChange={(value) => setForm({ ...form, businessType: value })}>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="选择企业性质" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-gray-200 shadow-lg">
                      <SelectItem value="国有企业" className="hover:bg-gray-50">国有企业</SelectItem>
                      <SelectItem value="股份有限公司" className="hover:bg-gray-50">股份有限公司</SelectItem>
                      <SelectItem value="有限责任公司" className="hover:bg-gray-50">有限责任公司</SelectItem>
                      <SelectItem value="个人独资企业" className="hover:bg-gray-50">个人独资企业</SelectItem>
                      <SelectItem value="合伙企业" className="hover:bg-gray-50">合伙企业</SelectItem>
                      <SelectItem value="个体工商户" className="hover:bg-gray-50">个体工商户</SelectItem>
                      <SelectItem value="免证照" className="hover:bg-gray-50">免证照</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* 品牌与品类 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">品牌与品类</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="brandName">商业品牌名称</Label>
                    <Input
                      id="brandName"
                      value={form.brandName}
                      onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                      placeholder="如：麦当劳、瑞幸咖啡"
                    />
                  </div>
                  <div>
                    <Label htmlFor="brandRatingScore">商业品牌评分（0-3 分）</Label>
                    <Input
                      id="brandRatingScore"
                      type="number"
                      step="0.5"
                      min={0}
                      max={3}
                      value={form.brandRatingScore}
                      onChange={(e) => {
                        const value = Math.min(3, Math.max(0, Number(e.target.value)))
                        setForm({ ...form, brandRatingScore: value })
                      }}
                      placeholder="0-3"
                    />
                  </div>
                  <div>
                    <Label htmlFor="categoryVarietyCount">品类数量（现场 SKU/服务种类）</Label>
                    <Input
                      id="categoryVarietyCount"
                      type="number"
                      value={form.categoryVarietyCount}
                      onChange={(e) => setForm({ ...form, categoryVarietyCount: Number(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="timelinessCount">时效措施项数（24小时营业/小时达等）</Label>
                    <Input
                      id="timelinessCount"
                      type="number"
                      value={form.timelinessCount}
                      onChange={(e) => setForm({ ...form, timelinessCount: Number(e.target.value) })}
                      placeholder="每项 1 分，封顶 1 分"
                    />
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
                      onChange={(e) => {
                        const newIndoorArea = Number(e.target.value)
                        const newTotalArea = newIndoorArea + form.outdoorArea
                        setForm({ 
                          ...form, 
                          indoorArea: newIndoorArea,
                          totalArea: newTotalArea,
                          businessArea: newTotalArea, // 经营面积等于总面积
                          unitAreaInvestment: newTotalArea > 0 ? Number((form.totalInvestment / newTotalArea).toFixed(2)) : 0,
                          areaEfficiency: newTotalArea > 0 ? Number((form.averageRevenue3Years / newTotalArea).toFixed(2)) : 0
                        })
                      }}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="outdoorArea">室外面积（㎡）</Label>
                    <Input
                      id="outdoorArea"
                      type="number"
                      value={form.outdoorArea}
                      onChange={(e) => {
                        const newOutdoorArea = Number(e.target.value)
                        const newTotalArea = form.indoorArea + newOutdoorArea
                        setForm({ 
                          ...form, 
                          outdoorArea: newOutdoorArea,
                          totalArea: newTotalArea,
                          businessArea: newTotalArea, // 经营面积等于总面积
                          unitAreaInvestment: newTotalArea > 0 ? Number((form.totalInvestment / newTotalArea).toFixed(2)) : 0,
                          areaEfficiency: newTotalArea > 0 ? Number((form.averageRevenue3Years / newTotalArea).toFixed(2)) : 0
                        })
                      }}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="totalArea">总面积（㎡）</Label>
                    <Input
                      id="totalArea"
                      type="number"
                      value={form.totalArea}
                      readOnly
                      className="bg-gray-50"
                      placeholder="自动计算"
                    />
                  </div>
                </div>
              </div>

              {/* 投资信息 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">投资信息</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="decorationCost">门店装修费用（万元）</Label>
                    <Input
                      id="decorationCost"
                      type="number"
                      value={form.decorationCost}
                      onChange={(e) => {
                        const newDecorationCost = Number(e.target.value)
                        const newTotalInvestment = newDecorationCost + form.equipmentCost
                        setForm({ 
                          ...form, 
                          decorationCost: newDecorationCost,
                          totalInvestment: newTotalInvestment,
                          unitAreaInvestment: form.totalArea > 0 ? Number((newTotalInvestment / form.totalArea).toFixed(2)) : 0
                        })
                      }}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="equipmentCost">设备投入费用（万元）</Label>
                    <Input
                      id="equipmentCost"
                      type="number"
                      value={form.equipmentCost}
                      onChange={(e) => {
                        const newEquipmentCost = Number(e.target.value)
                        const newTotalInvestment = form.decorationCost + newEquipmentCost
                        setForm({ 
                          ...form, 
                          equipmentCost: newEquipmentCost,
                          totalInvestment: newTotalInvestment,
                          unitAreaInvestment: form.totalArea > 0 ? Number((newTotalInvestment / form.totalArea).toFixed(2)) : 0
                        })
                      }}
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="totalInvestment">总投入（万元）</Label>
                    <Input
                      id="totalInvestment"
                      type="number"
                      value={form.totalInvestment}
                      readOnly
                      className="bg-gray-50"
                      placeholder="自动计算"
                    />
                  </div>
                  <div>
                    <Label htmlFor="unitAreaInvestment">单位面积投入（万元/㎡）</Label>
                    <Input
                      id="unitAreaInvestment"
                      type="number"
                      step="0.01"
                      value={form.unitAreaInvestment}
                      readOnly
                      className="bg-gray-50"
                      placeholder="自动计算"
                    />
                  </div>
                  <div>
                    <Label htmlFor="renovationDate">装修改造日期</Label>
                    <Input
                      id="renovationDate"
                      type="date"
                      value={form.renovationDate}
                      onChange={(e) => {
                        const renovationDate = e.target.value
                        let depreciationRate = 0
                        
                        if (renovationDate) {
                          const renovationYear = new Date(renovationDate).getFullYear()
                          const currentYear = new Date().getFullYear()
                          const yearsElapsed = currentYear - renovationYear
                          
                          // 按照10年折旧期计算，每年折旧10%
                          depreciationRate = Math.min(yearsElapsed * 0.1, 1.0)
                        }
                        
                        setForm({ 
                          ...form, 
                          renovationDate: renovationDate,
                          depreciationRate: Number(depreciationRate.toFixed(2))
                        })
                      }}
                      placeholder="选择装修改造日期"
                    />
                  </div>
                  <div>
                    <Label htmlFor="depreciationRate">折旧率</Label>
                    <Input
                      id="depreciationRate"
                      type="number"
                      step="0.01"
                      value={form.depreciationRate}
                      readOnly
                      className="bg-gray-50"
                      placeholder="自动计算"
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
                      onChange={(e) => {
                        const newRevenue = Number(e.target.value)
                        setForm({ 
                          ...form, 
                          averageRevenue3Years: newRevenue,
                          areaEfficiency: form.totalArea > 0 ? Number((newRevenue / form.totalArea).toFixed(2)) : 0
                        })
                      }}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="businessArea">经营面积（自动等于总面积）</Label>
                    <Input
                      id="businessArea"
                      type="number"
                      value={form.businessArea}
                      readOnly
                      className="bg-gray-50"
                      placeholder="自动计算"
                    />
                  </div>
                  <div>
                    <Label htmlFor="areaEfficiency">坪效值</Label>
                    <Input
                      id="areaEfficiency"
                      type="number"
                      step="0.01"
                      value={form.areaEfficiency}
                      readOnly
                      className="bg-gray-50"
                      placeholder="自动计算"
                    />
                  </div>
                </div>
              </div>
              {/* 评分信息 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">评分信息</h3>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="publicSatisfactionScore">群众满意度调查分值（2026 秋不计分）</Label>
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
                    <Label htmlFor="publicReviewScore">大众点评分值（2026 秋不计分）</Label>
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
                    <Label htmlFor="checkScore">清点评分值（5 分制）</Label>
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
                    <Label htmlFor="departmentEvaluationScore">二级单位评价分值（10 分制）</Label>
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
                <div className="grid grid-cols-4 gap-4">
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
                  <div>
                    <Label htmlFor="foodInvolvement">是否涉及食品</Label>
                    <Select
                      value={form.foodInvolvement || ''}
                      onValueChange={(value) => setForm({ ...form, foodInvolvement: value })}
                    >
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="选择是否涉及食品" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="是">是</SelectItem>
                        <SelectItem value="否">否（非食品单位按另一口径计分）</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="adminPenaltyCount">专业领域行政处罚次数</Label>
                    <Input
                      id="adminPenaltyCount"
                      type="number"
                      value={form.adminPenaltyCount}
                      onChange={(e) => setForm({ ...form, adminPenaltyCount: Number(e.target.value) })}
                      placeholder="每次扣 4 分"
                    />
                  </div>
                  <div>
                    <Label htmlFor="businessOrderScore">商贸秩序日常检查得分（0-100）</Label>
                    <Input
                      id="businessOrderScore"
                      type="number"
                      step="0.01"
                      min={0}
                      max={100}
                      value={form.businessOrderScore}
                      onChange={(e) => {
                        const value = Math.min(100, Math.max(0, Number(e.target.value)))
                        setForm({ ...form, businessOrderScore: value })
                      }}
                      placeholder="100"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="responsibleAccident">是否发生责任事故（直接评级 E）</Label>
                    <Select
                      value={form.responsibleAccident ? 'true' : 'false'}
                      onValueChange={(value) => setForm({ ...form, responsibleAccident: value === 'true' })}
                    >
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="选择是否发生责任事故" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="false">否</SelectItem>
                        <SelectItem value="true">是（评级直接为 E）</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              {/* 评分基准值 */}
              <div className="space-y-3 rounded-md border border-gray-200 bg-gray-50 p-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-gray-900">评分基准值（评分表分母）</h3>
                  <span className="text-xs text-gray-500">{baselineSource || '选择商户后自动带出'}</span>
                </div>
                <div className="grid grid-cols-4 gap-3">
                  <div>
                    <Label htmlFor="baselineCapitalTotal">总公司注册资金基准（万元）</Label>
                    <Input
                      id="baselineCapitalTotal"
                      type="number"
                      step="0.01"
                      value={form.baselineCapitalTotal}
                      onChange={(e) => setForm({ ...form, baselineCapitalTotal: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="baselineCapitalProject">本项目注册资金基准（万元）</Label>
                    <Input
                      id="baselineCapitalProject"
                      type="number"
                      step="0.01"
                      value={form.baselineCapitalProject}
                      onChange={(e) => setForm({ ...form, baselineCapitalProject: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="baselineArea">经营面积基准（㎡）</Label>
                    <Input
                      id="baselineArea"
                      type="number"
                      step="0.01"
                      value={form.baselineArea}
                      onChange={(e) => setForm({ ...form, baselineArea: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="baselineCategoryVariety">品类数量基准</Label>
                    <Input
                      id="baselineCategoryVariety"
                      type="number"
                      step="0.01"
                      value={form.baselineCategoryVariety}
                      onChange={(e) => setForm({ ...form, baselineCategoryVariety: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="baselineEfficiency">坪效基准（万元/㎡）</Label>
                    <Input
                      id="baselineEfficiency"
                      type="number"
                      step="0.01"
                      value={form.baselineEfficiency}
                      onChange={(e) => setForm({ ...form, baselineEfficiency: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="baselineSocial">社保人数基准（人）</Label>
                    <Input
                      id="baselineSocial"
                      type="number"
                      step="0.01"
                      value={form.baselineSocial}
                      onChange={(e) => setForm({ ...form, baselineSocial: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <p className="text-xs text-gray-500">
                  基准值来自评分表（按二级分类给定），人工填报时自动沿用同期正式录入的基准，保证与正式结果可比；如评分表调整可在此直接修改。
                </p>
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
              <Button onClick={handleSave} disabled={readOnly}>
                <Save className="w-4 h-4 mr-2" />
                {readOnly ? '只读不可保存' : '保存'}
              </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

      {/* 只读提示：已完成/已归档批次不可录入 */}
      {readOnly && (
        <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Lock className="h-4 w-4" />
          <span>
            该批次为「{getBatchUiStateLabel(selectedBatch)}」，历史录入只读，不能新增、编辑、删除或导入；
            如需继续录入，请在批次管理中新建/开始当前学期的评价批次。
          </span>
        </div>
      )}

      {/* 基本情况录入列表 */}
      <Card>
        <CardHeader>
          <CardTitle>基本情况录入记录</CardTitle>
          <CardDescription>
            当前批次已录入 {evaluationEntries.length} 条 / 名册商户 {merchants.length} 家
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>商户编号</TableHead>
                <TableHead>评价批次</TableHead>
                <TableHead>商户名称</TableHead>
                <TableHead>企业性质</TableHead>
                <TableHead>注册资金(万元)</TableHead>
                <TableHead>经营年限(年)</TableHead>
                <TableHead>总面积(㎡)</TableHead>
                <TableHead>近三年营业额(万元)</TableHead>
                <TableHead>录入人</TableHead>
                <TableHead>录入时间</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {evaluationEntries.map((entry, index) => {
                // 根据商户编号获取商户信息
                const merchant = merchants.find(m => m.merchantNumber === entry.merchantNumber);
                const entryBatch = batches.find((b: any) => String(b._id) === entry.batchId || b.batchId === entry.batchId);
                return (
                <TableRow key={entry._id}>
                  <TableCell className="font-medium">{entry.merchantNumber}</TableCell>
                  <TableCell>{entryBatch?.name || entry.batchId || '-'}</TableCell>
                  <TableCell>{merchant?.name || entry.merchantShortName || '未知商户'}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{entry.businessType}</Badge>
                  </TableCell>
                  <TableCell>{entry.totalRegisteredCapital || entry.projectRegisteredCapital || 0}</TableCell>
                  <TableCell>
                    {entry.campusBusinessStartDate ? 
                      new Date().getFullYear() - new Date(entry.campusBusinessStartDate).getFullYear() : 0
                    }
                  </TableCell>
                  <TableCell>{entry.totalArea || 0}</TableCell>
                  <TableCell>{entry.averageRevenue3Years || 0}</TableCell>
                  <TableCell>{entry.entryInfo?.entryPerson || '-'}</TableCell>
                  <TableCell>{new Date(entry.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => handleViewEntry(entry)}>
                        查看
                      </Button>
                      {!readOnly && (
                        <>
                          <Button variant="outline" size="sm" onClick={() => handleEditEntry(entry)}>
                            编辑
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleDeleteEntry(entry._id!)}>
                            删除
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      </div>
    </div>
  )
}