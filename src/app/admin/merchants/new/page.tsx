'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CreateMerchantInput } from '@/models/merchant';

export default function NewMerchantPage() {
  const [formData, setFormData] = useState<CreateMerchantInput>({
    businessScope: '',
    name: '',
    shortName: '',
    location: '',
    businessHours: '',
    area: 0,
    companyName: '',
    license: '',
    department: '',
    phone: '',
    status: 'active',
    notes: '',
    primaryCategory: '',
    secondaryCategory: '',
    foodInvolvement: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setSubmitting(true);
      setError(null);
      
      const response = await fetch('/api/merchants', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '创建商户失败');
      }
      
      const newMerchant = await response.json();
      router.push(`/admin/merchants/${newMerchant._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建商户时发生未知错误');
      console.error('创建商户失败:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center space-x-4">
          <Link href="/admin/merchants">
            <Button variant="outline" size="sm">返回商户列表</Button>
          </Link>
          <h1 className="text-3xl font-bold">添加新商户</h1>
        </div>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>商户信息</CardTitle>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  商户编号（可选）
                </label>
                <input
                  type="text"
                  name="merchantNumber"
                  value={formData.merchantNumber || ''}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  placeholder="留空将自动生成"
                />
                <p className="text-xs text-gray-500">如不填写，系统将自动生成编号</p>
              </div>


              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  一级分类 <span className="text-red-500">*</span>
                </label>
                <select
                  name="primaryCategory"
                  value={formData.primaryCategory}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  required
                >
                  <option value="">请选择一级分类</option>
                  <option value="购物">购物</option>
                  <option value="餐饮">餐饮</option>
                  <option value="文化">文化</option>
                  <option value="服务">服务</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  二级分类 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="secondaryCategory"
                  value={formData.secondaryCategory}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  placeholder="如：超市、餐厅、咖啡厅等"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  是否涉及食品 <span className="text-red-500">*</span>
                </label>
                <select
                  name="foodInvolvement"
                  value={formData.foodInvolvement}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  required
                >
                  <option value="">请选择</option>
                  <option value="是">是</option>
                  <option value="否">否</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  经营项目 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="businessScope"
                  value={formData.businessScope}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  商户名称 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  简称
                </label>
                <input
                  type="text"
                  name="shortName"
                  value={formData.shortName}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  位置 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  营业时间 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="businessHours"
                  value={formData.businessHours}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  placeholder="8:00-20:00"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  经营面积 (平方米)
                </label>
                <input
                  type="number"
                  name="area"
                  value={formData.area || ''}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  step="0.01"
                  min="0"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  商户单位名称 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  证照情况 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="license"
                  value={formData.license}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  所属二级单位
                </label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  联系电话 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  状态 <span className="text-red-500">*</span>
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  required
                >
                  <option value="active">营业中</option>
                  <option value="inactive">已停业</option>
                  <option value="pending">待审核</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">
                备注
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                className="w-full p-2 border rounded-md h-24"
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-end">
            <Button type="submit" disabled={submitting}>
              {submitting ? '保存中...' : '保存'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}