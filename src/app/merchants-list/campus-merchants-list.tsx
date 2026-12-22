'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Merchant } from '@/models/merchant';
import { MagnifyingGlassIcon, PersonIcon as PhoneIcon } from '@radix-ui/react-icons';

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
  const [searchTerm, setSearchTerm] = useState('');
  const [searchField, setSearchField] = useState('name');
  // current=实时现状；year-semester=历史学期快照（只读查看）
  const [selectedPeriod, setSelectedPeriod] = useState('current');

  useEffect(() => {
    /**
     * 获取商户列表数据
     * 从API获取所有商户信息并更新状态
     */
    async function fetchMerchants() {
      try {
        setLoading(true);
        // 获取商户列表：current 实时现状；指定学期时读取历史快照
        const url =
          selectedPeriod === 'current'
            ? '/api/merchants'
            : `/api/merchants?year=${selectedPeriod.split('-')[0]}&semester=${selectedPeriod.split('-')[1]}`;
        const response = await fetch(url);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('获取商户列表失败 - 响应不正常:', response.status, errorText);
          throw new Error(`获取商户列表失败: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        // 成功获取商户列表
        setMerchants(data.data || []);
      } catch (err) {
        console.error('获取商户列表失败 - 捕获到错误:', err);
        setError(err instanceof Error ? err.message : '未知错误');
      } finally {
        setLoading(false);
        // 获取商户列表完成
      }
    }
    
    fetchMerchants();
  }, [selectedPeriod]);

  // 使用useMemo优化过滤逻辑，减少重复计算
  const filteredMerchants = useMemo(() => {
    return merchants.filter(merchant => {
      // 首先按服务类别过滤
      const typeMatch = activeTab === 'all' || merchant.primaryCategory === activeTab;
      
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
        case 'businessScope':
        fieldMatch = merchant.businessScope.toLowerCase().includes(searchValue);
          break;
        case 'location':
          fieldMatch = merchant.location.toLowerCase().includes(searchValue);
          break;
        default:
          fieldMatch = false;
      }
      
      return typeMatch && fieldMatch;
    });
  }, [merchants, activeTab, searchTerm, searchField]);

  // 使用useMemo优化一级分类计算
  const primaryCategories = useMemo(() => {
    return [...new Set(merchants.map(merchant => merchant.primaryCategory))];
  }, [merchants]);

  // 使用useCallback优化状态处理函数
  const getStatusColor = useCallback((status: string) => {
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
  }, []);

  const getStatusText = useCallback((status: string) => {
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
  }, []);

  // 优化搜索清除函数
  const handleClearSearch = useCallback(() => {
    setSearchTerm('');
  }, []);

  // 优化搜索输入处理
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  }, []);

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
            <SelectItem value="businessScope">经营项目</SelectItem>
            <SelectItem value="location">位置</SelectItem>
          </SelectContent>
        </Select>
        <Input
          placeholder={`请输入${searchField === 'name' ? '商户名称' : searchField === 'businessScope' ? '经营项目' : '位置'}...`}
          value={searchTerm}
          onChange={handleSearchChange}
          className="flex-1 max-w-md"
        />
        {searchTerm && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleClearSearch}
          >
            清除
          </Button>
        )}
        <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="选择视图" />
          </SelectTrigger>
          <SelectContent className="bg-white border border-gray-200 shadow-lg">
            <SelectItem value="current">实时现状（最新）</SelectItem>
            <SelectItem value="2025-spring">2025 春季快照</SelectItem>
            <SelectItem value="2025-autumn">2025 秋季快照</SelectItem>
            <SelectItem value="2026-spring">2026 春季快照</SelectItem>
            <SelectItem value="2026-autumn">2026 秋季快照</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {selectedPeriod !== 'current' && (
        <div className="mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2">
          正在查看 {selectedPeriod.split('-')[0]} 年{selectedPeriod.split('-')[1] === 'autumn' ? '秋' : '春'}季历史商户快照（只读），实时现状请切回“实时现状”。
        </div>
      )}
      
      <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="mb-6">
        <TabsList className="mb-4">
          <TabsTrigger value="all">全部</TabsTrigger>
          {primaryCategories.map(type => (
            <TabsTrigger key={type} value={type}>{type}</TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={activeTab} className="mt-0">
          {loading ? (
            <div className="text-center py-10">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
              <p className="mt-2">加载中...</p>
            </div>
          ) : error ? (
            <div className="text-center py-10 text-red-500">{error}</div>
          ) : filteredMerchants.length === 0 ? (
            <div className="text-center py-10">没有找到商户</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMerchants.map((merchant) => (
                <Card key={merchant._id?.toString()} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">{merchant.name}</CardTitle>
                    <CardDescription className="text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(merchant.status)}`}>
                        {getStatusText(merchant.status)}
                      </span>
                      <span className="ml-2">{merchant.primaryCategory}</span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pb-3">
                    <div className="space-y-2">
                      <div className="text-sm text-gray-600">
                        <strong>经营项目：</strong>{merchant.businessScope}
                      </div>
                      <div className="text-sm text-gray-600">
                        <strong>位置：</strong>{merchant.location}
                      </div>
                      <div className="text-sm text-gray-600">
                        <strong>营业时间：</strong>{merchant.businessHours}
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-between items-end pt-3">
                    <Link href={`/merchants-list/${merchant._id?.toString()}`}>
                      <Button variant="outline" size="sm">查看详情</Button>
                    </Link>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => window.open(`tel:${merchant.phone}`, '_self')}
                      className="flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white border-red-600 hover:border-red-700"
                    >
                      <PhoneIcon className="h-4 w-4" />
                      <span>{merchant.phone}</span>
                    </Button>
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