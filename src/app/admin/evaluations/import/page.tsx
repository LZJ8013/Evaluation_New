'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Progress } from '@/components/ui/progress'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Upload, Download, FileText, CheckCircle, AlertTriangle, X } from 'lucide-react'
import AdminNav from '@/components/admin-nav'
import Link from 'next/link'

interface ImportRecord {
  id: string
  companyName: string
  merchantId: string
  serviceType: string
  location: string
  phone: string
  license: string
  status: 'success' | 'error' | 'warning'
  message?: string
}

interface BatchImportRecord {
  id: string
  batchName: string
  merchantName: string
  companyName: string
  totalArea: number
  businessType: string
  status: 'success' | 'error' | 'warning'
  message?: string
}

export default function ImportPage() {
  const [merchantFile, setMerchantFile] = useState<File | null>(null)
  const [batchFile, setBatchFile] = useState<File | null>(null)
  const [merchantImporting, setMerchantImporting] = useState(false)
  const [batchImporting, setBatchImporting] = useState(false)
  const [merchantProgress, setMerchantProgress] = useState(0)
  const [batchProgress, setBatchProgress] = useState(0)
  const [merchantResults, setMerchantResults] = useState<ImportRecord[]>([])
  const [batchResults, setBatchResults] = useState<BatchImportRecord[]>([])
  const [merchantImportComplete, setMerchantImportComplete] = useState(false)
  const [batchImportComplete, setBatchImportComplete] = useState(false)

  // 处理商户信息导入
  const handleMerchantImport = async () => {
    if (!merchantFile) return

    setMerchantImporting(true)
    setMerchantProgress(0)
    setMerchantResults([])
    setMerchantImportComplete(false)

    try {
      // 模拟文件解析和导入过程
      const formData = new FormData()
      formData.append('file', merchantFile)

      // 模拟进度更新
      const progressInterval = setInterval(() => {
        setMerchantProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 200)

      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 2000))

      // 模拟导入结果
      const mockResults: ImportRecord[] = [
        {
          id: '1',
          companyName: '金鼎轩酒楼',
          merchantId: 'M001',
          serviceType: '餐饮服务',
          location: '学生食堂一楼',
          phone: '010-12345678',
          license: 'L001',
          status: 'success'
        },
        {
          id: '2',
          companyName: '华联超市',
          merchantId: 'M002',
          serviceType: '零售商业',
          location: '学生活动中心',
          phone: '010-87654321',
          license: 'L002',
          status: 'success'
        },
        {
          id: '3',
          companyName: '咖啡厅',
          merchantId: '',
          serviceType: '餐饮服务',
          location: '图书馆一楼',
          phone: '010-11111111',
          license: '',
          status: 'warning',
          message: '商户编号和许可证号为空'
        }
      ]

      clearInterval(progressInterval)
      setMerchantProgress(100)
      setMerchantResults(mockResults)
      setMerchantImportComplete(true)
    } catch (error) {
      console.error('导入失败:', error)
    } finally {
      setMerchantImporting(false)
    }
  }

  // 处理评价批次导入
  const handleBatchImport = async () => {
    if (!batchFile) return

    setBatchImporting(true)
    setBatchProgress(0)
    setBatchResults([])
    setBatchImportComplete(false)

    try {
      const formData = new FormData()
      formData.append('file', batchFile)

      // 模拟进度更新
      const progressInterval = setInterval(() => {
        setBatchProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 200)

      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 2500))

      // 模拟导入结果
      const mockResults: BatchImportRecord[] = [
        {
          id: '1',
          batchName: '2024春季学期评价',
          merchantName: '金鼎轩酒楼',
          companyName: '校园餐饮服务有限公司',
          totalArea: 220,
          businessType: '个体工商户',
          status: 'success'
        },
        {
          id: '2',
          batchName: '2024春季学期评价',
          merchantName: '华联超市',
          companyName: '华联商贸有限公司',
          totalArea: 150,
          businessType: '有限责任公司',
          status: 'success'
        }
      ]

      clearInterval(progressInterval)
      setBatchProgress(100)
      setBatchResults(mockResults)
      setBatchImportComplete(true)
    } catch (error) {
      console.error('批次导入失败:', error)
    } finally {
      setBatchImporting(false)
    }
  }

  // 下载模板文件
  const downloadTemplate = (type: 'merchant' | 'batch') => {
    const templates = {
      merchant: {
        filename: '商户信息导入模板.csv',
        content: 'companyName,merchantId,serviceType,location,phone,license\n金鼎轩酒楼,M001,餐饮服务,学生食堂一楼,010-12345678,L001\n华联超市,M002,零售商业,学生活动中心,010-87654321,L002'
      },
      batch: {
        filename: '评价批次导入模板.csv',
        content: 'batchName,merchantName,companyName,totalArea,businessType,totalRegisteredCapital,projectRegisteredCapital\n2024春季学期评价,金鼎轩酒楼,校园餐饮服务有限公司,220,个体工商户,100,50\n2024春季学期评价,华联超市,华联商贸有限公司,150,有限责任公司,200,80'
      }
    }

    const template = templates[type]
    const blob = new Blob([template.content], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = template.filename
    link.click()
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />
      case 'error':
        return <X className="h-4 w-4 text-red-600" />
      default:
        return null
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-100 text-green-800'
      case 'warning':
        return 'bg-yellow-100 text-yellow-800'
      case 'error':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="container mx-auto py-8 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">评价数据导入</h1>
            <p className="text-muted-foreground">
              批量导入评价数据到指定批次
            </p>
          </div>
          <Link href="/admin/evaluations">
            <Button variant="outline">
              返回评价管理
            </Button>
          </Link>
        </div>

        <div className="w-full">

          {/* 评价数据导入 */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Upload className="mr-2 h-5 w-5" />
                  评价数据导入
                </CardTitle>
                <CardDescription>
                  批量导入评价数据到指定批次，仅包含评价相关信息
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-4">
                  <Button
                    variant="outline"
                    onClick={() => downloadTemplate('batch')}
                    className="flex items-center"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    下载模板
                  </Button>
                  <span className="text-sm text-gray-500">
                    包含评价批次和商户基本信息的综合模板
                  </span>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="batch-file">选择文件</Label>
                  <Input
                    id="batch-file"
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={(e) => setBatchFile(e.target.files?.[0] || null)}
                    disabled={batchImporting}
                  />
                </div>

                {batchFile && (
                  <Alert>
                    <FileText className="h-4 w-4" />
                    <AlertDescription>
                      已选择文件: {batchFile.name} ({(batchFile.size / 1024).toFixed(2)} KB)
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  onClick={handleBatchImport}
                  disabled={!batchFile || batchImporting}
                  className="w-full"
                >
                  {batchImporting ? '导入中...' : '开始导入'}
                </Button>

                {batchImporting && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>导入进度</span>
                      <span>{batchProgress}%</span>
                    </div>
                    <Progress value={batchProgress} className="w-full" />
                  </div>
                )}

                {batchImportComplete && (
                  <div className="space-y-4">
                    <Alert>
                      <CheckCircle className="h-4 w-4" />
                      <AlertDescription>
                        批次导入完成！成功导入 {batchResults.filter(r => r.status === 'success').length} 条记录。
                      </AlertDescription>
                    </Alert>

                    <div className="border rounded-lg">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>状态</TableHead>
                            <TableHead>批次名称</TableHead>
                            <TableHead>商户名称</TableHead>
                            <TableHead>公司名称</TableHead>
                            <TableHead>总面积</TableHead>
                            <TableHead>企业性质</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {batchResults.map((record) => (
                            <TableRow key={record.id}>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  {getStatusIcon(record.status)}
                                  <Badge className={getStatusColor(record.status)}>
                                    成功
                                  </Badge>
                                </div>
                              </TableCell>
                              <TableCell>{record.batchName}</TableCell>
                              <TableCell>{record.merchantName}</TableCell>
                              <TableCell>{record.companyName}</TableCell>
                              <TableCell>{record.totalArea}㎡</TableCell>
                              <TableCell>{record.businessType}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}