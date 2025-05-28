'use client';

import { useState, FormEvent, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

/**
 * 登录表单组件
 */
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  
  // 获取返回URL，如果为空或为'/'，则默认为'/admin'
  const returnUrl = searchParams.get('returnUrl');
  const finalReturnUrl = returnUrl && returnUrl !== '/' ? returnUrl : '/admin';

  /**
   * 处理登录表单提交
   * @param e 表单事件
   */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // 验证表单
      if (!email || !password) {
        throw new Error('请填写所有必填字段');
      }

      // 发送登录请求
      const response = await fetch('/api/users/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '登录失败');
      }

      // 触发自定义事件通知用户状态更新
      window.dispatchEvent(new Event('userLogin'));

      // 登录成功，重定向到原始页面或/admin
      router.push(finalReturnUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录过程中发生错误');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-md">
      <h1 className="text-2xl font-bold mb-6 text-center">用户登录</h1>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-600">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md">
        <div className="mb-4">
          <label htmlFor="email" className="block text-gray-700 mb-2">邮箱</label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="请输入邮箱"
            required
          />
        </div>

        <div className="mb-6">
          <label htmlFor="password" className="block text-gray-700 mb-2">密码</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="请输入密码"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-2 px-4 rounded-md text-white font-medium ${loading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600'}`}
        >
          {loading ? '登录中...' : '登录'}
        </button>

        <div className="mt-4 text-center text-gray-600">
          <Link href="/forgot-password" className="text-blue-500 hover:underline">
            忘记密码？
          </Link>
        </div>

        <div className="mt-4 text-center text-gray-600">
          还没有账号？
          <Link href="/register" className="text-blue-500 hover:underline ml-1">
            立即注册
          </Link>
        </div>
      </form>
    </div>
  );
}

/**
 * 登录页面组件
 */
export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto px-4 py-8 max-w-md">
        <div className="text-center">加载中...</div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}