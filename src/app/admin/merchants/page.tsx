'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Merchant } from '@/models/merchant';
import { PlusIcon, UploadIcon } from '@radix-ui/react-icons';

export default function AdminMerchantsPage() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const router = useRouter();

  useEffect(() => {
    async function fetchMerchants() {
      try {
        setLoading(true);
        const response = await fetch('/api/merchants');
        
        if (!response.ok) {
          throw new Error('获取商户列表失败');
        }
        
        const data = await response.json();
        setMerchants(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : '未知错误');
        console.error('获取商户列表失败:', err);
      } finally {
        setLoading(false);
      }
    }
    
    fetchMerchants();
  }, []);

  // 处理删除商户
  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个商户吗？')) return;
    
    try {
      const response = await fetch(`/api/merchants/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('删除商户失败');
      }
      
      // 删除成功后刷新商户列表
      setMerchants(merchants.filter(merchant => merchant._id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除商户时发生未知错误');
      console.error('删除商户失败:', err);
    }
  };

  // 按服务类别过滤商户
  const filteredMerchants = activeTab === 'all' 
    ? merchants 
    : merchants.filter(merchant => merchant.serviceType === activeTab);

  // 获取所有唯一的服务类别
  const serviceTypes = [...new Set(merchants.map(merchant => merchant.serviceType))];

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
  
  // 预定义状态颜色和文本，用于模板中
  const statusColors: Record<string, string> = {
    active: 'bg-green-100 text-green-800',
    inactive: 'bg-red-100 text-red-800',
    pending: 'bg-yellow-100 text-yellow-800'
  };
  
  const statusText: Record<string, string> = {
    active: '营业中',
    inactive: '已停业',
    pending: '待审核'
  };

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">商户管理</h1>
        <div className="flex space-x-2">
          <Link href="/admin/merchants/import">
            <Button variant="outline" className="flex items-center">
              <UploadIcon className="mr-2 h-4 w-4" />
              批量导入
            </Button>
          </Link>
          <Link href="/admin/merchants/new">
            <Button className="flex items-center">
              <PlusIcon className="mr-2 h-4 w-4" />
              添加商户
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab} className="mb-6">
        <TabsList className="mb-4">
          <TabsTrigger value="all">全部</TabsTrigger>
          {serviceTypes.map(type => (
            <TabsTrigger key={type} value={type}>{type}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="text-center py-10">加载中...</div>
      ) : filteredMerchants.length === 0 ? (
        <div className="text-center py-10 text-gray-500">暂无商户数据</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMerchants.map(merchant => (
            <Card key={merchant._id} className="overflow-hidden hover:shadow-lg transition-shadow duration-300">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl">{merchant.name}</CardTitle>
                    {merchant.shortName && (
                      <CardDescription className="text-sm">{merchant.shortName}</CardDescription>
                    )}
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${statusColors[merchant.status]}`}>
                    {statusText[merchant.status]}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="pb-2">
                <div className="space-y-2 text-sm">
                  <div className="flex items-start">
                    <span className="font-medium w-20">服务类别:</span>
                    <span>{merchant.serviceType}</span>
                  </div>
                  <div className="flex items-start">
                    <span className="font-medium w-20">经营项目:</span>
                    <span>{merchant.businessType}</span>
                  </div>
                  <div className="flex items-start">
                    <span className="font-medium w-20">位置:</span>
                    <span>{merchant.location}</span>
                  </div>
                  <div className="flex items-start">
                    <span className="font-medium w-20">营业时间:</span>
                    <span>{merchant.businessHours}</span>
                  </div>
                  <div className="flex items-start">
                    <span className="font-medium w-20">联系电话:</span>
                    <span>{merchant.phone}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between pt-2">
                <Link href={`/admin/merchants/${merchant._id}`}>
                  <Button variant="outline" size="sm">查看详情</Button>
                </Link>
                <div className="space-x-2">
                  <Link href={`/admin/merchants/${merchant._id}/edit`}>
                    <Button variant="outline" size="sm">编辑</Button>
                  </Link>
                  <Button 
                    variant="destructive" 
                    size="sm" 
                    onClick={() => handleDelete(merchant._id!)}
                  >
                    删除
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-8 text-center">
        <Link href="/admin">
          <Button variant="outline">返回管理后台</Button>
        </Link>
      </div>
    </div>
  );
}