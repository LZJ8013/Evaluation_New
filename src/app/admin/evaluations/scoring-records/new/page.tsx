'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowLeft } from 'lucide-react'
import AdminNav from '@/components/admin-nav'

// 模拟数据类型
interface DeductionRule {
  _id: string
  name: string
  type: 'deduction' | 'addition'
  category: string
  points: number
  description: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export default function NewDeductionPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    name: '',
    type: 'deduction' as 'deduction' | 'addition',
    category: '',
    points: 0,
    description: '',
    isActive: true
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    
    try {
      // 这里应该调用API创建新的加减分规则
      console.log('Creating deduction rule:', form)
      
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // 创建成功后返回列表页
      router.push('/admin/evaluations/scoring-records')
    } catch (error) {
      console.error('Error creating deduction rule:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="container mx-auto py-8">
        <div className="mb-6">
          <Button 
            variant="ghost" 
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            返回
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">新增评分记录</h1>
          <p className="text-muted-foreground">
            创建新的评分记录规则
          </p>
        </div>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>评分记录信息</CardTitle>
            <CardDescription>
              填写评分记录的详细信息
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">规则名称</Label>
                  <Input
                    id="name"
                    value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="请输入规则名称"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="type">类型</Label>
                  <Select value={form.type} onValueChange={(value: 'deduction' | 'addition') => setForm(prev => ({ ...prev, type: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择类型" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-gray-200 shadow-lg">
                      <SelectItem value="addition">加分</SelectItem>
                      <SelectItem value="deduction">减分</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="category">分类</Label>
                  <Input
                    id="category"
                    value={form.category}
                    onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value }))}
                    placeholder="请输入分类"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="points">分值</Label>
                  <Input
                    id="points"
                    type="number"
                    value={form.points}
                    onChange={(e) => setForm(prev => ({ ...prev, points: Number(e.target.value) }))}
                    placeholder="请输入分值"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="description">描述</Label>
                <Textarea
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="请输入规则描述"
                  rows={4}
                />
              </div>

              <div className="flex justify-end space-x-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => router.back()}
                >
                  取消
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? '创建中...' : '创建规则'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}