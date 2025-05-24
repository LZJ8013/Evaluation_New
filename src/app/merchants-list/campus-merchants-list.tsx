'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Merchant } from '@/models/merchant';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

/**
 * 校园商户列表页面组件
 * 显示所有商户信息，支持按状态筛选（全部、活跃、非活跃）
 * 提供查看详情和编辑功能
 * @returns {JSX.Element} 商户列表页面
 */
export default function MerchantsListPage() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    /**
     * 获取商户列表数据
     * 从API获取所有商户信息并更新状态
     */
    async function fetchMerchants() {
      try {
        setLoading(true);
        // 获取商户列表
        const response = await fetch('/api/merchants');
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('获取商户列表失败 - 响应不正常:', response.status, errorText);
          throw new Error(`获取商户列表失败: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        // 成功获取商户列表
        setMerchants(data);
      } catch (err) {
        console.error('获取商户列表失败 - 捕获到错误:', err);
        setError(err instanceof Error ? err.message : '未知错误');
      } finally {
        setLoading(false);
        // 获取商户列表完成
      }
    }
    
    fetchMerchants();
  }, []);

  // 根据当前选中的标签页筛选商户
  const filteredMerchants = activeTab === 'all' 
    ? merchants 
    : merchants.filter(merchant => merchant.serviceType === activeTab);

  // 获取所有唯一的服务类别
  const serviceTypes = [...new Set(merchants.map(merchant => merchant.serviceType))];

  // 获取状态标签的颜色
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // 获取状态标签的文本
  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return '营业中';
      case 'inactive':
        return '已停业';
      case 'pending':
        return '待审核';
      default:
        return '未知状态';
    }
  };

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">校园商户目录</h1>
        <div className="flex space-x-4">
          <Link href="/">
            <Button variant="outline">数据大屏</Button>
          </Link>
          <Link href="/admin">
            <Button variant="outline">管理后台</Button>
          </Link>
        </div>
      </div>
      
      <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="mb-6">
        <TabsList className="mb-4">
          <TabsTrigger value="all">全部</TabsTrigger>
          {serviceTypes.map(type => (
            <TabsTrigger key={type} value={type}>{type}</TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={activeTab}>
          {loading ? (
            <div className="text-center py-10">加载中...</div>
          ) : error ? (
            <div className="text-center py-10 text-red-500">{error}</div>
          ) : filteredMerchants.length === 0 ? (
            <div className="text-center py-10">没有找到商户</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableCaption>校园商户目录 - 共 {filteredMerchants.length} 家商户</TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead>商户编号</TableHead>
                    <TableHead>商户名称</TableHead>
                    <TableHead>服务类别</TableHead>
                    <TableHead>经营项目</TableHead>
                    <TableHead>位置</TableHead>
                    <TableHead>营业时间</TableHead>
                    <TableHead>联系电话</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMerchants.map((merchant) => (
                    <TableRow key={merchant._id?.toString()}>
                      <TableCell>{merchant.merchantId}</TableCell>
                      <TableCell className="font-medium">{merchant.name}</TableCell>
                      <TableCell>{merchant.serviceType}</TableCell>
                      <TableCell>{merchant.businessType}</TableCell>
                      <TableCell>{merchant.location}</TableCell>
                      <TableCell>{merchant.businessHours}</TableCell>
                      <TableCell>{merchant.phone}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(merchant.status)}`}>
                          {getStatusText(merchant.status)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Link href={`/merchants-list/${merchant._id?.toString()}`}>
                          <Button variant="outline" size="sm">查看详情</Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}