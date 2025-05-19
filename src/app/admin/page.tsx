'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export default function AdminDashboard() {
  return (
    <main className="flex min-h-screen flex-col items-center p-8">
      <div className="w-full max-w-6xl">
        <h1 className="text-3xl font-bold mb-8">商户评估系统管理后台</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>商户管理</CardTitle>
              <CardDescription>管理系统中的所有商户信息</CardDescription>
            </CardHeader>
            <CardContent>
              <p>添加、编辑、删除商户信息，查看商户详情和评估历史。</p>
            </CardContent>
            <CardFooter>
              <Link href="/merchants" className="w-full">
                <Button className="w-full">进入商户管理</Button>
              </Link>
            </CardFooter>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>评估管理</CardTitle>
              <CardDescription>管理商户评估记录</CardDescription>
            </CardHeader>
            <CardContent>
              <p>创建新的评估记录，查看历史评估，生成评估报告。</p>
            </CardContent>
            <CardFooter>
              <Link href="/evaluations" className="w-full">
                <Button className="w-full">进入评估管理</Button>
              </Link>
            </CardFooter>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>问题跟踪</CardTitle>
              <CardDescription>管理商户问题和整改情况</CardDescription>
            </CardHeader>
            <CardContent>
              <p>记录检查中发现的问题，跟踪整改进度，验证问题解决情况。</p>
            </CardContent>
            <CardFooter>
              <Link href="/issues" className="w-full">
                <Button className="w-full">进入问题跟踪</Button>
              </Link>
            </CardFooter>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>投诉管理</CardTitle>
              <CardDescription>管理客户投诉记录</CardDescription>
            </CardHeader>
            <CardContent>
              <p>记录客户投诉，跟踪投诉处理进度，记录解决方案和满意度。</p>
            </CardContent>
            <CardFooter>
              <Link href="/complaints" className="w-full">
                <Button className="w-full">进入投诉管理</Button>
              </Link>
            </CardFooter>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>用户管理</CardTitle>
              <CardDescription>管理系统用户和权限</CardDescription>
            </CardHeader>
            <CardContent>
              <p>添加、编辑、删除用户，设置用户角色和权限。</p>
            </CardContent>
            <CardFooter>
              <Link href="/users" className="w-full">
                <Button className="w-full">进入用户管理</Button>
              </Link>
            </CardFooter>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>数据大屏</CardTitle>
              <CardDescription>查看系统数据可视化大屏</CardDescription>
            </CardHeader>
            <CardContent>
              <p>查看商户评估的统计数据、评级分布和趋势分析等可视化信息。</p>
            </CardContent>
            <CardFooter>
              <Link href="/" className="w-full">
                <Button className="w-full">查看数据大屏</Button>
              </Link>
            </CardFooter>
          </Card>
        </div>
        
        <div className="flex justify-end">
          <Link href="/">
            <Button variant="outline">返回数据大屏</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}