'use client'

import { useState, useEffect, useMemo, Suspense, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ArrowLeftIcon } from '@radix-ui/react-icons'
import { Calculator } from 'lucide-react'
import AdminNav from '@/components/admin-nav'
import { calculateMerchantScore } from '@/lib/scoring/calculate'
import type { ScoringStandard, ScoreCalculationResult } from '@/lib/scoring/types'

export const dynamic = 'force-dynamic'

function ScoreCalculationContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const merchantNumber = searchParams?.get('merchantNumber') || searchParams?.get('merchant')
  const batchId = searchParams?.get('batchId') || searchParams?.get('batch')

  const [loading, setLoading] = useState(true)
  const [merchantName, setMerchantName] = useState('')
  const [evaluationEntry, setEvaluationEntry] = useState<any>(null)
  const [specialScoreEntry, setSpecialScoreEntry] = useState<any>(null)
  const [standard, setStandard] = useState<ScoringStandard | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const loadData = useCallback(async () => {
    if (!merchantNumber) return
    try {
      setLoading(true)
      setErrorMessage('')

      // 批次信息：用于按年度+学期定位录入与评分规则（兼容批次 _id 与批次编号两种关联）
      let batchInfo: any = null
      if (batchId) {
        try {
          const batchRes = await fetch(`/api/evaluations/batches/${encodeURIComponent(batchId)}`)
          const batchJson = await batchRes.json()
          if (batchJson.success) batchInfo = batchJson.data
        } catch (err) {
          console.error('获取批次信息失败:', err)
        }
      }

      // 录入记录必须按批次精确定位（兼容批次 ObjectId 与批次编号），
      // 否则同年度同学期的测试批次会取到正式批次的录入，算分也会写错对象
      const batchAliases = batchInfo
        ? [String(batchInfo._id), batchInfo.batchId].filter(Boolean)
        : batchId
          ? [String(batchId)]
          : []
      const entriesQuery =
        batchAliases.length > 0
          ? `merchantNumber=${encodeURIComponent(merchantNumber)}&batchAliases=${encodeURIComponent(
              batchAliases.join(',')
            )}`
          : `merchantNumber=${encodeURIComponent(merchantNumber)}`

      const [merchantRes, entriesByBatchRes, entriesByMerchantRes] = await Promise.all([
        fetch(`/api/merchants?code=${encodeURIComponent(merchantNumber)}`),
        fetch(`/api/evaluations/entries?${entriesQuery}`),
        fetch(`/api/evaluations/entries?merchantNumber=${encodeURIComponent(merchantNumber)}`),
      ])

      const merchantData = await merchantRes.json()
      if (merchantData.success && merchantData.data?.length > 0) {
        setMerchantName(merchantData.data[0].name || '')
      }

      const pickEntries = (json: any): any[] => {
        if (!json?.success || !json.data) return []
        if (Array.isArray(json.data)) return json.data
        return Array.isArray(json.data.entries) ? json.data.entries : []
      }

      let entries = pickEntries(await entriesByBatchRes.json())
      if (entries.length === 0) {
        const allEntries = pickEntries(await entriesByMerchantRes.json())
        // 批次已明确时只接受本批次的录入，不再退化为按年度+学期匹配，避免串入正式批次数据
        entries =
          batchAliases.length > 0
            ? allEntries.filter((e: any) => batchAliases.includes(String(e.batchId || '')))
            : allEntries
      }
      if (entries.length === 0) {
        setEvaluationEntry(null)
        return
      }

      const entry = entries[0]
      setEvaluationEntry(entry)

      // 读取对应年度+学期的评分标准 + 专项分
      const standardYear = entry.year || batchInfo?.year
      const standardSemester = entry.semester || batchInfo?.semester || 'spring'
      // 专项分页面按批次编号（BATCH_...）保存，优先用它查询，避免与批次 _id 不匹配
      const specialBatchId = batchInfo?.batchId || batchId
      const [standardRes, specialRes] = await Promise.all([
        standardYear
          ? fetch(`/api/evaluations/standards?year=${standardYear}&semester=${standardSemester}&variant=${batchInfo?.isTest ? 'test' : 'formal'}`)
          : batchId
            ? fetch(`/api/evaluations/standards?batchId=${encodeURIComponent(batchId)}`)
            : fetch(`/api/evaluations/standards?year=2025`),
        specialBatchId
          ? fetch(`/api/evaluations/special-scores?merchantNumber=${encodeURIComponent(merchantNumber)}&batchId=${encodeURIComponent(specialBatchId)}`)
          : fetch(`/api/evaluations/special-scores?merchantNumber=${encodeURIComponent(merchantNumber)}`),
      ])

      const standardData = await standardRes.json()
      if (!standardData.success) {
        setErrorMessage(standardData.error || '未找到对应年度的评分标准')
        return
      }
      setStandard(standardData.data)

      const specialData = await specialRes.json()
      const specialList = Array.isArray(specialData?.data)
        ? specialData.data
        : specialData?.data?.entries || []
      setSpecialScoreEntry(specialList[0] || null)
    } catch (error) {
      console.error('加载数据失败:', error)
      setErrorMessage('加载数据失败')
    } finally {
      setLoading(false)
    }
  }, [merchantNumber, batchId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const calculationResult: ScoreCalculationResult | null = useMemo(() => {
    if (!evaluationEntry || !standard) return null
    try {
      return calculateMerchantScore(evaluationEntry, standard, specialScoreEntry)
    } catch (error) {
      console.error('算分失败:', error)
      return null
    }
  }, [evaluationEntry, specialScoreEntry, standard])

  const handleSubmitScore = async () => {
    if (!calculationResult || !evaluationEntry) {
      alert('计算结果不完整，无法提交')
      return
    }
    try {
      setSubmitting(true)
      const response = await fetch('/api/evaluations/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entryId: evaluationEntry._id || evaluationEntry.entryId,
          merchantNumber: evaluationEntry.merchantNumber || merchantNumber,
          batchId: evaluationEntry.batchId || batchId,
          year: evaluationEntry.year || calculationResult.year,
        }),
      })
      const result = await response.json()
      if (!result.success) {
        throw new Error(result.error || '提交失败')
      }
      setSubmitted(true)
      alert('评价分数提交成功，已保存该年度商户分值！')
      setTimeout(() => router.push('/admin/evaluations'), 2000)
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

  if (!evaluationEntry || !standard || !calculationResult) {
    return (
      <>
        <AdminNav />
        <div className="container mx-auto px-4 py-8">
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>无法计算评价分数</CardTitle>
              <CardDescription>{errorMessage || '未找到相关评价数据或年度评分标准'}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-gray-600">
              <div>商户编号：{merchantNumber || '未提供'}</div>
              <div>批次编号：{batchId || '未提供'}</div>
              <div>请确认该商户在本批次/年度已录入评价基本情况，且对应年度的评分标准已配置。</div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => router.back()}>返回上一页</Button>
                <Button onClick={() => loadData()}>重新加载</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </>
    )
  }

  const dimensions = [
    calculationResult.dimensions.enterpriseStrength,
    calculationResult.dimensions.hardwareFacilities,
    calculationResult.dimensions.operationStatus,
  ]

  return (
    <>
      <AdminNav />
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" onClick={() => router.back()} className="flex items-center">
              <ArrowLeftIcon className="mr-2 h-4 w-4" />
              返回
            </Button>
            <div>
              <h1 className="text-2xl font-bold flex items-center">
                <Calculator className="mr-2 h-6 w-6" />
                评价计算
              </h1>
              <p className="text-gray-600 mt-1">
                {merchantName || evaluationEntry.merchantShortName}（{evaluationEntry.merchantNumber}）
              </p>
              <p className="text-sm text-blue-600 mt-1">
                考核年度：{standard.year} 年度 ｜ 标准版本：{standard.version} ｜ {standard.name}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-blue-600">{calculationResult.totalScore.toFixed(1)}分</div>
            <Badge className={getGradeColor(calculationResult.finalGrade)}>
              {calculationResult.finalGrade}级（{calculationResult.gradeLabel}）
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {dimensions.map(dim => (
            <Card key={dim.key} className={dim.key === 'operationStatus' ? 'lg:col-span-2' : ''}>
              <CardHeader>
                <CardTitle className="text-lg">{dim.name}（{dim.maxScore}分）</CardTitle>
                <CardDescription>得分小计：{dim.subtotal.toFixed(2)} 分</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {dim.items.map(item => (
                  <div key={item.key} className="space-y-1">
                    <div className="flex justify-between items-center">
                      <span>{item.name}</span>
                      <span className="font-medium">
                        {item.score.toFixed(2)} / {item.maxScore} 分
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 pl-2">{item.detail}</div>
                  </div>
                ))}
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>小计</span>
                  <span className="text-blue-600">{dim.subtotal.toFixed(2)}分</span>
                </div>
              </CardContent>
            </Card>
          ))}

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg">降级/升级项（加减分）</CardTitle>
              <CardDescription>按 {standard.year} 年度标准中的官方减分/加分项计算</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {calculationResult.special.items.length > 0 ? (
                <>
                  {calculationResult.special.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm p-2 bg-gray-50 rounded">
                      <div>
                        <span>{item.ruleName}</span>
                        {item.officialRule && <span className="text-xs text-gray-500 ml-2">对应标准项：{item.officialRule}</span>}
                        {item.downgradeLevel > 0 && (
                          <Badge className="ml-2 bg-red-100 text-red-800">降{item.downgradeLevel === 2 ? '两' : '一'}级</Badge>
                        )}
                      </div>
                      <span className={item.points >= 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                        {item.points >= 0 ? '+' : ''}{item.points}分
                      </span>
                    </div>
                  ))}
                  <Separator />
                </>
              ) : (
                <div className="text-sm text-gray-500">暂无专项加减分记录</div>
              )}
              <div className="flex justify-between text-sm">
                <span>总加分</span>
                <span className="text-green-600">+{calculationResult.special.totalBonus.toFixed(2)}分</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>总减分</span>
                <span className="text-red-600">-{calculationResult.special.totalDeduction.toFixed(2)}分</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>净分数</span>
                <span className={calculationResult.special.netScore >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {calculationResult.special.netScore >= 0 ? '+' : ''}{calculationResult.special.netScore.toFixed(2)}分
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg">分数汇总</CardTitle>
              <CardDescription>基础分（满分 {standard.totalBaseScore}）+ 专项净分</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span>企业实力</span>
                <span className="font-medium">{calculationResult.dimensions.enterpriseStrength.subtotal.toFixed(2)}分</span>
              </div>
              <div className="flex justify-between">
                <span>硬件设施</span>
                <span className="font-medium">{calculationResult.dimensions.hardwareFacilities.subtotal.toFixed(2)}分</span>
              </div>
              <div className="flex justify-between">
                <span>运营情况</span>
                <span className="font-medium">{calculationResult.dimensions.operationStatus.subtotal.toFixed(2)}分</span>
              </div>
              <div className="flex justify-between">
                <span>基础分小计</span>
                <span className="font-medium">{calculationResult.baseScore.toFixed(2)}分</span>
              </div>
              <div className="flex justify-between">
                <span>专项净分</span>
                <span className={calculationResult.special.netScore >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {calculationResult.special.netScore >= 0 ? '+' : ''}{calculationResult.special.netScore.toFixed(2)}分
                </span>
              </div>
              <Separator />
              <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-800">
                <div>总分 = 基础分 {calculationResult.baseScore.toFixed(2)} + 专项 {calculationResult.special.netScore.toFixed(2)} = {calculationResult.totalScore.toFixed(2)} 分</div>
                <div className="mt-1">
                  分数等级：{calculationResult.baseGrade} 级
                  {calculationResult.special.downgradeLevel > 0 && (
                    <> → 按官方降级项降 {calculationResult.special.downgradeLevel} 级 → 最终 <strong>{calculationResult.finalGrade} 级</strong></>
                  )}
                </div>
              </div>
              <div className="flex justify-between font-bold text-xl">
                <span>总分</span>
                <div className="text-right">
                  <div className="text-blue-600">{calculationResult.totalScore.toFixed(2)}分</div>
                  <Badge className={getGradeColor(calculationResult.finalGrade)}>
                    {calculationResult.finalGrade}级（{calculationResult.gradeLabel}）
                  </Badge>
                </div>
              </div>
              <div className="mt-4 p-3 bg-gray-50 rounded-lg text-sm">
                <div className="font-medium mb-1">等级标准：</div>
                <div className="flex flex-wrap gap-3">
                  {standard.gradeThresholds
                    .slice()
                    .sort((a, b) => b.minScore - a.minScore)
                    .map(t => (
                      <span key={t.grade}>{t.grade}级：≥{t.minScore}分（{t.label}）</span>
                    ))}
                </div>
              </div>
              <div className="mt-6 flex justify-center">
                {submitted ? (
                  <div className="text-green-600 font-bold text-lg">评价分数已提交成功，正在返回...</div>
                ) : (
                  <Button onClick={handleSubmitScore} disabled={submitting}>
                    {submitting ? '提交中...' : '提交评价分数'}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}

export default function ScoreCalculationPage() {
  return (
    <Suspense fallback={<div className="container mx-auto px-4 py-8 text-center">加载中...</div>}>
      <ScoreCalculationContent />
    </Suspense>
  )
}
