'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Merchant } from '@/models/merchant';

export default function MerchantDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function fetchMerchant() {
      try {
        setLoading(true);
        const response = await fetch(`/api/merchants/${id}`);
        
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('商户不存在');
          }
          throw new Error('获取商户详情失败');
        }
        
        const data = await response.json();
        setMerchant(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : '未知错误');
        console.error('获取商户详情失败:', err);
      } finally {
        setLoading(false);
      }
    }
    
    if (id) {
      fetchMerchant();
    }
  }, [id]);

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this merchant?')) {
      return;
    }

    try {
      setDeleting(true);
      const response = await fetch(`/api/merchants/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete merchant');
      }

      router.push('/merchants-list');
    } catch (error) {
      setError('Error deleting merchant');
      setDeleting(false);
    }
  };

  if (loading) {
    return <div className="container mx-auto py-8 text-center">加载中...</div>;
  }

  if (error) {
    return (
      <div className="container mx-auto py-8 text-center">
        <div className="text-red-500 mb-4">{error}</div>
        <Button onClick={() => router.push('/merchants-list')}>返回商户列表</Button>
      </div>
    );
  }

  if (!merchant) {
    return (
      <div className="container mx-auto py-8 text-center">
        <div className="mb-4">未找到商户信息</div>
        <Button onClick={() => router.push('/merchants-list')}>返回商户列表</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">商户详情</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push('/merchants-list')}>
            返回列表
          </Button>
          <Link href={`/merchants-list/${params.id}/edit`}>
            <Button variant="outline">编辑</Button>
          </Link>
          <Button variant="destructive" onClick={handleDelete}>删除</Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="pb-4 border-b">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl">{merchant.name}</CardTitle>
              {merchant.shortName && (
                <div className="text-gray-500 mt-1">简称: {merchant.shortName}</div>
              )}
            </div>
            <div className="flex gap-2">
              <div className="px-3 py-1 bg-blue-100 text-blue-800 rounded-md">
                {merchant.primaryCategory}
              </div>
              <div className="px-3 py-1 bg-green-100 text-green-800 rounded-md">
                {merchant.businessScope}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="py-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">基本信息</h3>
              <div className="space-y-3">
                <div className="flex">
                  <span className="font-medium w-32">位置:</span>
                  <span>{merchant.location}</span>
                </div>
                <div className="flex">
                  <span className="font-medium w-32">营业时间:</span>
                  <span>{merchant.businessHours}</span>
                </div>
                <div className="flex">
                  <span className="font-medium w-32">联系电话:</span>
                  <span>{merchant.phone}</span>
                </div>
                {merchant.area && (
                  <div className="flex">
                    <span className="font-medium w-32">经营面积:</span>
                    <span>{merchant.area} 平方米</span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">单位信息</h3>
              <div className="space-y-3">
                <div className="flex">
                  <span className="font-medium w-32">商户单位:</span>
                  <span>{merchant.companyName}</span>
                </div>
                <div className="flex">
                  <span className="font-medium w-32">证照情况:</span>
                  <span>{merchant.license}</span>
                </div>
                {merchant.department && (
                  <div className="flex">
                    <span className="font-medium w-32">所属单位:</span>
                    <span>{merchant.department}</span>
                  </div>
                )}
                <div className="flex">
                  <span className="font-medium w-32">状态:</span>
                  <span>
                    {merchant.status === 'active' && (
                      <span className="text-green-600">营业中</span>
                    )}
                    {merchant.status === 'inactive' && (
                      <span className="text-red-600">已停业</span>
                    )}
                    {merchant.status === 'pending' && (
                      <span className="text-yellow-600">待审核</span>
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {merchant.notes && (
            <div className="mt-6 pt-4 border-t">
              <h3 className="text-lg font-semibold mb-2">备注</h3>
              <p className="text-gray-700">{merchant.notes}</p>
            </div>
          )}
        </CardContent>
        <CardFooter className="border-t pt-4 flex justify-between">
          <div className="text-sm text-gray-500">
            创建时间: {new Date(merchant.createdAt).toLocaleString()}
          </div>
          <div className="text-sm text-gray-500">
            更新时间: {new Date(merchant.updatedAt).toLocaleString()}
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}