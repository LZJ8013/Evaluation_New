'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ArrowLeftIcon, PlusIcon } from 'lucide-react'
import AdminNav from '@/components/admin-nav'
import { DeductionRecord } from '@/models/deduction'

// 模拟数据 - 实际应用中应从API获取
const mockDeductionRecords: DeductionRecord[] = [
  {
    _id: { toString: () => '1' } as any,
    batchId: '2023-spring',
    merchantNumber: '1',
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
    merchantNumber: '2',
    merchantName: '华联超市',
    ruleId: '2',
    ruleName: '重复问题',
    points: -15,
    description: '卫生问题多次整改不到位',
    status: 'recovered',
    recoveredAt: new Date('2023-09-20'),
    recoveryNotes: '已完成整改并通过复查',
    recorder: '李四',
    recordedAt: new Date('2023-04-10'),
    createdAt: new Date('2023-04-10'),
    updatedAt: new Date('2023-09-20')
  },
  {
    _id: { toString: () => '3' } as any,
    batchId: '2023-autumn',
    merchantNumber: '3',
    merchantName: '星巴克咖啡',
    ruleId: '3',
    ruleName: '服务质量优秀',
    points: 10,
    description: '顾客满意度调查得分优秀',
    status: 'active',
    recorder: '王五',
    recordedAt: new Date('2023-10-15'),
    createdAt: new Date('2023-10-15'),
    updatedAt: new Date('2023-10-15')
  },
  {
    _id: { toString: () => '4' } as any,
    batchId: '2023-autumn',
    merchantNumber: '4',
    merchantName: '麦当劳',
    ruleId: '4',
    ruleName: '食品安全示范',
    points: 15,
    description: '食品安全管理规范，获得示范店称号',
    status: 'active',
    recorder: '赵六',
    recordedAt: new Date('2023-11-01'),
    createdAt: new Date('2023-11-01'),
    updatedAt: new Date('2023-11-01')
  }
]

export default function ScoringRecordsPage() {
  const router = useRouter()
  const [records, setRecords] = useState<DeductionRecord[]>(mockDeductionRecords)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // 实际应用中应从API获取数据
    // fetchRecords();
  }, [])

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { color: string; text: string }> = {
      active: { color: 'bg-blue-100 text-blue-800', text: '生效中' },
      recovered: { color: 'bg-green-100 text-green-800', text: '已恢复' },
      cancelled: { color: 'bg-gray-100 text-gray-800', text: '已取消' }
    }
    const config = statusConfig[status] || { color: 'bg-gray-100 text-gray-800', text: '未知状态' }
    return <Badge className={config.color}>{config.text}</Badge>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/admin/evaluations">
              <Button variant="outline" size="sm">
                <ArrowLeftIcon className="h-4 w-4 mr-2" />
                返回
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">评分记录管理</h1>
              <p className="text-muted-foreground">查看和管理商户评分记录</p>
            </div>
          </div>
          <Link href="/admin/evaluations/scoring-records/new">
            <Button>
              <PlusIcon className="h-4 w-4 mr-2" />
              新增记录
            </Button>
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>评分记录列表</CardTitle>
            <CardDescription>查看商户加减分记录详情</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>商户名称</TableHead>
                  <TableHead>评分项目</TableHead>
                  <TableHead>分值</TableHead>
                  <TableHead>记录时间</TableHead>
                  <TableHead>记录人</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>批次</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((record) => (
                  <TableRow key={record._id?.toString()}>
                    <TableCell className="font-medium">{record.merchantName}</TableCell>
                    <TableCell>{record.ruleName}</TableCell>
                    <TableCell className={record.points < 0 ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'}>
                      {record.points > 0 ? '+' : ''}{record.points}
                    </TableCell>
                    <TableCell>{record.recordedAt.toLocaleDateString()}</TableCell>
                    <TableCell>{record.recorder}</TableCell>
                    <TableCell>{getStatusBadge(record.status)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{record.batchId}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/admin/evaluations/scoring-records/${record._id?.toString()}`}>
                        <Button variant="outline" size="sm">
                          查看详情
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            {records.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <p>暂无评分记录</p>
                <Link href="/admin/evaluations/scoring-records/new">
                  <Button className="mt-4">
                    <PlusIcon className="h-4 w-4 mr-2" />
                    添加第一条记录
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}