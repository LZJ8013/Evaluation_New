'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Merchant, UpdateMerchantInput } from '@/models/merchant';

export default function EditMerchantPage() {
  const params = useParams();
  const id = params.id as string;
  const [formData, setFormData] = useState<UpdateMerchantInput>({
    serviceType: '',
    businessType: '',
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
    notes: ''
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function fetchMerchant() {
      try {
        setLoading(true);
        const response = await fetch(`/api/merchants/${id}`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch merchant');
        }
        
        const data = await response.json();
        setFormData({
          serviceType: data.serviceType || '',
          businessType: data.businessType || '',
          name: data.name || '',
          shortName: data.shortName || '',
          location: data.location || '',
          businessHours: data.businessHours || '',
          area: data.area || 0,
          companyName: data.companyName || '',
          license: data.license || '',
          department: data.department || '',
          phone: data.phone || '',
          status: data.status || 'active',
          notes: data.notes || '',
          merchantId: data.merchantId || ''
        });
      } catch (error) {
        setError('Error fetching merchant data');
        console.error('Error fetching merchant data:', error);
      } finally {
        setLoading(false);
      }
    }
    
    fetchMerchant();
  }, [id]);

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
      
      const response = await fetch(`/api/merchants/${id}`, {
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
      
      router.push(`/admin/merchants/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新商户时发生未知错误');
      console.error('更新商户失败:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="container mx-auto py-8 text-center">加载中...</div>;
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center space-x-4">
          <Link href={`/admin/merchants/${params.id}`}>
            <Button variant="outline" size="sm">返回商户详情</Button>
          </Link>
          <h1 className="text-3xl font-bold">编辑商户</h1>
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
                <label className="block text-sm font-medium">商户编号</label>
                <input
                  type="text"
                  name="merchantId"
                  value={formData.merchantId}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md bg-gray-50"
                  readOnly
                />
                <p className="text-xs text-gray-500">商户编号不可修改</p>
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  服务类别 <span className="text-red-500">*</span>
                </label>
                <select
                  name="serviceType"
                  value={formData.serviceType}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  required
                >
                  <option value="">请选择服务类别</option>
                  <option value="餐饮服务">餐饮服务</option>
                  <option value="零售服务">零售服务</option>
                  <option value="生活服务">生活服务</option>
                  <option value="文体服务">文体服务</option>
                  <option value="其他服务">其他服务</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  经营项目 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="businessType"
                  value={formData.businessType}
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