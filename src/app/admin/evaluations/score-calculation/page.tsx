'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ArrowLeftIcon } from '@radix-ui/react-icons'
import { Calculator } from 'lucide-react'
import { EvaluationEntry } from '@/models/evaluation-entry'
import { SpecialScoreEntry } from '@/models/special-score-entry'
import { Merchant } from '@/models/merchant'
import AdminNav from '@/components/admin-nav'

// 禁用静态生成
export const dynamic = 'force-dynamic'

// 评价分数计算结果接口
interface ScoreCalculationResult {
  // 企业实力部分 (22%)
  enterpriseStrength: {
    registeredCapital: number // 注册资金 (5分)
    businessYears: number // 经营年限 (3分)
    enterpriseType: number // 企业类型 (4分)
    managementStandard: number // 管理规范 (10分)
    subtotal: number
  }
  
  // 硬件设施部分 (10%)
  hardwareFacilities: {
    businessArea: number // 经营面积 (2分)
    investmentDepreciation: number // 投入折旧 (8分)
    subtotal: number
  }
  
  // 运营情况部分 (68%)
  operationStatus: {
    priceEvaluation: number // 价格评价 (6分)
    areaEfficiency: number // 坪效 (8分)
    satisfaction: number // 满意度 (20分)
    serviceCapability: number // 服务能力 (14分)
    compliance: number // 合规情况 (20分)
    subtotal: number
  }
  
  // 专项分数
  specialScores: {
    totalDeduction: number // 总减分
    totalBonus: number // 总加分
    netScore: number // 净分数
  }
  
  // 总分
  totalScore: number
  grade: 'A' | 'B' | 'C' | 'D'
}

function ScoreCalculationContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  // 支持两种URL参数格式：merchantNumber/batchId 和 merchant/batch
  const merchantNumber = searchParams?.get('merchantNumber') || searchParams?.get('merchant')
  const batchId = searchParams?.get('batchId') || searchParams?.get('batch')
  
  const [loading, setLoading] = useState(true)
  const [merchant, setMerchant] = useState<Merchant | null>(null)
  const [evaluationEntry, setEvaluationEntry] = useState<EvaluationEntry | null>(null)
  const [specialScoreEntry, setSpecialScoreEntry] = useState<SpecialScoreEntry | null>(null)
  const [calculationResult, setCalculationResult] = useState<ScoreCalculationResult | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  
  useEffect(() => {
    if (merchantNumber && batchId) {
      loadData()
    }
  }, [merchantNumber, batchId])
  
  const loadData = async () => {
    try {
      setLoading(true)
      
      // 并行加载数据
      const [merchantRes, evaluationRes, specialScoreRes] = await Promise.all([
        fetch(`/api/merchants?code=${merchantNumber}`),
        // 修改查询条件，包含 draft 和 submitted 状态的评价条目
        fetch(`/api/evaluations/entries?merchantNumber=${merchantNumber}&batchId=${batchId}`),
        fetch(`/api/evaluations/special-scores?merchantNumber=${merchantNumber}&batchId=${batchId}`)
      ])
      
      const merchantData = await merchantRes.json()
      const evaluationData = await evaluationRes.json()
      const specialScoreData = await specialScoreRes.json()
      
      console.log('=== API响应调试信息 ===')
      console.log('查询参数 - 商户编号:', merchantNumber, '批次ID:', batchId)
      console.log('商户API响应:', merchantData)
      console.log('评价条目API响应:', evaluationData)
      console.log('特殊分数API响应:', specialScoreData)
      
      if (merchantData.success && merchantData.data && merchantData.data.length > 0) {
        console.log('设置商户数据:', merchantData.data[0])
        setMerchant(merchantData.data[0])
      } else {
        console.log('商户查询失败:', merchantData)
      }
      
      // 检查评价条目数据结构
      console.log('评价条目数据结构检查:', {
        success: evaluationData.success,
        hasData: !!evaluationData.data,
        dataType: typeof evaluationData.data,
        isArray: Array.isArray(evaluationData.data),
        dataLength: evaluationData.data?.length || 0,
        entries: evaluationData.data?.entries?.length || 0
      })
      
      // 处理评价条目数据 - 支持两种数据结构
      let evaluationEntries = []
      if (evaluationData.success && evaluationData.data) {
        if (Array.isArray(evaluationData.data)) {
          // 直接数组格式
          evaluationEntries = evaluationData.data
        } else if (evaluationData.data.entries && Array.isArray(evaluationData.data.entries)) {
          // 分页格式
          evaluationEntries = evaluationData.data.entries
        }
      }
      
      console.log('处理后的评价条目:', evaluationEntries)
      
      if (evaluationEntries.length > 0) {
        console.log('设置评价条目数据:', evaluationEntries[0])
        setEvaluationEntry(evaluationEntries[0])
      } else {
        console.log('评价条目查询失败:', evaluationData)
      }
      
      if (specialScoreData.success && specialScoreData.data && specialScoreData.data.length > 0) {

        setSpecialScoreEntry(specialScoreData.data[0])
      } else {

      }
      
    } catch (error) {
      console.error('加载数据失败:', error)
      alert('加载数据失败')
    } finally {
      setLoading(false)
    }
  }
  
  // 计算评价分数
  useEffect(() => {
    if (evaluationEntry) {
      calculateScore()
    }
  }, [evaluationEntry, specialScoreEntry])
  
  const calculateScore = () => {
    if (!evaluationEntry) return
    
    const result: ScoreCalculationResult = {
      enterpriseStrength: {
        registeredCapital: 0,
        businessYears: 0,
        enterpriseType: 0,
        managementStandard: 0,
        subtotal: 0
      },
      hardwareFacilities: {
        businessArea: 0,
        investmentDepreciation: 0,
        subtotal: 0
      },
      operationStatus: {
        priceEvaluation: 0,
        areaEfficiency: 0,
        satisfaction: 0,
        serviceCapability: 0,
        compliance: 0,
        subtotal: 0
      },
      specialScores: {
        totalDeduction: specialScoreEntry?.totalDeductionPoints || 0,
        totalBonus: specialScoreEntry?.totalBonusPoints || 0,
        netScore: specialScoreEntry?.netPoints || 0
      },
      totalScore: 0,
      grade: 'D'
    }
    
    // 1. 企业实力计算 (22分)
    // 1.1 注册资金 (5分)
    const totalCapital = evaluationEntry.totalRegisteredCapital
    const projectCapital = evaluationEntry.projectRegisteredCapital
    // 简化计算：按注册资金比例给分，最高5分
    result.enterpriseStrength.registeredCapital = Math.min(
      (totalCapital / 3000) * 2 + (projectCapital / 3000) * 3, 5
    )
    
    // 1.2 经营年限 (3分)
    const businessYears = evaluationEntry.campusBusinessStartDate ? 
      new Date().getFullYear() - new Date(evaluationEntry.campusBusinessStartDate).getFullYear() : 0
    result.enterpriseStrength.businessYears = Math.min(
      (businessYears / 6) * 3, 3
    )
    
    // 1.3 企业类型 (4分)
    const typeScores: { [key: string]: number } = {
      '国有企业': 4,
      '股份公司': 4,
      '有限责任公司': 3,
      '个人独资': 2,
      '个体户': 1,
      '免证照': 1
    }
    result.enterpriseStrength.enterpriseType = typeScores[evaluationEntry.businessType] || 1
    
    // 1.4 管理规范 (10分) - 基于社保人数、文件完整性等
    let managementScore = 10
    managementScore -= evaluationEntry.missingDocuments * 0.5 // 每缺少一项文件扣0.5分
    managementScore -= evaluationEntry.missingProfessionalStaff * 1 // 每缺少一个专业人员扣1分
    result.enterpriseStrength.managementStandard = Math.max(managementScore, 0)
    
    result.enterpriseStrength.subtotal = 
      result.enterpriseStrength.registeredCapital +
      result.enterpriseStrength.businessYears +
      result.enterpriseStrength.enterpriseType +
      result.enterpriseStrength.managementStandard
    
    // 2. 硬件设施计算 (10分)
    // 2.1 经营面积 (2分)
    const totalArea = evaluationEntry.indoorArea + evaluationEntry.outdoorArea * 0.5
    result.hardwareFacilities.businessArea = Math.min((totalArea / 100) * 2, 2) // 假设100㎡为基准
    
    // 2.2 投入折旧 (8分) - 基于年限平均法计算折旧
    if (evaluationEntry.totalInvestment > 0 && evaluationEntry.businessArea > 0) {
      const unitInvestment = evaluationEntry.totalInvestment / evaluationEntry.businessArea // 单位面积投入 (万元/㎡)
      
      // 假设装修设备使用年限为10年，残值率为5%，每年递减10%
      const usageYears = 3 // 假设已使用3年
      const depreciationRate = 0.1 // 每年递减10%
      const residualRate = 0.05 // 残值率5%
      
      // 计算当前价值：原值 * (1 - 残值率) * (1 - 折旧率)^使用年数 + 原值 * 残值率
      const currentValue = unitInvestment * (1 - residualRate) * Math.pow(1 - depreciationRate, usageYears) + unitInvestment * residualRate
      
      // 基准单位面积投入假设为50万元/㎡
      const baselineInvestment = 50
      result.hardwareFacilities.investmentDepreciation = Math.min((currentValue / baselineInvestment) * 8, 8)
    }
    
    result.hardwareFacilities.subtotal = 
      result.hardwareFacilities.businessArea +
      result.hardwareFacilities.investmentDepreciation
    
    // 3. 运营情况计算 (68分)
    // 3.1 价格评价 (6分) - 基于文档公式
    let priceScore = 0
    
    // 根据价格评价方式计算基础分数
    if (evaluationEntry.priceEvaluationMethod === '调研报告') {
      // 调研报告: (1-a_加权) × 5 + c - d
      const weightedAverage = evaluationEntry.priceWeightedAverage || 0
      priceScore = (1 - weightedAverage) * 5
    } else if (evaluationEntry.priceEvaluationMethod === '对比表') {
      // 对比表: (B/b) × 6 + c - d
      // B: 校内价格, b: 校外价格
      const priceRatio = evaluationEntry.priceComparisonRatio || 1
      priceScore = priceRatio * 6
    } else {
      // 其他方式: 5 + c - d
      priceScore = 5
      
      // 兼容旧数据的处理方式
      if (evaluationEntry.priceEvaluation === '低于市场价') {
        priceScore = 6
      } else if (evaluationEntry.priceEvaluation === '与市场价持平') {
        priceScore = 4
      } else if (evaluationEntry.priceEvaluation === '高于市场价') {
        priceScore = 2
      }
    }
    
    // 连锁店统一定价加分 (c)
    if (evaluationEntry.isChainStore) {
      priceScore += 2
    }
    
    // 未明码标价次数减分 (d)
    const noPriceTagCount = evaluationEntry.noPriceTagCount || 0
    priceScore -= noPriceTagCount * 1
    
    // 确保分数在0-6分范围内
    result.operationStatus.priceEvaluation = Math.max(0, Math.min(priceScore, 6))
    
    // 3.2 坪效 (8分) - 基于文档公式: S = (近三年均营业额/经营面积) ÷ X_基准 × 8
    if (evaluationEntry.averageRevenue3Years > 0 && evaluationEntry.businessArea > 0) {
      const areaEfficiency = evaluationEntry.averageRevenue3Years / evaluationEntry.businessArea // 万元/㎡
      const baselineEfficiency = 10 // 基准坪效值，假设为10万元/㎡
      result.operationStatus.areaEfficiency = Math.min((areaEfficiency / baselineEfficiency) * 8, 8)
    }
    
    // 3.3 满意度 (20分) - 基于文档公式: S = (4a_大众点评 + 4b_清点评 + 2e_二级单位 + 2k_问卷) / 4
    // 注意：这里假设问卷调查分数就是群众满意度调查分值
    const satisfactionScore = (
      4 * (evaluationEntry.publicReviewScore || 0) +
      4 * (evaluationEntry.checkScore || 0) +
      2 * (evaluationEntry.departmentEvaluationScore || 0) +
      2 * (evaluationEntry.publicSatisfactionScore || 0)
    ) / 4
    
    // 将满意度分数转换为20分制
    result.operationStatus.satisfaction = Math.min((satisfactionScore / 100) * 20, 20)
    
    // 3.4 服务能力 (14分)
    let serviceScore = 0
    if (evaluationEntry.hasHomeService) serviceScore += 3
    if (evaluationEntry.hasLogisticsService) serviceScore += 3
    if (evaluationEntry.hasSharedEquipment) serviceScore += 3
    if (evaluationEntry.has24HourService) serviceScore += 3
    serviceScore += Math.min(evaluationEntry.publicPriceVarieties / 10, 2) // 公示价格种类
    result.operationStatus.serviceCapability = Math.min(serviceScore, 14)
    
    // 3.5 合规情况 (20分)
    let complianceScore = 20
    complianceScore -= evaluationEntry.complaintsCount * 2 // 每个投诉扣2分
    complianceScore -= evaluationEntry.seriousViolations * 5 // 每个严重违规扣5分
    complianceScore -= evaluationEntry.generalViolations * 2 // 每个一般违规扣2分
    complianceScore += evaluationEntry.resolvedCount * 1 // 每个解决的问题加1分
    
    // 根据文档减分项规则进行额外扣分
    if (evaluationEntry.hasUnlicensedOperation) complianceScore -= 15 // 无证经营 -15分
    if (evaluationEntry.hasRepeatedViolations) complianceScore -= 15 // 重复问题 -15分
    if (evaluationEntry.hasRefusedInspection) complianceScore -= 30 // 抗拒检查 -30分
    if (evaluationEntry.hasFoodSafetyIncident) complianceScore -= 30 // 食品安全事故 -30分
    
    result.operationStatus.compliance = Math.max(complianceScore, 0)
    
    result.operationStatus.subtotal = 
      result.operationStatus.priceEvaluation +
      result.operationStatus.areaEfficiency +
      result.operationStatus.satisfaction +
      result.operationStatus.serviceCapability +
      result.operationStatus.compliance
    
    // 4. 计算总分
    result.totalScore = 
      result.enterpriseStrength.subtotal +
      result.hardwareFacilities.subtotal +
      result.operationStatus.subtotal +
      result.specialScores.netScore
    
    // 5. 确定等级
    if (result.totalScore >= 90) {
      result.grade = 'A'
    } else if (result.totalScore >= 75) {
      result.grade = 'B'
    } else if (result.totalScore >= 60) {
      result.grade = 'C'
    } else {
      result.grade = 'D'
    }
    
    setCalculationResult(result)
  }
  
  // 提交评价分数
  const handleSubmitScore = async () => {
    if (!calculationResult || !evaluationEntry || !merchant) {
      alert('计算结果不完整，无法提交')
      return
    }
    
    try {
      setSubmitting(true)
      
      // 更新评价条目的分数和状态
      const updateData = {
        totalScore: calculationResult.totalScore,
        grade: calculationResult.grade,
        status: 'completed',
        scoreCalculationDetails: {
          enterpriseStrength: calculationResult.enterpriseStrength,
          hardwareFacilities: calculationResult.hardwareFacilities,
          operationStatus: calculationResult.operationStatus,
          specialScores: calculationResult.specialScores
        },
        completedAt: new Date().toISOString()
      }
      
      const response = await fetch(`/api/evaluations/entries/${evaluationEntry._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
      })
      
      const result = await response.json()
      
      if (result.success) {
        setSubmitted(true)
        alert('评价分数提交成功！')
        // 3秒后返回列表页面
        setTimeout(() => {
          router.push('/admin/evaluations')
        }, 3000)
      } else {
        throw new Error(result.message || '提交失败')
      }
    } catch (error) {
      console.error('提交评价分数失败:', error)
      alert('提交失败：' + (error instanceof Error ? error.message : '未知错误'))
    } finally {
      setSubmitting(false)
    }
  }
  
  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A': return 'bg-green-100 text-green-800'
      case 'B': return 'bg-blue-100 text-blue-800'
      case 'C': return 'bg-yellow-100 text-yellow-800'
      case 'D': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }
  
  if (loading) {
    return (
      <>
        <AdminNav />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">加载中...</div>
        </div>
      </>
    )
  }
  
  if (!merchant || !evaluationEntry) {
    console.log('=== 数据检查调试信息 ===')
    console.log('merchant:', merchant)
    console.log('evaluationEntry:', evaluationEntry)
    console.log('merchantNumber:', merchantNumber)
    console.log('batchId:', batchId)
    
    return (
      <>
        <AdminNav />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-red-600">
            <div className="text-xl font-bold mb-4">未找到相关评价数据</div>
            <div className="bg-gray-100 p-4 rounded-lg text-left max-w-3xl mx-auto">
              <h3 className="font-bold mb-3 text-gray-800">数据状态检查：</h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-white p-3 rounded border">
                  <div className="font-semibold text-sm text-gray-700">商户信息</div>
                  <div className={`text-sm ${merchant ? 'text-green-600' : 'text-red-600'}`}>
                    {merchant ? '✅ 已找到' : '❌ 未找到'}
                  </div>
                  {merchant && (
                    <div className="text-xs text-gray-500 mt-1">
                      {merchant.name} ({merchant.merchantNumber})
                    </div>
                  )}
                </div>
                <div className="bg-white p-3 rounded border">
                  <div className="font-semibold text-sm text-gray-700">评价条目</div>
                  <div className={`text-sm ${evaluationEntry ? 'text-green-600' : 'text-red-600'}`}>
                    {evaluationEntry ? '✅ 已找到' : '❌ 未找到'}
                  </div>
                  {evaluationEntry && (
                    <div className="text-xs text-gray-500 mt-1">
                      状态: {evaluationEntry.status}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="bg-blue-50 p-3 rounded border border-blue-200 mb-4">
                <div className="font-semibold text-sm text-blue-800">查询参数：</div>
                <div className="text-xs text-blue-700 space-y-1 mt-1">
                  <div>商户编号: <code className="bg-white px-1 rounded">{merchantNumber}</code></div>
                  <div>批次ID: <code className="bg-white px-1 rounded">{batchId}</code></div>
                  <div>评价条目API: <code className="bg-white px-1 rounded text-xs">/api/evaluations/entries?merchantNumber={merchantNumber}&batchId={batchId}</code></div>
                </div>
                <div className="mt-2 text-xs text-blue-600">
                  💡 <strong>提示：</strong>请打开浏览器开发者工具的控制台查看详细的API响应调试信息
                </div>
              </div>

              {!merchant && (
                <div className="bg-red-50 p-3 rounded border border-red-200 mb-4">
                  <div className="font-bold text-red-800">❌ 商户信息缺失</div>
                  <div className="text-sm text-red-700 mt-1">
                    <strong>可能原因：</strong><br/>
                    • 商户编号 <code className="bg-white px-1 rounded">{merchantNumber}</code> 不存在<br/>
                    • 商户数据未正确导入<br/>
                    <strong>解决方案：</strong><br/>
                    • 检查商户编号是否正确<br/>
                    • 前往 <a href="/admin/merchants" className="text-blue-600 underline">商户管理</a> 确认商户是否存在
                  </div>
                </div>
              )}

              {merchant && !evaluationEntry && (
                <div className="bg-yellow-50 p-3 rounded border border-yellow-200">
                  <div className="font-bold text-yellow-800">⚠️ 评价条目缺失</div>
                  <div className="text-sm text-yellow-700 mt-1">
                    <strong>商户 "{merchant.name}" 存在，但未找到对应的评价条目。</strong><br/><br/>
                    <strong>可能原因：</strong><br/>
                    • 该商户尚未进行基本情况录入<br/>
                    • 批次ID不匹配（当前: <code className="bg-white px-1 rounded">{batchId}</code>）<br/>
                    • 评价条目状态异常（需要状态为 draft 或 submitted）<br/>
                    • entryId 关联问题：评价条目可能存在但未正确关联到商户<br/><br/>
                    <strong>解决方案：</strong><br/>
                    1. 前往 <a href={`/admin/evaluations/entry?merchant=${merchantNumber}&batch=${batchId}`} className="text-blue-600 underline">基本情况录入</a> 为该商户创建评价条目<br/>
                    2. 检查 <a href="/admin/evaluations" className="text-blue-600 underline">评价管理</a> 中的批次信息<br/>
                    3. 确认该商户是否已在其他批次中录入<br/>
                    4. 检查控制台中的API响应，确认评价条目数据结构和entryId字段
                  </div>
                </div>
              )}
              
              <div className="mt-4 text-center">
                <Button 
                  variant="outline" 
                  onClick={() => router.back()}
                  className="mr-2"
                >
                  返回上一页
                </Button>
                <Button 
                  onClick={() => window.location.href = '/admin/evaluations'}
                >
                  前往评价管理
                </Button>
              </div>
            </div>
          </div>
        </div>
      </>
    )
  }
  
  return (
    <>
      <AdminNav />
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题 */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.back()}
              className="flex items-center"
            >
              <ArrowLeftIcon className="mr-2 h-4 w-4" />
              返回
            </Button>
            <div>
              <h1 className="text-2xl font-bold flex items-center">
                <Calculator className="mr-2 h-6 w-6" />
                评价计算
              </h1>
              <p className="text-gray-600 mt-1">
                {merchant.name} - {merchant.primaryCategory}
              </p>
            </div>
          </div>
          {calculationResult && (
            <div className="text-right">
              <div className="text-3xl font-bold text-blue-600">
                {calculationResult.totalScore.toFixed(1)}分
              </div>
              <Badge className={getGradeColor(calculationResult.grade)}>
                {calculationResult.grade}级
              </Badge>
            </div>
          )}
        </div>
        
        {calculationResult && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 企业实力部分 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">企业实力 (22分)</CardTitle>
                <CardDescription>注册资金、经营年限、企业类型、管理规范</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span>注册资金</span>
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-blue-600 bg-blue-50 px-2 py-1 rounded">
                        {evaluationEntry.totalRegisteredCapital}万元
                      </span>
                      <span className="font-medium">{calculationResult.enterpriseStrength.registeredCapital.toFixed(1)}分</span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 pl-4">
                    计算过程：S = (a_Z / A_Z) × 2 + (a_D / A_D) × 3
                    <br />其中：a_Z = 总公司实缴资金，a_D = 本店实缴资金，A_Z/A_D = 二级分类最高值（3000万封顶）
                    <br />= ({evaluationEntry.totalRegisteredCapital || 0} / {Math.min(30000000, 30000000)}) × 2 + ({evaluationEntry.projectRegisteredCapital || 0} / {Math.min(10000000, 30000000)}) × 3
                    <br />= {((evaluationEntry.totalRegisteredCapital || 0) / 30000000 * 2).toFixed(3)} + {((evaluationEntry.projectRegisteredCapital || 0) / 30000000 * 3).toFixed(3)}
                    <br />= {calculationResult.enterpriseStrength.registeredCapital.toFixed(1)}分
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span>经营年限</span>
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-green-600 bg-green-50 px-2 py-1 rounded">
                        {evaluationEntry.campusBusinessStartDate ? 
                          new Date().getFullYear() - new Date(evaluationEntry.campusBusinessStartDate).getFullYear() : 0
                        }年
                      </span>
                      <span className="font-medium">{calculationResult.enterpriseStrength.businessYears.toFixed(1)}分</span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 pl-4">
                    计算过程：S = min((Now - 注册年份) / 6 × 3, 3)
                    <br />= min(({new Date().getFullYear()} - {evaluationEntry.campusBusinessStartDate ? new Date(evaluationEntry.campusBusinessStartDate).getFullYear() : new Date().getFullYear()}) / 6 × 3, 3)
                    <br />= min({((evaluationEntry.campusBusinessStartDate ? new Date().getFullYear() - new Date(evaluationEntry.campusBusinessStartDate).getFullYear() : 0) / 6 * 3).toFixed(3)}, 3)
                    <br />= {calculationResult.enterpriseStrength.businessYears.toFixed(1)}分
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span>企业类型</span>
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-purple-600 bg-purple-50 px-2 py-1 rounded">
                        {evaluationEntry.businessType}
                      </span>
                      <span className="font-medium">{calculationResult.enterpriseStrength.enterpriseType.toFixed(1)}分</span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 pl-4">
                    计算过程：得分 = 根据企业类型确定
                    <br />国有企业/股份公司: 4分，有限责任公司: 3分，个人独资: 2分，个体户/免证照: 1分
                    <br />当前类型：{evaluationEntry.businessType || '未知'} = {calculationResult.enterpriseStrength.enterpriseType.toFixed(1)}分
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span>管理规范</span>
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-orange-600 bg-orange-50 px-2 py-1 rounded">
                        社保{evaluationEntry.socialInsuranceCount}人, 缺文件{evaluationEntry.missingDocuments}项
                      </span>
                      <span className="font-medium">{calculationResult.enterpriseStrength.managementStandard.toFixed(1)}分</span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 pl-4">
                    计算过程：管理规范分数 = 基础分数（根据企业类型和规模）
                    <br />当前得分：{calculationResult.enterpriseStrength.managementStandard.toFixed(1)}分
                  </div>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>小计</span>
                  <span className="text-blue-600">{calculationResult.enterpriseStrength.subtotal.toFixed(1)}分</span>
                </div>
              </CardContent>
            </Card>
            
            {/* 硬件设施部分 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">硬件设施 (10分)</CardTitle>
                <CardDescription>经营面积、投入折旧</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span>经营面积</span>
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
                        {evaluationEntry.totalArea}㎡
                      </span>
                      <span className="font-medium">{calculationResult.hardwareFacilities.businessArea.toFixed(1)}分</span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 pl-4">
                    计算过程：S = (a_室内 + 0.5 × b_室外) / C_基准 × 2
                    <br />= ({evaluationEntry.indoorArea || 0} + 0.5 × {evaluationEntry.outdoorArea || 0}) / 80 × 2
                    <br />= {((evaluationEntry.indoorArea || 0) + 0.5 * (evaluationEntry.outdoorArea || 0)).toFixed(1)} / 80 × 2
                    <br />= {calculationResult.hardwareFacilities.businessArea.toFixed(1)}分
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span>投入折旧</span>
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-teal-600 bg-teal-50 px-2 py-1 rounded">
                        总投入{evaluationEntry.totalInvestment}万元, 折旧率{evaluationEntry.depreciationRate}%
                      </span>
                      <span className="font-medium">{calculationResult.hardwareFacilities.investmentDepreciation.toFixed(1)}分</span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 pl-4">
                    计算过程：S = (t / 面积) × (1 - z × 年数) / 基准投入 × 8
                    <br />其中：t = 装修+设备总投入，z = 折旧率（每年递减10%）
                    <br />= ({evaluationEntry.totalInvestment} / {evaluationEntry.businessArea}) × (1 - 0.1 × 3) / 50 × 8
                    <br />= {((evaluationEntry.totalInvestment || 0) / (evaluationEntry.businessArea || 100)).toFixed(0)} × {(1 - 0.1 * 3).toFixed(2)} / 50 × 8
                    <br />= {calculationResult.hardwareFacilities.investmentDepreciation.toFixed(1)}分
                  </div>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>小计</span>
                  <span className="text-blue-600">{calculationResult.hardwareFacilities.subtotal.toFixed(1)}分</span>
                </div>
              </CardContent>
            </Card>
            
            {/* 运营情况部分 */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">运营情况 (68分)</CardTitle>
                <CardDescription>价格评价、坪效、满意度、服务能力、合规情况</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span>价格评价</span>
                      <div className="flex items-center space-x-3">
                        <span className="text-sm text-pink-600 bg-pink-50 px-2 py-1 rounded">
                          {evaluationEntry.priceEvaluation}
                        </span>
                        <span className="font-medium">{calculationResult.operationStatus.priceEvaluation.toFixed(1)}分</span>
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 pl-4">
                      计算过程：S = f(价格水平) × 权重
                      <br />价格水平：{evaluationEntry.priceEvaluation || '中等'} → 基础分数
                      <br />权重调整：根据市场定位和消费群体
                      <br />= {calculationResult.operationStatus.priceEvaluation.toFixed(1)}分
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span>坪效</span>
                      <div className="flex items-center space-x-3">
                        <span className="text-sm text-cyan-600 bg-cyan-50 px-2 py-1 rounded">
                          {evaluationEntry.areaEfficiency}万元/㎡
                        </span>
                        <span className="font-medium">{calculationResult.operationStatus.areaEfficiency.toFixed(1)}分</span>
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 pl-4">
                      计算过程：S = (年营业额 / 经营面积) / C_基准坪效 × 权重
                      <br />= ({evaluationEntry.averageRevenue3Years || 0} / {evaluationEntry.businessArea || 100}) / 10 × 8
                      <br />= {((evaluationEntry.averageRevenue3Years || 0) / (evaluationEntry.businessArea || 100)).toFixed(0)} / 10 × 8
                      <br />= {calculationResult.operationStatus.areaEfficiency.toFixed(1)}分
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span>满意度</span>
                      <div className="flex items-center space-x-3">
                        <span className="text-sm text-emerald-600 bg-emerald-50 px-2 py-1 rounded">
                          {evaluationEntry.publicSatisfactionScore}分
                        </span>
                        <span className="font-medium">{calculationResult.operationStatus.satisfaction.toFixed(1)}分</span>
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 pl-4">
                      计算过程：S = (w1×服务 + w2×环境 + w3×价格) / 总权重 × 系数
                      <br />= (0.4×{evaluationEntry.publicReviewScore || 0} + 0.3×{evaluationEntry.checkScore || 0} + 0.3×{evaluationEntry.departmentEvaluationScore || 0}) / 1.0 × 20
                      <br />= {((0.4*(evaluationEntry.publicReviewScore || 0) + 0.3*(evaluationEntry.checkScore || 0) + 0.3*(evaluationEntry.departmentEvaluationScore || 0))).toFixed(1)} × 20
                      <br />= {calculationResult.operationStatus.satisfaction.toFixed(1)}分
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span>服务能力</span>
                      <div className="flex items-center space-x-3">
                        <span className="text-sm text-amber-600 bg-amber-50 px-2 py-1 rounded">
                          上门:{evaluationEntry.hasHomeService?'是':'否'}, 物流:{evaluationEntry.hasLogisticsService?'是':'否'}, 24h:{evaluationEntry.has24HourService?'是':'否'}
                        </span>
                        <span className="font-medium">{calculationResult.operationStatus.serviceCapability.toFixed(1)}分</span>
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 pl-4">
                      计算过程：S = f(服务项目数) + f(服务质量) + f(专业程度)
                      <br />上门服务：{evaluationEntry.hasHomeService ? '3分' : '0分'}
                      <br />物流服务：{evaluationEntry.hasLogisticsService ? '3分' : '0分'}
                      <br />24小时服务：{evaluationEntry.has24HourService ? '3分' : '0分'}
                      <br />共享设备：{evaluationEntry.hasSharedEquipment ? '3分' : '0分'}
                      <br />公示价格种类：{Math.min((evaluationEntry.publicPriceVarieties || 0) / 10, 2).toFixed(1)}分
                      <br />= {calculationResult.operationStatus.serviceCapability.toFixed(1)}分
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span>合规情况</span>
                      <div className="flex items-center space-x-3">
                        <span className="text-sm text-red-600 bg-red-50 px-2 py-1 rounded">
                          缺专业人员{evaluationEntry.missingProfessionalStaff}项, 未标价{evaluationEntry.noPriceTagCount || 0}次
                        </span>
                        <span className="font-medium">{calculationResult.operationStatus.compliance.toFixed(1)}分</span>
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 pl-4">
                      计算过程：S = 基础分 - 各项违规扣分 + 整改加分
                      <br />基础分：20分
                      <br />投诉扣分：{evaluationEntry.complaintsCount || 0} × 2 = {(evaluationEntry.complaintsCount || 0) * 2}分
                      <br />严重违规：{evaluationEntry.seriousViolations || 0} × 5 = {(evaluationEntry.seriousViolations || 0) * 5}分
                      <br />一般违规：{evaluationEntry.generalViolations || 0} × 2 = {(evaluationEntry.generalViolations || 0) * 2}分
                      <br />整改加分：{evaluationEntry.resolvedCount || 0} × 1 = {(evaluationEntry.resolvedCount || 0) * 1}分
                      <br />= {calculationResult.operationStatus.compliance.toFixed(1)}分
                    </div>
                  </div>
                </div>
                <Separator className="my-4" />
                <div className="flex justify-between font-bold text-lg">
                  <span>小计</span>
                  <span className="text-blue-600">{calculationResult.operationStatus.subtotal.toFixed(1)}分</span>
                </div>
              </CardContent>
            </Card>
            
            {/* 专项分数部分 */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">专项分数</CardTitle>
                <CardDescription>加分项和减分项</CardDescription>
              </CardHeader>
              <CardContent>
                {specialScoreEntry ? (
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>总加分</span>
                      <span className="font-medium text-green-600">+{calculationResult.specialScores.totalBonus.toFixed(1)}分</span>
                    </div>
                    <div className="flex justify-between">
                      <span>总减分</span>
                      <span className="font-medium text-red-600">-{calculationResult.specialScores.totalDeduction.toFixed(1)}分</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-bold text-lg">
                      <span>净分数</span>
                      <span className={`${calculationResult.specialScores.netScore >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {calculationResult.specialScores.netScore >= 0 ? '+' : ''}{calculationResult.specialScores.netScore.toFixed(1)}分
                      </span>
                    </div>
                    
                    {/* 专项分数明细 */}
                    {specialScoreEntry.scoreItems.length > 0 && (
                      <div className="mt-4">
                        <h4 className="font-medium mb-2">专项分数明细：</h4>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {specialScoreEntry.scoreItems.map((item, index) => (
                            <div key={index} className="flex justify-between text-sm p-2 bg-gray-50 rounded">
                              <span>{item.ruleName}</span>
                              <span className={`font-medium ${
                                item.points >= 0 ? 'text-green-600' : 'text-red-600'
                              }`}>
                                {item.points >= 0 ? '+' : ''}{item.points}分
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center text-gray-500 py-4">
                    暂无专项分数录入
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* 总分汇总 */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">分数汇总</CardTitle>
                <CardDescription>各部分分数汇总及最终等级</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span>企业实力</span>
                    <span className="font-medium">{calculationResult.enterpriseStrength.subtotal.toFixed(1)}分</span>
                  </div>
                  <div className="flex justify-between">
                    <span>硬件设施</span>
                    <span className="font-medium">{calculationResult.hardwareFacilities.subtotal.toFixed(1)}分</span>
                  </div>
                  <div className="flex justify-between">
                    <span>运营情况</span>
                    <span className="font-medium">{calculationResult.operationStatus.subtotal.toFixed(1)}分</span>
                  </div>
                  <div className="flex justify-between">
                    <span>专项分数</span>
                    <span className={`font-medium ${
                      calculationResult.specialScores.netScore >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {calculationResult.specialScores.netScore >= 0 ? '+' : ''}{calculationResult.specialScores.netScore.toFixed(1)}分
                    </span>
                  </div>
                  <Separator />
                  
                  {/* 总分计算过程 */}
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <div className="text-sm font-medium text-blue-800 mb-2">总分计算过程：</div>
                    <div className="text-xs text-blue-700 space-y-1">
                      <div>总分计算公式：S_总 = Σ(S_i × W_i) + S_专项</div>
                      <div>其中：S_i为各维度得分，W_i为对应权重</div>
                      <div>企业实力: {calculationResult.enterpriseStrength.subtotal.toFixed(1)}分 × 0.22 = {(calculationResult.enterpriseStrength.subtotal * 0.22).toFixed(1)}分</div>
                      <div>硬件设施: {calculationResult.hardwareFacilities.subtotal.toFixed(1)}分 × 0.10 = {(calculationResult.hardwareFacilities.subtotal * 0.10).toFixed(1)}分</div>
                      <div>运营情况: {calculationResult.operationStatus.subtotal.toFixed(1)}分 × 0.68 = {(calculationResult.operationStatus.subtotal * 0.68).toFixed(1)}分</div>
                      <div>专项分数: {calculationResult.specialScores.netScore.toFixed(1)}分</div>
                      <div className="border-t border-blue-200 pt-1 font-medium">
                        = {(calculationResult.enterpriseStrength.subtotal * 0.22).toFixed(1)} + {(calculationResult.hardwareFacilities.subtotal * 0.10).toFixed(1)} + {(calculationResult.operationStatus.subtotal * 0.68).toFixed(1)} {calculationResult.specialScores.netScore >= 0 ? '+' : ''} {calculationResult.specialScores.netScore.toFixed(1)} = {calculationResult.totalScore.toFixed(1)}分
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-between font-bold text-xl">
                    <span>总分</span>
                    <div className="text-right">
                      <div className="text-blue-600">{calculationResult.totalScore.toFixed(1)}分</div>
                      <Badge className={getGradeColor(calculationResult.grade)}>
                        {calculationResult.grade}级
                      </Badge>
                    </div>
                  </div>
                  
                  {/* 等级判定过程 */}
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-sm font-medium text-gray-800 mb-2">等级判定过程：</div>
                    <div className="text-xs text-gray-600">
                      总分 {calculationResult.totalScore.toFixed(1)}分 → 
                      {calculationResult.totalScore >= 90 ? '≥90分 → A级' :
                       calculationResult.totalScore >= 75 ? '75-89分 → B级' :
                       calculationResult.totalScore >= 60 ? '60-74分 → C级' : '<60分 → D级'}
                    </div>
                  </div>
                </div>
                
                {/* 等级说明 */}
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-2">等级标准：</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                    <div className="flex items-center space-x-2">
                      <Badge className="bg-green-100 text-green-800">A级</Badge>
                      <span>90+分</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className="bg-blue-100 text-blue-800">B级</Badge>
                      <span>75-89分</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className="bg-yellow-100 text-yellow-800">C级</Badge>
                      <span>60-74分</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className="bg-red-100 text-red-800">D级</Badge>
                      <span>60分以下</span>
                    </div>
                  </div>
                </div>
                
                {/* 提交按钮 */}
                <div className="mt-6 flex justify-center">
                  {submitted ? (
                    <div className="text-center">
                      <div className="text-green-600 font-bold text-lg mb-2">✅ 评价分数已提交成功</div>
                      <div className="text-gray-500 text-sm">3秒后自动返回评价列表...</div>
                    </div>
                  ) : (
                    <Button 
                      onClick={handleSubmitScore}
                      disabled={submitting}
                      size="lg"
                      className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3"
                    >
                      {submitting ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          提交中...
                        </>
                      ) : (
                        '确认提交评价分数'
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </>
  )
}

export default function ScoreCalculationPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center min-h-screen">加载中...</div>}>
      <ScoreCalculationContent />
    </Suspense>
  )
}