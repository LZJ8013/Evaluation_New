'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Download, Upload, FileSpreadsheet, ArrowLeft } from 'lucide-react'
import AdminNav from '@/components/admin-nav'
import { buildCsvTemplate, getTemplateHeaders, IMPORT_FIELDS } from '@/lib/evaluation-import'

interface BatchOption {
  _id: string
  batchId: string
  name: string
  year: number
  semester?: string
  status: string
  archivedAt?: string
  isTest?: boolean
}

interface ImportResult {
  total: number
  created: number
  updated: number
  skipped: number
  failed: number
  mode: string
  errors: string[]
}

export default function EvaluationImportPage() {
  const [batches, setBatches] = useState<BatchOption[]>([])
  const [batchId, setBatchId] = useState('')
  const [entryPerson, setEntryPerson] = useState('')
  const [mode, setMode] = useState<'skip' | 'upsert'>('skip')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const init = async () => {
      try {
        const [batchesRes, userRes] = await Promise.all([
          fetch('/api/evaluations/batches'),
          fetch('/api/auth/me').catch(() => null as any),
        ])
        const json = await batchesRes.json()
        const list: BatchOption[] = Array.isArray(json) ? json : json.data || []
        setBatches(list)
        if (userRes?.ok) {
          const user = await userRes.json()
          if (user?.username) setEntryPerson(user.username)
        }
        const param = new URLSearchParams(window.location.search).get('batch') || ''
        const initial =
          list.find((batch) => String(batch._id) === param) ||
          list.find((batch) => batch.isTest) ||
          list.find((batch) => batch.status === 'active') ||
          list[0]
        if (initial) setBatchId(String(initial._id))
      } catch (err) {
        console.error('加载评价批次失败:', err)
        setError('加载评价批次失败，请返回批次管理重试')
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [])

  const selectedBatch = useMemo(
    () => batches.find((batch) => String(batch._id) === batchId) || null,
    [batches, batchId]
  )
  const archived = !!selectedBatch && (selectedBatch.status === 'completed' || !!selectedBatch.archivedAt)

  const downloadTemplate = () => {
    const blob = new Blob([buildCsvTemplate()], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `评价录入导入模板_${selectedBatch?.year || ''}${
      selectedBatch?.semester === 'autumn' ? '秋' : '春'
    }.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleUpload = async () => {
    setError('')
    setResult(null)
    if (!batchId) {
      setError('请先选择评价批次')
      return
    }
    if (!file) {
      setError('请选择要导入的 CSV 文件')
      return
    }
    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('batchId', batchId)
      formData.append('entryPerson', entryPerson.trim())
      formData.append('mode', mode)
      const response = await fetch('/api/evaluations/entries/import', {
        method: 'POST',
        body: formData,
      })
      const json = await response.json()
      if (!response.ok || !json.success) {
        throw new Error(json.error || `导入失败（HTTP ${response.status}）`)
      }
      setResult(json.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : '导入失败')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="container mx-auto py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/admin/evaluations">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-1 h-4 w-4" />
                返回批次管理
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">导入评价录入数据</h1>
              <p className="text-muted-foreground">
                按批次导入 CSV 表格，字段与录入页面一致；导入后可在批次详情中核对并一键算分
              </p>
            </div>
          </div>
          <Link href="/admin/evaluations/compare">
            <Button variant="outline">录入结果对比</Button>
          </Link>
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Upload className="h-4 w-4" />
                第一步：选择批次与导入方式
              </CardTitle>
              <CardDescription>数据只会写入所选批次，不会影响其他学期或其他批次</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>评价批次</Label>
                <Select value={batchId} onValueChange={setBatchId} disabled={loading}>
                  <SelectTrigger className="bg-white">
                    <SelectValue placeholder="请选择批次" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-gray-200 shadow-lg">
                    {batches.map((batch) => (
                      <SelectItem key={String(batch._id)} value={String(batch._id)}>
                        {batch.name}（{batch.batchId}）
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedBatch && (
                  <p className="text-xs text-gray-500">
                    {selectedBatch.year} 年
                    {selectedBatch.semester === 'autumn' ? '秋季学期' : '春季学期'} ·{' '}
                    {selectedBatch.isTest ? '测试批次 · ' : ''}
                    {selectedBatch.status === 'draft'
                      ? '草稿'
                      : selectedBatch.status === 'completed'
                        ? '已结束归档'
                        : '进行中'}
                    {archived && '（已归档批次不可导入）'}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="entryPerson">默认录入人</Label>
                <Input
                  id="entryPerson"
                  value={entryPerson}
                  onChange={(event) => setEntryPerson(event.target.value)}
                  placeholder="CSV 中“录入人”列为空时使用"
                  className="bg-white"
                />
              </div>

              <div className="space-y-2">
                <Label>已存在商户的处理方式</Label>
                <Select value={mode} onValueChange={(value) => setMode(value as 'skip' | 'upsert')}>
                  <SelectTrigger className="bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-gray-200 shadow-lg">
                    <SelectItem value="skip">跳过，保留已有录入</SelectItem>
                    <SelectItem value="upsert">覆盖更新已有录入</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500">
                  覆盖更新不会自动重算分数，需要回到批次详情重新算分
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileSpreadsheet className="h-4 w-4" />
                第二步：下载模板并上传
              </CardTitle>
              <CardDescription>模板包含全部计分字段，未填写的列按 0 或默认值处理</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={downloadTemplate}>
                  <Download className="mr-2 h-4 w-4" />
                  下载导入模板
                </Button>
                <span className="self-center text-xs text-gray-500">
                  共 {getTemplateHeaders().length} 列，必填：商户编号、录入人
                </span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="file">选择 CSV 文件</Label>
                <Input
                  id="file"
                  type="file"
                  accept=".csv"
                  className="bg-white"
                  onChange={(event) => setFile(event.target.files?.[0] || null)}
                />
                <p className="text-xs text-gray-500">
                  Excel 请使用“另存为 → CSV UTF-8（逗号分隔）”，避免中文乱码
                </p>
              </div>

              <Button onClick={handleUpload} disabled={uploading || archived || !file}>
                {uploading ? '正在导入…' : '开始导入'}
              </Button>
            </CardContent>
          </Card>
        </div>

        {result && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">导入结果</CardTitle>
              <CardDescription>
                {result.mode === 'upsert' ? '覆盖更新模式' : '跳过已有模式'} · 共 {result.total} 行
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[
                  { label: '新增', value: result.created, className: 'text-green-600' },
                  { label: '覆盖更新', value: result.updated, className: 'text-blue-600' },
                  { label: '跳过', value: result.skipped, className: 'text-gray-600' },
                  { label: '失败', value: result.failed, className: 'text-red-600' },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border border-gray-200 p-3 text-center">
                    <div className={`text-2xl font-bold ${item.className}`}>{item.value}</div>
                    <div className="text-xs text-gray-500">{item.label}</div>
                  </div>
                ))}
              </div>
              {result.errors.length > 0 && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
                  <div className="mb-2 text-sm font-medium text-amber-800">
                    未导入明细（最多展示 30 条）
                  </div>
                  <ul className="max-h-60 space-y-1 overflow-auto text-xs text-amber-800">
                    {result.errors.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Link href={`/admin/evaluations?batch=${batchId}`}>
                  <Button variant="outline">回到批次详情核对</Button>
                </Link>
                <Link href="/admin/evaluations/compare">
                  <Button variant="outline">进入录入结果对比</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">模板字段说明</CardTitle>
            <CardDescription>列名需与下表一致（也兼容英文字段名）；未列出的列会被忽略</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="max-h-[420px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>列名</TableHead>
                    <TableHead>字段</TableHead>
                    <TableHead>类型</TableHead>
                    <TableHead>必填</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {IMPORT_FIELDS.map((field) => (
                    <TableRow key={field.key}>
                      <TableCell>{field.label}</TableCell>
                      <TableCell className="font-mono text-xs text-gray-500">{field.key}</TableCell>
                      <TableCell>
                        {field.type === 'number' ? '数值' : field.type === 'boolean' ? '是/否' : '文本'}
                      </TableCell>
                      <TableCell>{field.required ? '是' : '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
