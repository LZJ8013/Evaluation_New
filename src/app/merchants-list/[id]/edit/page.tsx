'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Merchant, UpdateMerchantInput } from '@/models/merchant';

export default function EditMerchantPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<UpdateMerchantInput>({});

  useEffect(() => {
    async function fetchMerchant() {
      try {
        setLoading(true);
        const response = await fetch(`/api/merchants/${params.id}`);
        
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('商户不存在');
          }
          throw new Error('获取商户详情失败');
        }
        
        const merchant: Merchant = await response.json();
        // 将获取到的商户数据设置为表单初始值
        setFormData({
          serviceType: merchant.serviceType,
          businessType: merchant.businessType,
          name: merchant.name,
          shortName: merchant.shortName || '',
          location: merchant.location,
          businessHours: merchant.businessHours,
          area: merchant.area,
          companyName: merchant.companyName,
          license: merchant.license,
          department: merchant.department || '',
          phone: merchant.phone,
          status: merchant.status,
          notes: merchant.notes || ''
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : '未知错误');
        console.error('获取商户详情失败:', err);
      } finally {
        setLoading(false);
      }
    }
    
    if (params.id) {
      fetchMerchant();
    }
  }, [params.id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'area' ? (value ? parseFloat(value) : undefined) : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/merchants/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '更新商户失败');
      }

      router.push(`/merchants-list/${params.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '未知错误');
      console.error('更新商户失败:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="container mx-auto py-8 text-center">加载中...</div>;
  }

  if (error && !formData.name) {
    return (
      <div className="container mx-auto py-8 text-center">
        <div className="text-red-500 mb-4">{error}</div>
        <Button onClick={() => router.push('/merchants-list')}>返回商户列表</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">编辑商户</h1>
        <Button variant="outline" onClick={() => router.push(`/merchants-list/${params.id}`)}>
          返回详情
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>商户信息</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 text-red-500 p-3 rounded-md mb-4">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="serviceType">
                    服务类别 <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="serviceType"
                    name="serviceType"
                    value={formData.serviceType}
                    onChange={handleChange}
                    required
                    className="w-full p-2 border rounded-md"
                  >
                    <option value="">选择服务类别</option>
                    <option value="购物">购物</option>
                    <option value="餐饮">餐饮</option>
                    <option value="服务">服务</option>
                    <option value="教育">教育</option>
                    <option value="娱乐">娱乐</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="businessType">
                    经营项目 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="businessType"
                    name="businessType"
                    value={formData.businessType}
                    onChange={handleChange}
                    required
                    className="w-full p-2 border rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="name">
                    商户名称 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="w-full p-2 border rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="shortName">
                    简称
                  </label>
                  <input
                    type="text"
                    id="shortName"
                    name="shortName"
                    value={formData.shortName}
                    onChange={handleChange}
                    className="w-full p-2 border rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="location">
                    位置 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="location"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    required
                    className="w-full p-2 border rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="businessHours">
                    营业时间 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="businessHours"
                    name="businessHours"
                    value={formData.businessHours}
                    onChange={handleChange}
                    required
                    className="w-full p-2 border rounded-md"
                    placeholder="例如: 8:00-20:00"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="area">
                    经营面积 (平方米)
                  </label>
                  <input
                    type="number"
                    id="area"
                    name="area"
                    value={formData.area || ''}
                    onChange={handleChange}
                    className="w-full p-2 border rounded-md"
                    step="0.01"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="companyName">
                    商户单位名称 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="companyName"
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleChange}
                    required
                    className="w-full p-2 border rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="license">
                    证照情况 <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="license"
                    name="license"
                    value={formData.license}
                    onChange={handleChange}
                    required
                    className="w-full p-2 border rounded-md"
                  >
                    <option value="">选择证照情况</option>
                    <option value="有">有</option>
                    <option value="无">无</option>
                    <option value="办理中">办理中</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="department">
                    所属二级单位
                  </label>
                  <input
                    type="text"
                    id="department"
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    className="w-full p-2 border rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="phone">
                    联系电话 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                    className="w-full p-2 border rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="status">
                    状态 <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    required
                    className="w-full p-2 border rounded-md"
                  >
                    <option value="active">营业中</option>
                    <option value="inactive">已停业</option>
                    <option value="pending">待审核</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1" htmlFor="notes">
                备注
              </label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows={3}
                className="w-full p-2 border rounded-md"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(`/merchants-list/${params.id}`)}
              >
                取消
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? '保存中...' : '保存'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}