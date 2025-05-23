'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export default function AdminDashboard() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* 导航栏 */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <span className="text-blue-600 text-xl font-bold">商户评估系统</span>
              </div>
               <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                <Link href="/admin/merchants" className="border-transparent text-gray-500 hover:border-blue-500 hover:text-blue-600 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                  商户管理
                </Link>
                <Link href="/evaluations" className="border-transparent text-gray-500 hover:border-blue-500 hover:text-blue-600 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                  评估管理
                </Link>
                <Link href="/issues" className="border-transparent text-gray-500 hover:border-blue-500 hover:text-blue-600 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                  问题跟踪
                </Link>
                <Link href="/complaints" className="border-transparent text-gray-500 hover:border-blue-500 hover:text-blue-600 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                  投诉管理
                </Link>
                <Link href="/users" className="border-transparent text-gray-500 hover:border-blue-500 hover:text-blue-600 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                  用户管理
                </Link>
                <Link href="/" className="border-transparent text-gray-500 hover:border-blue-500 hover:text-blue-600 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                  数据大屏
                </Link>
                <Link href="/api/check-db" className="border-transparent text-gray-500 hover:border-blue-500 hover:text-blue-600 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                  数据库检查
                </Link>
              </div>
            </div>
            <div className="hidden sm:ml-6 sm:flex sm:items-center">
              <Link href="/">
                <Button variant="outline" className="mr-2 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-arrow-left">
                    <line x1="19" y1="12" x2="5" y2="12"></line>
                    <polyline points="12 19 5 12 12 5"></polyline>
                  </svg>
                  返回数据大屏
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" className="mr-2">登录</Button>
              </Link>
              <Link href="/register">
                <Button>注册</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* 主要内容 */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">管理后台</h1>
        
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
              <CardTitle className="text-blue-600">评估管理</CardTitle>
              <CardDescription>管理商户评估记录</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">创建新的评估记录，查看历史评估，生成评估报告。</p>
            </CardContent>
            <CardFooter>
              <Link href="/evaluations" className="w-full">
                <Button className="w-full bg-blue-500 hover:bg-blue-600">进入评估管理</Button>
              </Link>
            </CardFooter>
          </Card>
          
          <Card className="bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader>
              <CardTitle className="text-blue-600">问题跟踪</CardTitle>
              <CardDescription>管理商户问题和整改情况</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">记录检查中发现的问题，跟踪整改进度，验证问题解决情况。</p>
            </CardContent>
            <CardFooter>
              <Link href="/issues" className="w-full">
                <Button className="w-full bg-blue-500 hover:bg-blue-600">进入问题跟踪</Button>
              </Link>
            </CardFooter>
          </Card>
          
          <Card className="bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader>
              <CardTitle className="text-blue-600">投诉管理</CardTitle>
              <CardDescription>管理客户投诉记录</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">记录客户投诉，跟踪投诉处理进度，记录解决方案和满意度。</p>
            </CardContent>
            <CardFooter>
              <Link href="/complaints" className="w-full">
                <Button className="w-full bg-blue-500 hover:bg-blue-600">进入投诉管理</Button>
              </Link>
            </CardFooter>
          </Card>
          
          <Card className="bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader>
              <CardTitle className="text-blue-600">用户管理</CardTitle>
              <CardDescription>管理系统用户和权限</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">添加、编辑、删除用户，设置用户角色和权限。</p>
            </CardContent>
            <CardFooter>
              <Link href="/users" className="w-full">
                <Button className="w-full bg-blue-500 hover:bg-blue-600">进入用户管理</Button>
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

        {/* 添加系统设置卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Card className="bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader>
              <CardTitle className="text-blue-600">系统设置</CardTitle>
              <CardDescription>管理系统参数和评价规则</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">设置系统参数，管理评价规则公式，配置系统行为。</p>
            </CardContent>
            <CardFooter>
              <Link href="/settings" className="w-full">
                <Button className="w-full bg-blue-500 hover:bg-blue-600">进入系统设置</Button>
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