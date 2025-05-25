'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { AdminNav } from '@/components/admin-nav';

export default function AdminDashboard() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* 导航栏 */}
      <AdminNav />

      {/* 主要内容 */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">管理后台</h1>
        
        {/* 最常用功能卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Card className="bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader>
              <CardTitle className="text-blue-600">商户管理</CardTitle>
              <CardDescription>管理系统中的所有商户信息</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">添加、编辑、删除商户信息，查看商户详情和评估历史。</p>
            </CardContent>
            <CardFooter>
              <Link href="/admin/merchants" className="w-full">
                <Button className="w-full bg-blue-500 hover:bg-blue-600">进入商户管理</Button>
              </Link>
            </CardFooter>
          </Card>
          
          <Card className="bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader>
              <CardTitle className="text-blue-600">评价管理</CardTitle>
              <CardDescription>管理商户评价记录</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">创建新的评价记录，查看历史评价，生成评价报告。</p>
            </CardContent>
            <CardFooter>
              <Link href="/admin/evaluations" className="w-full">
                <Button className="w-full bg-blue-500 hover:bg-blue-600">进入评价管理</Button>
              </Link>
            </CardFooter>
          </Card>
          
          <Card className="bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader>
              <CardTitle className="text-blue-600">数据大屏</CardTitle>
              <CardDescription>查看系统数据可视化大屏</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">查看商户评估的统计数据、评级分布和趋势分析等可视化信息。</p>
            </CardContent>
            <CardFooter>
              <Link href="/" className="w-full">
                <Button className="w-full bg-blue-500 hover:bg-blue-600">查看数据大屏</Button>
              </Link>
            </CardFooter>
          </Card>
        </div>

        {/* 删除底部的返回按钮 */}
      </div>

      {/* 页脚 */}
      <footer className="bg-white border-t border-gray-200 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-gray-500 text-sm">© 2024 商户评估系统 - 管理后台</p>
        </div>
      </footer>
    </div>
  );
}