'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowLeft, Save } from 'lucide-react'
import AdminNav from '@/components/admin-nav'

export default function NewDeductionPage() {
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: '',
    points: 0,
    severity: 'low'
  })

  const handleSave = async () => {
    try {
      const response = await fetch('/api/evaluations/deductions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      })

      if (response.ok) {
        alert('扣分项保存成功！')
        // 返回列表页面
        window.location.href = '/admin/evaluations/deductions'
      } else {
        alert('保存失败，请重试')
      }
    } catch (error) {
      console.error('保存失败:', error)
      alert('保存失败，请重试')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="container mx-auto py-8 space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            返回
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">新增扣分项</h1>
            <p className="text-muted-foreground">
              创建新的评价扣分项目
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>扣分项信息</CardTitle>
            <CardDescription>
              填写扣分项的详细信息
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">扣分项名称</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="输入扣分项名称"
                />
              </div>
              <div>
                <Label htmlFor="category">分类</Label>
                <Select
                  value={form.category}
                  onValueChange={(value) => setForm(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择分类" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-gray-200 shadow-lg">
                    <SelectItem value="service">服务质量</SelectItem>
                    <SelectItem value="hygiene">卫生安全</SelectItem>
                    <SelectItem value="management">经营管理</SelectItem>
                    <SelectItem value="compliance">合规性</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="points">扣分分值</Label>
                <Input
                  id="points"
                  type="number"
                  value={form.points}
                  onChange={(e) => setForm(prev => ({ ...prev, points: Number(e.target.value) }))}
                  placeholder="输入扣分分值"
                />
              </div>
              <div>
                <Label htmlFor="severity">严重程度</Label>
                <Select
                  value={form.severity}
                  onValueChange={(value) => setForm(prev => ({ ...prev, severity: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择严重程度" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-gray-200 shadow-lg">
                    <SelectItem value="low">轻微</SelectItem>
                    <SelectItem value="medium">一般</SelectItem>
                    <SelectItem value="high">严重</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="description">描述</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="输入扣分项的详细描述"
                rows={4}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => window.history.back()}>
                取消
              </Button>
              <Button onClick={handleSave}>
                <Save className="w-4 h-4 mr-2" />
                保存
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}