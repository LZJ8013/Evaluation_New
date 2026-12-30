'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import AdminNav from '@/components/admin-nav'
import { calculateMerchantScore } from '@/lib/scoring/calculate'
import type { ScoreCalculationResult, ScoringStandard } from '@/lib/scoring/types'

interface CompareRow {
  merchantNumber: string
  merchantName: string
  entryPerson: string
  official: ScoreCalculationResult | null
  manual: ScoreCalculationResult | null
}

const pickEntries = (json: any): any[] => {
  if (!json?.success || !json.data) return []
  if (Array.isArray(json.data)) return json.data
  return Array.isArray(json.data.entries) ? json.data.entries : []
}

const pickList = (json: any): any[] => {
  if (!json?.success || !json.data) return []
  if (Array.isArray(json.data)) return json.data
  return Array.isArray(json.data.data) ? json.data.data : Array.isArray(json.data.entries) ? json.data.entries : []
}

const scoreText = (value: number | null | undefined) =>
  value === null || value === undefined ? '-' : value.toFixed(2)

const diffClass = (diff: number | null) => {
  if (diff === null) return 'text-gray-400'
  if (Math.abs(diff) <= 0.5) return 'text-green-600'
  if (Math.abs(diff) <= 2) return 'text-amber-600'
  return 'text-red-600'
}

