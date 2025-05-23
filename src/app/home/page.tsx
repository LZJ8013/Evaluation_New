import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <h1 className="text-4xl font-bold mb-8">校园商户管理系统</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl w-full">
        <Card>
          <CardHeader>
            <CardTitle>商户列表</CardTitle>
            <CardDescription>查看所有校园商户信息</CardDescription>
          </CardHeader>
          <CardContent>
            <p>浏览校园内所有商户的详细信息，包括服务类别、位置、营业时间等。</p>
          </CardContent>
          <CardFooter>
            <Link href="/merchants-list">
              <Button>查看校园商户列表</Button>
            </Link>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>添加商户</CardTitle>
            <CardDescription>添加新的校园商户</CardDescription>
          </CardHeader>
          <CardContent>
            <p>添加新的校园商户信息，包括基本信息、位置、营业时间等详细资料。</p>
          </CardContent>
          <CardFooter>
            <Link href="/merchants-list/new">
              <Button>添加新商户</Button>
            </Link>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>数据大屏</CardTitle>
            <CardDescription>查看商户评估数据大屏</CardDescription>
          </CardHeader>
          <CardContent>
            <p>查看商户评估的统计数据、评级分布和趋势分析等可视化信息。</p>
          </CardContent>
          <CardFooter>
            <Link href="/">
              <Button>查看数据大屏</Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}