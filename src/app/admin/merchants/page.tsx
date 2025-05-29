'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Merchant } from '@/models/merchant';
import { PlusIcon, UploadIcon, ArrowLeftIcon, MagnifyingGlassIcon, Pencil1Icon, TrashIcon } from '@radix-ui/react-icons';
import { MapPin } from 'lucide-react';
import AdminNav from '@/components/admin-nav';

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

  // 状态颜色映射函数
  const getStatusColor = (status: string) => {
    const colors = {
      'active': 'bg-green-100 text-green-800',
      'inactive': 'bg-red-100 text-red-800',
      'pending': 'bg-yellow-100 text-yellow-800',
      'suspended': 'bg-gray-100 text-gray-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  // 状态文本映射函数
  const getStatusText = (status: string) => {
    const texts = {
      'active': '营业中',
      'inactive': '停业',
      'pending': '待审核',
      'suspended': '暂停营业'
    };
    return texts[status as keyof typeof texts] || '未知状态';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between mb-6 bg-white p-4 rounded-lg shadow-sm">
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
            <SelectItem value="merchantNumber">商户编号</SelectItem>
            <SelectItem value="phone">联系电话</SelectItem>
            <SelectItem value="location">位置</SelectItem>
            <SelectItem value="companyName">单位名称</SelectItem>
            <SelectItem value="businessType">经营项目</SelectItem>
          </SelectContent>
        </Select>
        <Input
          placeholder={`请输入${searchField === 'name' ? '商户名称' : searchField === 'merchantNumber' ? '商户编号' : searchField === 'phone' ? '联系电话' : searchField === 'location' ? '位置' : searchField === 'companyName' ? '单位名称' : '经营项目'}...`}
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
        <div className="overflow-x-auto max-w-full">
          <div className="min-w-[1200px]">
          <Table>
            <TableCaption>商户管理 - 共 {filteredMerchants.length} 家商户</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>商户编号</TableHead>
                <TableHead>服务类别</TableHead>
                <TableHead>经营项目</TableHead>
                <TableHead>商户名称</TableHead>
                <TableHead>单位名称</TableHead>
                <TableHead className="text-center">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMerchants.map((merchant) => (
                <TableRow key={merchant._id?.toString()}>
                  <TableCell className="font-mono text-sm">{merchant.merchantNumber || '未设置'}</TableCell>
                  <TableCell>{merchant.serviceType}</TableCell>
                  <TableCell>{merchant.businessType}</TableCell>
                  <TableCell className="font-medium">{merchant.name}</TableCell>
                  <TableCell>
                    <div className="relative group flex items-center">
                      <span className="mr-2">{merchant.companyName}</span>
                      <MapPin className="h-4 w-4 text-gray-500 cursor-help" />
                      <div className="absolute bottom-full left-0 mb-2 px-2 py-1 bg-gray-800 text-white text-sm rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-10">
                        位置：{merchant.location || '未设置'}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center space-x-2">
                      <Link href={`/admin/merchants/${merchant._id?.toString()}`}>
                        <Button variant="outline" size="sm" title="查看详情">
                          查看详情
                        </Button>
                      </Link>
                      <Link href={`/admin/merchants/${merchant._id?.toString()}/edit`}>
                        <Button variant="outline" size="sm" title="编辑商户">
                          <Pencil1Icon className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        onClick={() => handleDelete(merchant._id?.toString()!)}
                        className="bg-red-600 hover:bg-red-700 text-white border-red-600 hover:border-red-700"
                        title="删除商户"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}