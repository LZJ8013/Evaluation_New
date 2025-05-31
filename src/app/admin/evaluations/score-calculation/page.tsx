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
  const merchantNumber = searchParams?.get('merchant')
  const batchId = searchParams?.get('batch')
  
  const [loading, setLoading] = useState(true)
  const [merchant, setMerchant] = useState<Merchant | null>(null)
  const [evaluationEntry, setEvaluationEntry] = useState<EvaluationEntry | null>(null)
  const [specialScoreEntry, setSpecialScoreEntry] = useState<SpecialScoreEntry | null>(null)
  const [calculationResult, setCalculationResult] = useState<ScoreCalculationResult | null>(null)
  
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
      fetch(`/api/evaluations/entries?merchantNumber=${merchantNumber}&batchId=${batchId}`),
      fetch(`/api/evaluations/special-scores?merchantNumber=${merchantNumber}&batchId=${batchId}`)
      ])
      
      const merchantData = await merchantRes.json()
      const evaluationData = await evaluationRes.json()
      const specialScoreData = await specialScoreRes.json()
      

      
      if (merchantData.success && merchantData.data && merchantData.data.length > 0) {

        setMerchant(merchantData.data[0])
      } else {

      }
      
      if (evaluationData.success && evaluationData.data && evaluationData.data.length > 0) {

        setEvaluationEntry(evaluationData.data[0])
      } else {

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
    result.enterpriseStrength.businessYears = Math.min(
      (evaluationEntry.businessYears / 6) * 3, 3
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
    return (
      <>
        <AdminNav />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-red-600">未找到相关评价数据</div>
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
                评价分数计算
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
                <div className="flex justify-between">
                  <span>注册资金</span>
                  <span className="font-medium">{calculationResult.enterpriseStrength.registeredCapital.toFixed(1)}分</span>
                </div>
                <div className="flex justify-between">
                  <span>经营年限</span>
                  <span className="font-medium">{calculationResult.enterpriseStrength.businessYears.toFixed(1)}分</span>
                </div>
                <div className="flex justify-between">
                  <span>企业类型</span>
                  <span className="font-medium">{calculationResult.enterpriseStrength.enterpriseType.toFixed(1)}分</span>
                </div>
                <div className="flex justify-between">
                  <span>管理规范</span>
                  <span className="font-medium">{calculationResult.enterpriseStrength.managementStandard.toFixed(1)}分</span>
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
                <div className="flex justify-between">
                  <span>经营面积</span>
                  <span className="font-medium">{calculationResult.hardwareFacilities.businessArea.toFixed(1)}分</span>
                </div>
                <div className="flex justify-between">
                  <span>投入折旧</span>
                  <span className="font-medium">{calculationResult.hardwareFacilities.investmentDepreciation.toFixed(1)}分</span>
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>价格评价</span>
                      <span className="font-medium">{calculationResult.operationStatus.priceEvaluation.toFixed(1)}分</span>
                    </div>
                    <div className="flex justify-between">
                      <span>坪效</span>
                      <span className="font-medium">{calculationResult.operationStatus.areaEfficiency.toFixed(1)}分</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>满意度</span>
                      <span className="font-medium">{calculationResult.operationStatus.satisfaction.toFixed(1)}分</span>
                    </div>
                    <div className="flex justify-between">
                      <span>服务能力</span>
                      <span className="font-medium">{calculationResult.operationStatus.serviceCapability.toFixed(1)}分</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>合规情况</span>
                      <span className="font-medium">{calculationResult.operationStatus.compliance.toFixed(1)}分</span>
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
                  <div className="flex justify-between font-bold text-xl">
                    <span>总分</span>
                    <div className="text-right">
                      <div className="text-blue-600">{calculationResult.totalScore.toFixed(1)}分</div>
                      <Badge className={getGradeColor(calculationResult.grade)}>
                        {calculationResult.grade}级
                      </Badge>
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