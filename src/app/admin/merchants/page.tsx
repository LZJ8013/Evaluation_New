'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Merchant } from '@/models/merchant';
import { PlusIcon, UploadIcon, ArrowLeftIcon, MagnifyingGlassIcon } from '@radix-ui/react-icons';

export default function AdminMerchantsPage() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchField, setSearchField] = useState('name');
  const router = useRouter();

  useEffect(() => {
    async function fetchMerchants() {
      try {
        setLoading(true);
        
        // 暂时注释掉认证检查
        // 获取认证令牌
        // const token = localStorage.getItem('authToken');
        // if (!token) {
        //   throw new Error('请先登录');
        // }
        
        // const response = await fetch('/api/merchants', {
        //   headers: {
        //     'Authorization': `Bearer ${token}`,
        //   },
        // });
        
        const response = await fetch('/api/merchants');
        
        // if (response.status === 401) {
        //   throw new Error('登录已过期，请重新登录');
        // }
        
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
      setMerchants(merchants.filter(merchant => merchant._id?.toString() !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除商户时发生未知错误');
      console.error('删除商户失败:', err);
    }
  };

  // 按服务类别和搜索条件过滤商户
  const filteredMerchants = merchants.filter(merchant => {
    // 首先按服务类别过滤
    const typeMatch = activeTab === 'all' || merchant.serviceType === activeTab;
    
    // 然后按搜索条件过滤
    if (!searchTerm.trim()) {
      return typeMatch;
    }
    
    const searchValue = searchTerm.toLowerCase();
    let fieldMatch = false;
    
    switch (searchField) {
      case 'name':
        fieldMatch = merchant.name.toLowerCase().includes(searchValue);
        break;
      case 'merchantId':
        fieldMatch = merchant.merchantId?.toLowerCase().includes(searchValue) || false;
        break;
      case 'phone':
        fieldMatch = merchant.phone.toLowerCase().includes(searchValue);
        break;
      case 'location':
        fieldMatch = merchant.location.toLowerCase().includes(searchValue);
        break;
      case 'companyName':
        fieldMatch = merchant.companyName.toLowerCase().includes(searchValue);
        break;
      case 'businessType':
        fieldMatch = merchant.businessType.toLowerCase().includes(searchValue);
        break;
      default:
        fieldMatch = false;
    }
    
    return typeMatch && fieldMatch;
  });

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
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold tracking-tight">商户管理</h1>
        <div className="flex items-center space-x-2">
          <Link href="/admin/merchants/import">
            <Button variant="outline">
              <UploadIcon className="mr-2 h-4 w-4" />
              批量导入
            </Button>
          </Link>
          <Link href="/admin/merchants/new">
            <Button>
              <PlusIcon className="mr-2 h-4 w-4" />
              添加商户
            </Button>
          </Link>
          <Link href="/admin">
            <Button variant="outline">
              <ArrowLeftIcon className="mr-2 h-4 w-4" />
              返回管理后台
            </Button>
          </Link>
        </div>
      </div>

      {/* 搜索功能 */}
      <div className="flex items-center space-x-4 mb-6 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center space-x-2">
          <MagnifyingGlassIcon className="h-4 w-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">搜索商户：</span>
        </div>
        <Select value={searchField} onValueChange={setSearchField}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="选择搜索字段" />
          </SelectTrigger>
          <SelectContent className="bg-white border border-gray-200 shadow-lg">
            <SelectItem value="name">商户名称</SelectItem>
            <SelectItem value="merchantId">商户编号</SelectItem>
            <SelectItem value="phone">联系电话</SelectItem>
            <SelectItem value="location">位置</SelectItem>
            <SelectItem value="companyName">单位名称</SelectItem>
            <SelectItem value="businessType">经营项目</SelectItem>
          </SelectContent>
        </Select>
        <Input
          placeholder={`请输入${searchField === 'name' ? '商户名称' : searchField === 'merchantId' ? '商户编号' : searchField === 'phone' ? '联系电话' : searchField === 'location' ? '位置' : searchField === 'companyName' ? '单位名称' : '经营项目'}...`}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 max-w-md"
        />
        {searchTerm && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSearchTerm('')}
          >
            清除
          </Button>
        )}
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
        <div className="text-center py-8">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
          <p className="mt-2">加载中...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMerchants.map(merchant => (
            <Card key={merchant._id?.toString()} className="overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle>{merchant.name}</CardTitle>
                <CardDescription>{merchant.businessType} | {merchant.serviceType}</CardDescription>
              </CardHeader>
              <CardContent className="pb-2">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">商户编号</span>
                    <span className="text-sm font-medium">{merchant.merchantId || '未设置'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">联系电话</span>
                    <span className="text-sm font-medium">{merchant.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">状态</span>
                    <span className={`text-sm font-medium px-2 py-0.5 rounded-full ${statusColors[merchant.status] || 'bg-gray-100 text-gray-800'}`}>
                      {statusText[merchant.status] || '未知状态'}
                    </span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between pt-2">
                <Link href={`/admin/merchants/${merchant._id?.toString()}`}>
                  <Button variant="outline" size="sm">查看详情</Button>
                </Link>
                <div className="space-x-2">
                  <Link href={`/admin/merchants/${merchant._id?.toString()}/edit`}>
                    <Button variant="outline" size="sm">编辑</Button>
                  </Link>
                  <Button 
                    variant="destructive" 
                    size="sm" 
                    onClick={() => handleDelete(merchant._id?.toString()!)}
                    className="bg-red-600 hover:bg-red-700 text-white border-red-600 hover:border-red-700"
                  >
                    删除
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}