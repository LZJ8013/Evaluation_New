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
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();
  
  // 状态标签颜色
  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      active: 'bg-green-100 text-green-800',
      inactive: 'bg-red-100 text-red-800',
      pending: 'bg-yellow-100 text-yellow-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  // 状态文本
  const getStatusText = (status: string) => {
    const text: Record<string, string> = {
      active: '营业中',
      inactive: '已停业',
      pending: '待审核'
    };
    return text[status] || '未知状态';
  };

  useEffect(() => {
    async function fetchMerchant() {
      try {
        setLoading(true);
        const response = await fetch(`/api/merchants/${id}`);
        
        if (!response.ok) {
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
    
    fetchMerchant();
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

      router.push('/admin/merchants');
    } catch (error) {
      setError('Error deleting merchant');
      setDeleting(false);
    }
  };

  // 状态标签颜色
  const statusColors = {
    active: 'bg-green-100 text-green-800',
    inactive: 'bg-red-100 text-red-800',
    pending: 'bg-yellow-100 text-yellow-800'
  };

  // 状态文本
  const statusText = {
    active: '营业中',
    inactive: '已停业',
    pending: '待审核'
  };

  if (loading) {
    return <div className="container mx-auto py-8 text-center">加载中...</div>;
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
        <div className="text-center mt-4">
          <Link href="/admin/merchants">
            <Button variant="outline">返回商户列表</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!merchant) {
    return (
      <div className="container mx-auto py-8 text-center">
        <div className="text-xl font-semibold mb-4">未找到商户信息</div>
        <Link href="/admin/merchants">
          <Button variant="outline">返回商户列表</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center space-x-4">
          <Link href="/admin/merchants">
            <Button variant="outline" size="sm">返回商户列表</Button>
          </Link>
          <h1 className="text-3xl font-bold">{merchant.name}</h1>
        </div>
        <div className="flex space-x-2">
          <Link href={`/admin/merchants/${params.id}/edit`}>
            <Button variant="outline">编辑商户</Button>
          </Link>
          <Button 
            variant="destructive" 
            onClick={handleDelete} 
            disabled={deleting}
          >
            {deleting ? '删除中...' : '删除商户'}
          </Button>
        </div>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-2xl">{merchant.name}</CardTitle>
              {merchant.shortName && (
                <div className="text-gray-500 mt-1">简称: {merchant.shortName}</div>
              )}
            </div>
            <span className={`px-3 py-1 rounded-full text-sm ${statusColors[merchant.status]}`}>
              {statusText[merchant.status]}
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold mb-2">基本信息</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <h3 className="text-sm font-medium text-gray-500">商户编号</h3>
                <p className="mt-1 text-lg font-mono">{merchant.merchantNumber}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">商户名称</h3>
                <p className="mt-1 text-lg">{merchant.name}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">服务类别</h3>
                <p className="mt-1 text-lg">{merchant.primaryCategory}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">一级分类</h3>
                <p className="mt-1 text-lg">{merchant.primaryCategory}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">二级分类</h3>
                <p className="mt-1 text-lg">{merchant.secondaryCategory}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">食品相关</h3>
                <p className="mt-1 text-lg">{merchant.foodInvolvement}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">经营项目</h3>
                <p className="mt-1 text-lg">{merchant.businessScope}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">简称</h3>
                <p className="mt-1 text-lg">{merchant.shortName || '-'}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">位置</h3>
                <p className="mt-1 text-lg">{merchant.location}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">营业时间</h3>
                <p className="mt-1 text-lg">{merchant.businessHours}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">实际经营面积</h3>
                <p className="mt-1 text-lg">{merchant.area ?? '-'}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">联系电话</h3>
                <p className="mt-1 text-lg">{merchant.phone}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">评分</h3>
                <p className="mt-1 text-lg">{merchant.rating ?? '-'}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">状态</h3>
                <p className="mt-1">
                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(merchant.status)}`}>
                      {getStatusText(merchant.status)}
                    </span>
                  </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">单位信息</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex">
                  <span className="font-medium w-24">商户单位:</span>
                  <span>{merchant.companyName}</span>
                </div>
                <div className="flex">
                  <span className="font-medium w-24">证照情况:</span>
                  <span>{merchant.license}</span>
                </div>
              </div>
              <div className="space-y-2">
                {merchant.department && (
                  <div className="flex">
                    <span className="font-medium w-24">所属单位:</span>
                    <span>{merchant.department}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {merchant.notes && (
            <div>
              <h3 className="text-lg font-semibold mb-2">备注</h3>
              <p className="text-gray-700">{merchant.notes}</p>
            </div>
          )}

          <div className="pt-4 border-t border-gray-200 text-sm text-gray-500">
            <div>创建时间: {new Date(merchant.createdAt).toLocaleString()}</div>
            <div>更新时间: {new Date(merchant.updatedAt).toLocaleString()}</div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end">
          <Link href={`/admin/merchants/${params.id}/edit`}>
            <Button>编辑商户</Button>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}