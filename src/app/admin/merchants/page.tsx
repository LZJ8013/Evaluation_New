'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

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
import { PlusIcon, UploadIcon, ArrowLeftIcon, MagnifyingGlassIcon, Pencil1Icon, TrashIcon, DownloadIcon, ChevronUpIcon, ChevronDownIcon } from '@radix-ui/react-icons';
import { MapPin } from 'lucide-react';
import AdminNav from '@/components/admin-nav';
import { getPrimaryCategories, getSecondaryCategoriesByPrimary } from '@/lib/categories';

// 排序类型定义
type SortField = 'merchantNumber' | 'primaryCategory' | 'secondaryCategory' | 'foodInvolvement' | 'businessScope' | 'name' | 'companyName';
type SortOrder = 'asc' | 'desc';

export default function AdminMerchantsPage() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [searchField, setSearchField] = useState('name');
  const [selectedPrimaryCategory, setSelectedPrimaryCategory] = useState<string>('all');
  const [selectedSecondaryCategory, setSelectedSecondaryCategory] = useState<string>('all');
  
  // 排序状态
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  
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

  // 导出CSV功能
  const handleExportCSV = () => {
    try {
      // CSV表头
      const headers = [
        '商户编号',
        '一级分类',
        '二级分类',
        '涉及食品',
        '经营项目',
        '商户名称',
        '简称',
        '位置',
        '营业时间',
        '面积',
        '单位名称',
        '许可证',
        '归属部门',
        '联系电话',
        '评分',
        '状态',
        '备注',
        '创建时间',
        '更新时间'
      ];
      
      // 转换数据
      const csvData = filteredMerchants.map(merchant => [
        merchant.merchantNumber || '',
        merchant.primaryCategory || '',
        merchant.secondaryCategory || '',
        merchant.foodInvolvement || '',
        merchant.businessScope || '',
        merchant.name || '',
        merchant.shortName || '',
        merchant.location || '',
        merchant.businessHours || '',
        merchant.area || '',
        merchant.companyName || '',
        merchant.license || '',
        merchant.department || '',
        merchant.phone || '',
        merchant.rating || '',
        merchant.status || '',
        merchant.notes || '',
        merchant.createdAt || '',
        merchant.updatedAt || ''
      ]);
      
      // 组合CSV内容
      const csvContent = [headers, ...csvData]
        .map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
        .join('\n');
      
      // 添加BOM以支持中文
      const BOM = '\uFEFF';
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
      
      // 创建下载链接
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `商户数据_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
    } catch (error) {
      console.error('导出CSV失败:', error);
      alert('导出CSV失败，请重试');
    }
  };

  // 导出CSV功能
  const handleExportCsv = () => {
    try {
      // CSV表头
      const headers = [
        '商户编号',
        '一级分类',
        '二级分类',
        '涉及食品',
        '经营项目',
        '商户名称',
        '简称',
        '位置',
        '营业时间',
        '面积',
        '单位名称',
        '许可证',
        '归属部门',
        '联系电话',
        '评分',
        '状态',
        '备注',
        '创建时间',
        '更新时间'
      ];
      
      // 转换数据
      const csvData = filteredMerchants.map(merchant => [
        merchant.merchantNumber || '',
        merchant.primaryCategory || '',
        merchant.secondaryCategory || '',
        merchant.foodInvolvement || '',
        merchant.businessScope || '',
        merchant.name || '',
        merchant.shortName || '',
        merchant.location || '',
        merchant.businessHours || '',
        merchant.area || '',
        merchant.companyName || '',
        merchant.license || '',
        merchant.department || '',
        merchant.phone || '',
        merchant.rating || '',
        merchant.status || '',
        merchant.notes || '',
        merchant.createdAt || '',
        merchant.updatedAt || ''
      ]);
      
      // 组合CSV内容
      const csvContent = [headers, ...csvData]
        .map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
        .join('\n');
      
      // 添加BOM以支持中文
      const BOM = '\uFEFF';
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
      
      // 创建下载链接
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `商户数据_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
    } catch (error) {
      console.error('导出CSV失败:', error);
      alert('导出CSV失败，请重试');
    }
  };

  // 处理排序点击
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // 如果点击的是当前排序字段，切换排序顺序
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      // 如果点击的是新字段，设置为升序
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // 排序函数
  const sortMerchants = (merchants: Merchant[]) => {
    if (!sortField) return merchants;
    
    return [...merchants].sort((a, b) => {
      let aValue: string | number = '';
      let bValue: string | number = '';
      
      switch (sortField) {
        case 'merchantNumber':
          aValue = a.merchantNumber || '';
          bValue = b.merchantNumber || '';
          break;
        case 'primaryCategory':
          aValue = a.primaryCategory || '';
          bValue = b.primaryCategory || '';
          break;
        case 'secondaryCategory':
          aValue = a.secondaryCategory || '';
          bValue = b.secondaryCategory || '';
          break;
        case 'foodInvolvement':
          aValue = a.foodInvolvement || '';
          bValue = b.foodInvolvement || '';
          break;
        case 'businessScope':
          aValue = a.businessScope || '';
          bValue = b.businessScope || '';
          break;
        case 'name':
          aValue = a.name || '';
          bValue = b.name || '';
          break;
        case 'companyName':
          aValue = a.companyName || '';
          bValue = b.companyName || '';
          break;
        default:
          return 0;
      }
      
      // 字符串比较
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const comparison = aValue.localeCompare(bValue, 'zh-CN');
        return sortOrder === 'asc' ? comparison : -comparison;
      }
      
      // 数字比较
      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  };

  // 按分类和搜索条件过滤商户，然后排序
  const filteredMerchants = sortMerchants(merchants.filter(merchant => {
    // 按一级分类过滤
    const primaryCategoryMatch = selectedPrimaryCategory === 'all' || merchant.primaryCategory === selectedPrimaryCategory;
    
    // 按二级分类过滤
    const secondaryCategoryMatch = selectedSecondaryCategory === 'all' || merchant.secondaryCategory === selectedSecondaryCategory;
    
    // 按搜索条件过滤
    let searchMatch = true;
    if (searchTerm.trim()) {
      const searchValue = searchTerm.toLowerCase();
      
      switch (searchField) {
        case 'name':
          searchMatch = merchant.name.toLowerCase().includes(searchValue);
          break;

        case 'phone':
          searchMatch = merchant.phone.toLowerCase().includes(searchValue);
          break;
        case 'location':
          searchMatch = merchant.location.toLowerCase().includes(searchValue);
          break;
        case 'companyName':
          searchMatch = merchant.companyName.toLowerCase().includes(searchValue);
          break;
        case 'businessScope':
          searchMatch = merchant.businessScope.toLowerCase().includes(searchValue);
          break;
        default:
          searchMatch = false;
      }
    }
    
    return primaryCategoryMatch && secondaryCategoryMatch && searchMatch;
  }));

  // 获取可用的二级分类
  const availableSecondaryCategories = selectedPrimaryCategory === 'all' 
    ? [] 
    : getSecondaryCategoriesByPrimary(selectedPrimaryCategory);
  
  // 当一级分类改变时，重置二级分类
  useEffect(() => {
    setSelectedSecondaryCategory('all');
  }, [selectedPrimaryCategory]);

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
            <Button 
              variant="outline" 
              onClick={handleExportCsv}
              disabled={loading || filteredMerchants.length === 0}
            >
              <DownloadIcon className="mr-2 h-4 w-4" />
              导出CSV
            </Button>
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

      {/* 分类筛选和搜索功能 - 整合为一行 */}
      <div className="flex items-center space-x-4 mb-6 p-4 bg-white rounded-lg shadow-sm">
        {/* 分类筛选 */}
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700">分类：</span>
          <Select value={selectedPrimaryCategory} onValueChange={setSelectedPrimaryCategory}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="一级分类" />
            </SelectTrigger>
            <SelectContent className="bg-white border border-gray-200 shadow-lg">
              <SelectItem value="all">全部</SelectItem>
              {getPrimaryCategories().map(category => (
                <SelectItem key={category} value={category}>{category}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select 
            value={selectedSecondaryCategory} 
            onValueChange={setSelectedSecondaryCategory}
            disabled={selectedPrimaryCategory === 'all'}
          >
            <SelectTrigger className="w-32">
              <SelectValue placeholder="二级分类" />
            </SelectTrigger>
            <SelectContent className="bg-white border border-gray-200 shadow-lg">
              <SelectItem value="all">全部</SelectItem>
              {availableSecondaryCategories.map(category => (
                <SelectItem key={category} value={category}>{category}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        {/* 分隔线 */}
        <div className="h-6 w-px bg-gray-300"></div>
        
        {/* 搜索功能 */}
        <div className="flex items-center space-x-2">
          <MagnifyingGlassIcon className="h-4 w-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">搜索：</span>
          <Select value={searchField} onValueChange={setSearchField}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="搜索字段" />
            </SelectTrigger>
            <SelectContent className="bg-white border border-gray-200 shadow-lg">
              <SelectItem value="name">商户名称</SelectItem>
              <SelectItem value="merchantNumber">商户编号</SelectItem>
              <SelectItem value="phone">联系电话</SelectItem>
              <SelectItem value="location">位置</SelectItem>
              <SelectItem value="companyName">单位名称</SelectItem>
              <SelectItem value="businessScope">经营项目</SelectItem>
            </SelectContent>
          </Select>
          <Input
            placeholder={`请输入${searchField === 'name' ? '商户名称' : searchField === 'merchantNumber' ? '商户编号' : searchField === 'phone' ? '联系电话' : searchField === 'location' ? '位置' : searchField === 'companyName' ? '单位名称' : searchField === 'businessScope' ? '经营项目' : ''}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 min-w-48"
          />
        </div>
        
        {/* 清除按钮 */}
        {(selectedPrimaryCategory !== 'all' || selectedSecondaryCategory !== 'all' || searchTerm) && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedPrimaryCategory('all');
              setSelectedSecondaryCategory('all');
              setSearchTerm('');
            }}
          >
            清除全部
          </Button>
        )}
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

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
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('merchantNumber')}
                >
                  <div className="flex items-center space-x-1">
                    <span>商户编号</span>
                    {sortField === 'merchantNumber' && (
                      sortOrder === 'asc' ? 
                        <ChevronUpIcon className="h-4 w-4" /> : 
                        <ChevronDownIcon className="h-4 w-4" />
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('primaryCategory')}
                >
                  <div className="flex items-center space-x-1">
                    <span>一级分类</span>
                    {sortField === 'primaryCategory' && (
                      sortOrder === 'asc' ? 
                        <ChevronUpIcon className="h-4 w-4" /> : 
                        <ChevronDownIcon className="h-4 w-4" />
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('secondaryCategory')}
                >
                  <div className="flex items-center space-x-1">
                    <span>二级分类</span>
                    {sortField === 'secondaryCategory' && (
                      sortOrder === 'asc' ? 
                        <ChevronUpIcon className="h-4 w-4" /> : 
                        <ChevronDownIcon className="h-4 w-4" />
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('foodInvolvement')}
                >
                  <div className="flex items-center space-x-1">
                    <span>涉及食品</span>
                    {sortField === 'foodInvolvement' && (
                      sortOrder === 'asc' ? 
                        <ChevronUpIcon className="h-4 w-4" /> : 
                        <ChevronDownIcon className="h-4 w-4" />
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('businessScope')}
                >
                  <div className="flex items-center space-x-1">
                    <span>经营项目</span>
                    {sortField === 'businessScope' && (
                      sortOrder === 'asc' ? 
                        <ChevronUpIcon className="h-4 w-4" /> : 
                        <ChevronDownIcon className="h-4 w-4" />
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center space-x-1">
                    <span>商户名称</span>
                    {sortField === 'name' && (
                      sortOrder === 'asc' ? 
                        <ChevronUpIcon className="h-4 w-4" /> : 
                        <ChevronDownIcon className="h-4 w-4" />
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('companyName')}
                >
                  <div className="flex items-center space-x-1">
                    <span>单位名称</span>
                    {sortField === 'companyName' && (
                      sortOrder === 'asc' ? 
                        <ChevronUpIcon className="h-4 w-4" /> : 
                        <ChevronDownIcon className="h-4 w-4" />
                    )}
                  </div>
                </TableHead>
                <TableHead className="text-center">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMerchants.map((merchant) => (
                <TableRow key={merchant._id?.toString()}>
                  <TableCell className="font-mono text-sm">{merchant.merchantNumber || '未设置'}</TableCell>
                  <TableCell>{merchant.primaryCategory}</TableCell>
                  <TableCell>{merchant.secondaryCategory || '未分类'}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      merchant.foodInvolvement === '是' ? 'bg-green-100 text-green-800' :
                      merchant.foodInvolvement === '否' ? 'bg-gray-100 text-gray-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {merchant.foodInvolvement || '未设置'}
                    </span>
                  </TableCell>
                  <TableCell>{merchant.businessScope}</TableCell>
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