export default function EvaluationComparePage() {
  const [batches, setBatches] = useState<any[]>([])
  const [testBatchId, setTestBatchId] = useState('')
  const [baseBatchId, setBaseBatchId] = useState('')
  const [standard, setStandard] = useState<ScoringStandard | null>(null)
  const [testEntries, setTestEntries] = useState<any[]>([])
  const [baseEntries, setBaseEntries] = useState<any[]>([])
  const [testSpecial, setTestSpecial] = useState<Record<string, any>>({})
  const [baseSpecial, setBaseSpecial] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [keyword, setKeyword] = useState('')
  const [onlyDiff, setOnlyDiff] = useState('all')
  const [selected, setSelected] = useState<string>('')

  // 加载批次列表，默认选中测试批次与其对照的正式批次
  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetch('/api/evaluations/batches')
        const json = await res.json()
        const list: any[] = Array.isArray(json) ? json : json.data || []
        setBatches(list)

        const params = new URLSearchParams(window.location.search)
        const paramTest = params.get('testBatch') || ''
        const testBatch =
          list.find((b: any) => String(b._id) === paramTest) ||
          list.find((b: any) => b.isTest === true) ||
          list[0]
        if (!testBatch) return
        setTestBatchId(String(testBatch._id))

        const samePeriod = list.find(
          (b: any) =>
            b.isTest !== true &&
            String(b._id) !== String(testBatch._id) &&
            Number(b.year) === Number(testBatch.year) &&
            String(b.semester || 'spring') === String(testBatch.semester || 'spring')
        )
        if (samePeriod) setBaseBatchId(String(samePeriod._id))
      } catch (err) {
        console.error('加载批次失败:', err)
      }
    }
    init()
  }, [])

  const testBatch = batches.find((b: any) => String(b._id) === testBatchId)
  const baseBatch = batches.find((b: any) => String(b._id) === baseBatchId)

  // 载入评分标准与两个批次的录入、专项分
  useEffect(() => {
    const load = async () => {
      if (!testBatch) return
      setLoading(true)
      setError('')
      try {
        const year = testBatch.year
        const semester = String(testBatch.semester || 'spring')
        const [standardRes, testEntryRes, baseEntryRes, specialRes] = await Promise.all([
          fetch(`/api/evaluations/standards?year=${year}&semester=${semester}`),
          fetch(`/api/evaluations/entries?batchId=${encodeURIComponent(testBatchId)}&limit=500`),
          baseBatchId
            ? fetch(`/api/evaluations/entries?batchId=${encodeURIComponent(baseBatchId)}&limit=500`)
            : Promise.resolve(null as any),
          // 专项分记录可能挂在批次编号（BATCH_...）上，按学期整体拉取后按批次+商户匹配
          fetch(`/api/evaluations/special-scores?year=${year}&semester=${semester}&limit=500`),
        ])

        const standardJson = await standardRes.json()
        if (!standardJson.success) throw new Error(standardJson.error || '未找到对应学期评分标准')
        setStandard(standardJson.data)

        setTestEntries(pickEntries(await testEntryRes.json()))
        setBaseEntries(baseEntryRes ? pickEntries(await baseEntryRes.json()) : [])

        const testIds = new Set<string>([String(testBatchId), String(testBatch.batchId || '')])
        const baseIds = new Set<string>([String(baseBatchId), String(baseBatch?.batchId || '')])
        const toMap = (list: any[], ids: Set<string>) => {
          const map: Record<string, any> = {}
          for (const item of list) {
            if (!item?.merchantNumber) continue
            const itemBatch = String(item.batchId || '')
            if (ids.size > 0 && !ids.has(itemBatch)) continue
            if (!map[item.merchantNumber]) map[item.merchantNumber] = item
          }
          return map
        }
        const specialList = pickList(await specialRes.json())
        setTestSpecial(toMap(specialList, testIds))
        setBaseSpecial(toMap(specialList, baseIds))
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载对比数据失败')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [testBatchId, baseBatchId, testBatch?.year, testBatch?.semester])

  const rows = useMemo<CompareRow[]>(() => {
    if (!standard) return []
    const map = new Map<string, CompareRow>()
    const ensure = (entry: any): CompareRow => {
      let row = map.get(entry.merchantNumber)
      if (!row) {
        row = {
          merchantNumber: entry.merchantNumber,
          merchantName: entry.merchantShortName || entry.merchantSnapshot?.name || '',
          entryPerson: entry.entryInfo?.entryPerson || '',
          official: null,
          manual: null,
        }
        map.set(entry.merchantNumber, row)
      }
      return row
    }
    const calc = (entry: any, special: any) => {
      try {
        return calculateMerchantScore(entry, standard, special || null)
      } catch (err) {
        console.error('算分失败:', entry?.merchantNumber, err)
        return null
      }
    }
    for (const entry of baseEntries) {
      ensure(entry).official = calc(entry, baseSpecial[entry.merchantNumber])
    }
    for (const entry of testEntries) {
      const row = ensure(entry)
      row.manual = calc(entry, testSpecial[entry.merchantNumber])
      row.entryPerson = entry.entryInfo?.entryPerson || row.entryPerson
    }
    return Array.from(map.values()).sort((a, b) =>
      a.merchantNumber.localeCompare(b.merchantNumber, 'zh-CN')
    )
  }, [standard, baseEntries, testEntries, baseSpecial, testSpecial])

  const filtered = useMemo(() => {
    return rows.filter(row => {
      if (keyword) {
        const text = `${row.merchantNumber} ${row.merchantName}`.toLowerCase()
        if (!text.includes(keyword.toLowerCase())) return false
      }
      const diff = row.official && row.manual ? row.manual.totalScore - row.official.totalScore : null
      if (onlyDiff === 'missing') return !row.manual
      if (onlyDiff === 'diff') return diff !== null && Math.abs(diff) > 0.5
      return true
    })
  }, [rows, keyword, onlyDiff])

  const stats = useMemo(() => {
    const entered = rows.filter(r => r.manual).length
    const comparable = rows.filter(r => r.official && r.manual)
    const diffs = comparable.map(r => Math.abs((r.manual as ScoreCalculationResult).totalScore - (r.official as ScoreCalculationResult).totalScore))
    const avg = diffs.length ? diffs.reduce((s, d) => s + d, 0) / diffs.length : 0
    const max = diffs.length ? Math.max(...diffs) : 0
    const same = diffs.filter(d => d <= 0.5).length
    const bad = diffs.filter(d => d > 2).length
    return { total: rows.length, entered, comparable: comparable.length, avg, max, same, bad }
  }, [rows])

  const selectedRow = rows.find(r => r.merchantNumber === selected) || null

  const exportCsv = () => {
    const header = ['商户编号', '商户名称', '正式总分', '人工总分', '差值', '正式等级', '人工等级', '录入人']
    const lines = filtered.map(row => {
      const diff = row.official && row.manual ? (row.manual.totalScore - row.official.totalScore).toFixed(2) : ''
      return [
        row.merchantNumber,
        row.merchantName,
        scoreText(row.official?.totalScore),
        scoreText(row.manual?.totalScore),
        diff,
        row.official?.finalGrade || '',
        row.manual?.finalGrade || '',
        row.entryPerson,
      ]
        .map(value => `"${String(value).replace(/"/g, '""')}"`)
        .join(',')
    })
    const blob = new Blob([`\ufeff${[header.join(','), ...lines].join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `录入对比_${testBatch?.name || '测试批次'}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="container mx-auto py-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">录入结果对比</h1>
            <p className="text-muted-foreground">
              人工填报结果与正式评分表结果逐项核对（同一评分标准实时计算，不写入数据库）
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex items-center gap-2">
              <Label className="whitespace-nowrap">测试批次</Label>
              <Select value={testBatchId} onValueChange={setTestBatchId}>
                <SelectTrigger className="w-[230px] bg-white">
                  <SelectValue placeholder="选择测试批次" />
                </SelectTrigger>
                <SelectContent className="bg-white border border-gray-200 shadow-lg">
                  {batches.map((batch: any) => (
                    <SelectItem key={String(batch._id)} value={String(batch._id)}>
                      {batch.name}
                      {batch.isTest ? '（测试）' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Label className="whitespace-nowrap">对照批次</Label>
              <Select value={baseBatchId} onValueChange={setBaseBatchId}>
                <SelectTrigger className="w-[230px] bg-white">
                  <SelectValue placeholder="选择对照批次" />
                </SelectTrigger>
                <SelectContent className="bg-white border border-gray-200 shadow-lg">
                  {batches
                    .filter((batch: any) => String(batch._id) !== testBatchId)
                    .map((batch: any) => (
                      <SelectItem key={String(batch._id)} value={String(batch._id)}>
                        {batch.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {[
            { label: '名册商户', value: stats.total },
            { label: '已人工填报', value: stats.entered },
            { label: '可对比', value: stats.comparable },
            { label: '平均偏差', value: stats.avg.toFixed(2) },
            { label: '最大偏差', value: stats.max.toFixed(2) },
            { label: '偏差>2 分', value: stats.bad },
          ].map(item => (
            <Card key={item.label}>
              <CardContent className="py-4">
                <div className="text-xs text-muted-foreground">{item.label}</div>
                <div className="mt-1 text-2xl font-semibold">{item.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>逐户对比</CardTitle>
              <CardDescription>
                差值 = 人工填报总分 - 正式评分表总分；点击“明细”可查看各计分项差异
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                className="w-[200px] bg-white"
                placeholder="搜索商户编号/名称"
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
              />
              <Select value={onlyDiff} onValueChange={setOnlyDiff}>
                <SelectTrigger className="w-[150px] bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white border border-gray-200 shadow-lg">
                  <SelectItem value="all">全部商户</SelectItem>
                  <SelectItem value="diff">仅看有偏差</SelectItem>
                  <SelectItem value="missing">仅看未填报</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
                导出 CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-10 text-center text-sm text-muted-foreground">正在加载并计算对比数据…</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>商户编号</TableHead>
                    <TableHead>商户名称</TableHead>
                    <TableHead className="text-right">正式总分</TableHead>
                    <TableHead className="text-right">人工总分</TableHead>
                    <TableHead className="text-right">差值</TableHead>
                    <TableHead className="text-center">等级（正式/人工）</TableHead>
                    <TableHead className="text-right">企业实力</TableHead>
                    <TableHead className="text-right">硬件设施</TableHead>
                    <TableHead className="text-right">运营情况</TableHead>
                    <TableHead>录入人</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(row => {
                    const diff =
                      row.official && row.manual ? row.manual.totalScore - row.official.totalScore : null
                    return (
                      <TableRow key={row.merchantNumber}>
                        <TableCell className="font-medium">{row.merchantNumber}</TableCell>
                        <TableCell>{row.merchantName || '-'}</TableCell>
                        <TableCell className="text-right">{scoreText(row.official?.totalScore)}</TableCell>
                        <TableCell className="text-right">{scoreText(row.manual?.totalScore)}</TableCell>
                        <TableCell className={`text-right font-medium ${diffClass(diff)}`}>
                          {diff === null ? '-' : `${diff > 0 ? '+' : ''}${diff.toFixed(2)}`}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline">{row.official?.finalGrade || '-'}</Badge>
                          <span className="mx-1 text-gray-400">/</span>
                          <Badge variant="outline">{row.manual?.finalGrade || '-'}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {scoreText(row.official?.dimensions.enterpriseStrength.subtotal)} /{' '}
                          {scoreText(row.manual?.dimensions.enterpriseStrength.subtotal)}
                        </TableCell>
                        <TableCell className="text-right">
                          {scoreText(row.official?.dimensions.hardwareFacilities.subtotal)} /{' '}
                          {scoreText(row.manual?.dimensions.hardwareFacilities.subtotal)}
                        </TableCell>
                        <TableCell className="text-right">
                          {scoreText(row.official?.dimensions.operationStatus.subtotal)} /{' '}
                          {scoreText(row.manual?.dimensions.operationStatus.subtotal)}
                        </TableCell>
                        <TableCell>{row.entryPerson || '-'}</TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm" onClick={() => setSelected(row.merchantNumber)}>
                            明细
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {filtered.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={11} className="py-8 text-center text-sm text-muted-foreground">
                        暂无数据
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {selectedRow && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>
                  {selectedRow.merchantNumber} {selectedRow.merchantName}
                </CardTitle>
                <CardDescription>各计分项对比（正式 / 人工）</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => setSelected('')}>
                关闭
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              {(['enterpriseStrength', 'hardwareFacilities', 'operationStatus'] as const).map(key => {
                const officialDim = selectedRow.official?.dimensions[key]
                const manualDim = selectedRow.manual?.dimensions[key]
                const items = manualDim?.items || officialDim?.items || []
                return (
                  <div key={key}>
                    <h4 className="mb-2 font-semibold">
                      {officialDim?.name || manualDim?.name}（满分 {officialDim?.maxScore ?? manualDim?.maxScore ?? 0}）
                    </h4>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>计分项</TableHead>
                          <TableHead className="text-right">满分</TableHead>
                          <TableHead className="text-right">正式</TableHead>
                          <TableHead className="text-right">人工</TableHead>
                          <TableHead className="text-right">差值</TableHead>
                          <TableHead>计算说明（人工）</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items.map((item, index) => {
                          const officialItem = officialDim?.items[index]
                          const manualItem = manualDim?.items[index]
                          const itemDiff =
                            officialItem && manualItem ? manualItem.score - officialItem.score : null
                          return (
                            <TableRow key={`${key}-${item.key || index}`}>
                              <TableCell>{item.name}</TableCell>
                              <TableCell className="text-right">{item.maxScore}</TableCell>
                              <TableCell className="text-right">{scoreText(officialItem?.score)}</TableCell>
                              <TableCell className="text-right">{scoreText(manualItem?.score)}</TableCell>
                              <TableCell className={`text-right ${diffClass(itemDiff)}`}>
                                {itemDiff === null ? '-' : `${itemDiff > 0 ? '+' : ''}${itemDiff.toFixed(2)}`}
                              </TableCell>
                              <TableCell className="max-w-[420px] text-xs text-gray-600">
                                {manualItem?.detail || '-'}
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )
              })}
              <div className="text-sm text-gray-700">
                专项加减分：正式 {scoreText(selectedRow.official?.special.netScore)} / 人工{' '}
                {scoreText(selectedRow.manual?.special.netScore)}
                {selectedRow.official?.scoreAdjustNote || selectedRow.manual?.scoreAdjustNote ? (
                  <span className="ml-3 text-amber-600">
                    {selectedRow.manual?.scoreAdjustNote || selectedRow.official?.scoreAdjustNote}
                  </span>
                ) : null}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
