'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import AdminNav from '@/components/admin-nav';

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
              <CardTitle className="text-green-600">进行中的评价批次</CardTitle>
              <CardDescription>查看当前正在进行的评价批次</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">快速查看和管理当前活跃的评价批次，监控评价进度。</p>
            </CardContent>
            <CardFooter>
              <Link href="/admin/evaluations" className="w-full">
                <Button className="w-full bg-green-500 hover:bg-green-600">查看评价批次</Button>
              </Link>
            </CardFooter>
          </Card>

          <Card className="bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader>
              <CardTitle className="text-blue-600">基本情况录入</CardTitle>
              <CardDescription>按评价批次录入商户基本评价信息</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                录入需先选择进行中的评价批次，已结束或已归档的历史批次只读。
              </p>
            </CardContent>
            <CardFooter>
              <Link href="/admin/evaluations" className="w-full">
                <Button className="w-full bg-blue-500 hover:bg-blue-600">选择批次并录入</Button>
              </Link>
            </CardFooter>
          </Card>

          <Card className="bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader>
              <CardTitle className="text-purple-600">专项分数录入</CardTitle>
              <CardDescription>录入加分扣分项目</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">管理商户的专项加分和扣分项目，调整最终评价分数。</p>
            </CardContent>
            <CardFooter>
              <Link href="/admin/evaluations/special-scores" className="w-full">
                <Button className="w-full bg-purple-500 hover:bg-purple-600">录入专项分数</Button>
              </Link>
            </CardFooter>
          </Card>

          <Card className="bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader>
              <CardTitle className="text-orange-600">商户管理</CardTitle>
              <CardDescription>管理系统中的所有商户信息</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">添加、编辑、删除商户信息，查看商户详情和评估历史。</p>
            </CardContent>
            <CardFooter>
              <Link href="/admin/merchants" className="w-full">
                <Button className="w-full bg-orange-500 hover:bg-orange-600">进入商户管理</Button>
              </Link>
            </CardFooter>
          </Card>
          
          <Card className="bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader>
              <CardTitle className="text-indigo-600">评价管理</CardTitle>
              <CardDescription>管理商户评价记录</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">创建新的评价记录，查看历史评价，生成评价报告。</p>
            </CardContent>
            <CardFooter>
              <Link href="/admin/evaluations" className="w-full">
                <Button className="w-full bg-indigo-500 hover:bg-indigo-600">进入评价管理</Button>
              </Link>
            </CardFooter>
          </Card>

          <Card className="bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
            <CardHeader>
              <CardTitle className="text-teal-600">系统设置</CardTitle>
              <CardDescription>配置系统参数和规则</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">管理评分公式、扣分规则、系统配置等。</p>
            </CardContent>
            <CardFooter>
              <Link href="/admin/settings" className="w-full">
                <Button className="w-full bg-teal-500 hover:bg-teal-600">系统设置</Button>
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