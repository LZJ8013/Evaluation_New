'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Merchant } from '@/models/merchant';

export default function MerchantsCardPage() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    async function fetchMerchants() {
      try {
        setLoading(true);
        const response = await fetch('/api/merchants');
        
        if (!response.ok) {
          throw new Error('获取商户列表失败');
        }
        
        const data = await response.json();
        setMerchants(data.data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : '未知错误');
        console.error('获取商户列表失败:', err);
      } finally {
        setLoading(false);
      }
    }
    
    fetchMerchants();
  }, []);

  // 按服务类别过滤商户
  const filteredMerchants = activeTab === 'all' 
    ? merchants 
    : merchants.filter(merchant => merchant.primaryCategory === activeTab);

  // 获取所有唯一的一级分类
  const primaryCategories = [...new Set(merchants.map(merchant => merchant.primaryCategory))];

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">校园商户目录</h1>
        <Link href="/admin">
          <Button variant="outline">管理后台</Button>
        </Link>
      </div>

      <Tabs defaultValue="all" className="w-full" onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="all">全部</TabsTrigger>
          {primaryCategories.map(type => (
            <TabsTrigger key={type} value={type}>{type}</TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={activeTab} className="mt-0">
          {loading ? (
            <div className="text-center py-8">加载中...</div>
          ) : error ? (
            <div className="text-center py-8 text-red-500">{error}</div>
          ) : filteredMerchants.length === 0 ? (
            <div className="text-center py-8">没有找到商户</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMerchants.map((merchant) => (
                <Card key={merchant._id?.toString()} className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-xl">{merchant.name}</CardTitle>
                        <CardDescription className="mt-1">
                          编号: {merchant.merchantNumber}
                          {merchant.shortName && <span className="ml-2">简称: {merchant.shortName}</span>}
                        </CardDescription>
                      </div>
                      <div className="px-2 py-1 bg-blue-100 text-blue-800 rounded-md text-xs">
                        {merchant.primaryCategory}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pb-2">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-start">
                        <span className="font-medium w-24">经营项目:</span>
                        <span>{merchant.businessScope}</span>
                      </div>
                      <div className="flex items-start">
                        <span className="font-medium w-24">位置:</span>
                        <span>{merchant.location}</span>
                      </div>
                      <div className="flex items-start">
                        <span className="font-medium w-24">营业时间:</span>
                        <span>{merchant.businessHours}</span>
                      </div>
                      <div className="flex items-start">
                        <span className="font-medium w-24">商户单位:</span>
                        <span>{merchant.companyName}</span>
                      </div>
                      <div className="flex items-start">
                        <span className="font-medium w-24">联系电话:</span>
                        <span>{merchant.phone}</span>
                      </div>
                      <div className="flex items-start">
                        <span className="font-medium w-24">证照情况:</span>
                        <span>{merchant.license}</span>
                      </div>
                      {merchant.area && (
                        <div className="flex items-start">
                          <span className="font-medium w-24">经营面积:</span>
                          <span>{merchant.area} 平方米</span>
                        </div>
                      )}
                      {merchant.department && (
                        <div className="flex items-start">
                          <span className="font-medium w-24">所属单位:</span>
                          <span>{merchant.department}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-between pt-2">
                    <div>
                      {merchant.status === 'active' ? (
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded-md text-xs">营业中</span>
                      ) : merchant.status === 'inactive' ? (
                        <span className="px-2 py-1 bg-red-100 text-red-800 rounded-md text-xs">已停业</span>
                      ) : (
                        <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-md text-xs">待审核</span>
                      )}
                    </div>
                    <Link href={`/merchants-list/${merchant._id}`}>
                      <Button variant="outline" size="sm">查看详情</Button>
                    </Link>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}