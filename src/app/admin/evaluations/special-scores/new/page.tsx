'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Plus, Save, X, ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'
import AdminNav from '@/components/admin-nav'
import { Merchant } from '@/models/merchant'

// 扣分规则接口
interface DeductionRule {
  _id?: string
  name: string
  description: string
  score: number
  category: string
  isActive: boolean
}

// 加分规则接口
interface BonusRule {
  _id?: string
  name: string
  description: string
  score: number
  category: string
  isActive: boolean
}

// 专项分数录入接口
interface SpecialScoreEntry {
  _id?: string
  merchantId: string
  merchantNumber: string
  deductionItems: {
    ruleId: string
    ruleName: string
    score: number
    quantity: number
    totalScore: number
    description?: string
  }[]
  bonusItems: {
    ruleId: string
    ruleName: string
    score: number
    quantity: number
    totalScore: number
    description?: string
  }[]
  totalDeduction: number
  totalBonus: number
  netScore: number
  remarks?: string
  enteredBy: string
  enteredAt: Date
  status: 'draft' | 'submitted' | 'approved'
}

function NewSpecialScorePageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const merchantId = searchParams.get('merchantId')
  
  const [merchant, setMerchant] = useState<Merchant | null>(null)
  const [deductionRules, setDeductionRules] = useState<DeductionRule[]>([])
  const [bonusRules, setBonusRules] = useState<BonusRule[]>([])
  const [loading, setLoading] = useState(true)
  
  const [formData, setFormData] = useState<SpecialScoreEntry>({
    merchantId: merchantId || '',
    merchantNumber: '',
    deductionItems: [],
    bonusItems: [],
    totalDeduction: 0,
    totalBonus: 0,
    netScore: 0,
    remarks: '',
    enteredBy: '',
    enteredAt: new Date(),
    status: 'draft'
  })
  
  const [isAddDeductionDialogOpen, setIsAddDeductionDialogOpen] = useState(false)
  const [isAddBonusDialogOpen, setIsAddBonusDialogOpen] = useState(false)
  const [selectedDeductionRule, setSelectedDeductionRule] = useState('')
  const [selectedBonusRule, setSelectedBonusRule] = useState('')
  const [deductionQuantity, setDeductionQuantity] = useState(1)
  const [bonusQuantity, setBonusQuantity] = useState(1)
  const [deductionDescription, setDeductionDescription] = useState('')
  const [bonusDescription, setBonusDescription] = useState('')

  useEffect(() => {
    if (merchantId) {
      loadData()
    } else {
      router.push('/admin/evaluations/special-scores')
    }
  }, [merchantId])

  const loadData = async () => {
    try {
      setLoading(true)
      
      // 加载商户信息
      const merchantResponse = await fetch(`/api/merchants/${merchantId}`)
      if (merchantResponse.ok) {
        const merchantData = await merchantResponse.json()
        setMerchant(merchantData)
        setFormData(prev => ({
          ...prev,
          merchantNumber: merchantData.merchantNumber
        }))
      }
      
      // 加载扣分规则
      const deductionResponse = await fetch('/api/deductions')
      if (deductionResponse.ok) {
        const deductionData = await deductionResponse.json()
        setDeductionRules(deductionData.filter((rule: DeductionRule) => rule.isActive))
      }
      
      // 加载加分规则（临时使用扣分规则数据结构）
      setBonusRules([
        { _id: '1', name: '优秀服务', description: '服务质量优秀', score: 5, category: '服务', isActive: true },
        { _id: '2', name: '创新经营', description: '经营模式创新', score: 3, category: '经营', isActive: true },
        { _id: '3', name: '环境整洁', description: '店面环境整洁', score: 2, category: '环境', isActive: true }
      ])
      
    } catch (error) {
      console.error('加载数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const calculateTotals = (deductionItems: any[], bonusItems: any[]) => {
    const totalDeduction = deductionItems.reduce((sum, item) => sum + item.totalScore, 0)
    const totalBonus = bonusItems.reduce((sum, item) => sum + item.totalScore, 0)
    const netScore = totalBonus - totalDeduction
    
    return { totalDeduction, totalBonus, netScore }
  }

  const handleAddDeduction = () => {
    const rule = deductionRules.find(r => r._id === selectedDeductionRule)
    if (!rule) return
    
    const newItem = {
      ruleId: rule._id!,
      ruleName: rule.name,
      score: rule.score,
      quantity: deductionQuantity,
      totalScore: rule.score * deductionQuantity,
      description: deductionDescription
    }
    
    const newDeductionItems = [...formData.deductionItems, newItem]
    const { totalDeduction, totalBonus, netScore } = calculateTotals(newDeductionItems, formData.bonusItems)
    
    setFormData({
      ...formData,
      deductionItems: newDeductionItems,
      totalDeduction,
      netScore
    })
    
    // 重置表单
    setSelectedDeductionRule('')
    setDeductionQuantity(1)
    setDeductionDescription('')
    setIsAddDeductionDialogOpen(false)
  }

  const handleAddBonus = () => {
    const rule = bonusRules.find(r => r._id === selectedBonusRule)
    if (!rule) return
    
    const newItem = {
      ruleId: rule._id!,
      ruleName: rule.name,
      score: rule.score,
      quantity: bonusQuantity,
      totalScore: rule.score * bonusQuantity,
      description: bonusDescription
    }
    
    const newBonusItems = [...formData.bonusItems, newItem]
    const { totalDeduction, totalBonus, netScore } = calculateTotals(formData.deductionItems, newBonusItems)
    
    setFormData({
      ...formData,
      bonusItems: newBonusItems,
      totalBonus,
      netScore
    })
    
    // 重置表单
    setSelectedBonusRule('')
    setBonusQuantity(1)
    setBonusDescription('')
    setIsAddBonusDialogOpen(false)
  }

  const handleRemoveDeduction = (index: number) => {
    const newDeductionItems = formData.deductionItems.filter((_, i) => i !== index)
    const { totalDeduction, totalBonus, netScore } = calculateTotals(newDeductionItems, formData.bonusItems)
    
    setFormData({
      ...formData,
      deductionItems: newDeductionItems,
      totalDeduction,
      netScore
    })
  }

  const handleRemoveBonus = (index: number) => {
    const newBonusItems = formData.bonusItems.filter((_, i) => i !== index)
    const { totalDeduction, totalBonus, netScore } = calculateTotals(formData.deductionItems, newBonusItems)
    
    setFormData({
      ...formData,
      bonusItems: newBonusItems,
      totalBonus,
      netScore
    })
  }

  const handleSave = async (status: 'draft' | 'submitted') => {
    try {
      const response = await fetch('/api/evaluations/special-scores', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          status,
          enteredBy: 'current_user' // 这里应该从用户会话中获取
        }),
      })
      
      if (response.ok) {
        alert(status === 'draft' ? '保存成功' : '提交成功')
        router.push('/admin/evaluations/special-scores')
      } else {
        const errorData = await response.json()
        alert(`保存失败: ${errorData.error}`)
      }
    } catch (error) {
      console.error('保存专项分数录入失败:', error)
      alert('保存失败，请重试')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <AdminNav />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">加载中...</div>
        </div>
      </div>
    )
  }

  if (!merchant) {
    return (
      <div className="min-h-screen bg-gray-50">
        <AdminNav />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-red-500">商户信息未找到</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="container mx-auto px-4 py-8">
        {/* 页面头部 */}
        <div className="flex items-center gap-4 mb-6">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">专项分数录入</h1>
            <p className="text-gray-600 mt-2">为商户录入加减分项</p>
          </div>
        </div>

        {/* 商户信息卡片 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>商户信息</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-500">商户编号</Label>
                <p className="text-lg font-semibold">{merchant.merchantNumber}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-500">商户名称</Label>
                <p className="text-lg font-semibold">{merchant.name}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-500">服务类别</Label>
                <p className="text-lg">{merchant.primaryCategory}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-500">经营项目</Label>
                <p className="text-lg">{merchant.businessScope}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-500">位置</Label>
                <p className="text-lg">{merchant.location}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-500">状态</Label>
                <Badge variant={merchant.status === 'active' ? 'default' : 'secondary'}>
                  {merchant.status === 'active' ? '正常' : '非正常'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 扣分项 */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="text-red-600">扣分项</CardTitle>
                <Dialog open={isAddDeductionDialogOpen} onOpenChange={setIsAddDeductionDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Plus className="mr-2 h-4 w-4" />
                      添加扣分
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>添加扣分项</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>扣分规则</Label>
                        <Select value={selectedDeductionRule} onValueChange={setSelectedDeductionRule}>
                          <SelectTrigger>
                            <SelectValue placeholder="选择扣分规则" />
                          </SelectTrigger>
                          <SelectContent className="bg-white border border-gray-200 shadow-lg">
                            {deductionRules.map(rule => (
                              <SelectItem key={rule._id} value={rule._id!}>
                                {rule.name} (-{rule.score}分)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>数量</Label>
                        <Input
                          type="number"
                          min="1"
                          value={deductionQuantity}
                          onChange={(e) => setDeductionQuantity(parseInt(e.target.value) || 1)}
                        />
                      </div>
                      <div>
                        <Label>说明</Label>
                        <Textarea
                          value={deductionDescription}
                          onChange={(e) => setDeductionDescription(e.target.value)}
                          placeholder="详细说明..."
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setIsAddDeductionDialogOpen(false)}>
                          取消
                        </Button>
                        <Button onClick={handleAddDeduction} disabled={!selectedDeductionRule}>
                          添加
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {formData.deductionItems.length === 0 ? (
                <p className="text-gray-500 text-center py-4">暂无扣分项</p>
              ) : (
                <div className="space-y-2">
                  {formData.deductionItems.map((item, index) => (
                    <div key={index} className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">{item.ruleName}</div>
                        <div className="text-sm text-gray-600">
                          {item.score}分 × {item.quantity} = -{item.totalScore}分
                        </div>
                        {item.description && (
                          <div className="text-sm text-gray-500 mt-1">{item.description}</div>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveDeduction(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-4 pt-4 border-t">
                <div className="text-lg font-semibold text-red-600">
                  总扣分: -{formData.totalDeduction}分
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 加分项 */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="text-green-600">加分项</CardTitle>
                <Dialog open={isAddBonusDialogOpen} onOpenChange={setIsAddBonusDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Plus className="mr-2 h-4 w-4" />
                      添加加分
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>添加加分项</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>加分规则</Label>
                        <Select value={selectedBonusRule} onValueChange={setSelectedBonusRule}>
                          <SelectTrigger>
                            <SelectValue placeholder="选择加分规则" />
                          </SelectTrigger>
                          <SelectContent className="bg-white border border-gray-200 shadow-lg">
                            {bonusRules.map(rule => (
                              <SelectItem key={rule._id} value={rule._id!}>
                                {rule.name} (+{rule.score}分)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>数量</Label>
                        <Input
                          type="number"
                          min="1"
                          value={bonusQuantity}
                          onChange={(e) => setBonusQuantity(parseInt(e.target.value) || 1)}
                        />
                      </div>
                      <div>
                        <Label>说明</Label>
                        <Textarea
                          value={bonusDescription}
                          onChange={(e) => setBonusDescription(e.target.value)}
                          placeholder="详细说明..."
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setIsAddBonusDialogOpen(false)}>
                          取消
                        </Button>
                        <Button onClick={handleAddBonus} disabled={!selectedBonusRule}>
                          添加
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {formData.bonusItems.length === 0 ? (
                <p className="text-gray-500 text-center py-4">暂无加分项</p>
              ) : (
                <div className="space-y-2">
                  {formData.bonusItems.map((item, index) => (
                    <div key={index} className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">{item.ruleName}</div>
                        <div className="text-sm text-gray-600">
                          {item.score}分 × {item.quantity} = +{item.totalScore}分
                        </div>
                        {item.description && (
                          <div className="text-sm text-gray-500 mt-1">{item.description}</div>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveBonus(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-4 pt-4 border-t">
                <div className="text-lg font-semibold text-green-600">
                  总加分: +{formData.totalBonus}分
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 总分和备注 */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>总分统计</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">-{formData.totalDeduction}</div>
                <div className="text-sm text-gray-600">总扣分</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">+{formData.totalBonus}</div>
                <div className="text-sm text-gray-600">总加分</div>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className={cn(
                  "text-2xl font-bold",
                  formData.netScore > 0 ? "text-green-600" : formData.netScore < 0 ? "text-red-600" : "text-gray-600"
                )}>
                  {formData.netScore > 0 ? '+' : ''}{formData.netScore}
                </div>
                <div className="text-sm text-gray-600">净分</div>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-gray-600">{formData.deductionItems.length + formData.bonusItems.length}</div>
                <div className="text-sm text-gray-600">总项数</div>
              </div>
            </div>
            
            <div>
              <Label>备注</Label>
              <Textarea
                value={formData.remarks}
                onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                placeholder="填写备注信息..."
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* 操作按钮 */}
        <div className="flex justify-end gap-4 mt-6">
          <Button variant="outline" onClick={() => router.back()}>
            取消
          </Button>
          <Button variant="outline" onClick={() => handleSave('draft')}>
            <Save className="mr-2 h-4 w-4" />
            保存草稿
          </Button>
          <Button onClick={() => handleSave('submitted')}>
            提交
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function NewSpecialScorePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <NewSpecialScorePageContent />
    </Suspense>
  )
}