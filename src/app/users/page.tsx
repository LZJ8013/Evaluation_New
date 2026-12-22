'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

/**
 * 用户信息接口
 */
interface User {
  _id: string;
  username: string;
  email: string;
  role: string;
  createdAt: string;
  isActive: boolean;
}

/**
 * 用户管理页面组件
 */
export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);

  // 在客户端加载时获取token
  useEffect(() => {
    const storedToken = localStorage.getItem('authToken');
    setToken(storedToken);

    if (storedToken) {
      fetchUsers(storedToken);
    } else {
      setLoading(false);
    }
  }, []);

  /**
   * 获取用户列表
   * @param authToken 认证令牌
   */
  const fetchUsers = async (authToken: string) => {
    try {
      setLoading(true);
      const response = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '获取用户列表失败');
      }

      const data = await response.json();
      setUsers(data.users);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取用户列表时发生错误');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  /**
   * 格式化日期显示
   * @param dateString 日期字符串
   * @returns 格式化后的日期字符串
   */
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('zh-CN');
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">用户管理</h1>

      {!token ? (
        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-md mb-6">
          <p className="mb-4">您需要登录才能查看用户列表。</p>
          <div className="flex space-x-4">
            <Link href="/login" className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">
              登录
            </Link>
            <Link href="/register" className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600">
              注册
            </Link>
          </div>
        </div>
      ) : loading ? (
        <div className="p-4 bg-gray-100 rounded-md">
          <p>正在加载用户数据...</p>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-600">{error}</p>
        </div>
      ) : (
        <div>
          <div className="mb-4 flex justify-between items-center">
            <h2 className="text-xl">用户列表</h2>
            <Link href="/register" className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600">
              添加用户
            </Link>
          </div>

          {users.length === 0 ? (
            <p className="p-4 bg-gray-50 rounded-md">暂无用户数据</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full bg-white border border-gray-200 rounded-md">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="py-2 px-4 border-b text-left">用户名</th>
                    <th className="py-2 px-4 border-b text-left">邮箱</th>
                    <th className="py-2 px-4 border-b text-left">角色</th>
                    <th className="py-2 px-4 border-b text-left">创建时间</th>
                    <th className="py-2 px-4 border-b text-left">状态</th>
                    <th className="py-2 px-4 border-b text-left">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user._id} className="hover:bg-gray-50">
                      <td className="py-2 px-4 border-b">{user.username}</td>
                      <td className="py-2 px-4 border-b">{user.email}</td>
                      <td className="py-2 px-4 border-b">
                        <span className={`px-2 py-1 rounded text-xs ${user.role === 'admin' ? 'bg-red-100 text-red-800' : user.role === 'manager' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="py-2 px-4 border-b">{formatDate(user.createdAt)}</td>
                      <td className="py-2 px-4 border-b">
                        <span className={`px-2 py-1 rounded text-xs ${user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {user.isActive ? '激活' : '禁用'}
                        </span>
                      </td>
                      <td className="py-2 px-4 border-b">
                        <Link href={`/admin/users/${user._id}/edit`} className="text-blue-500 hover:underline mr-2">
                          管理
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 p-4 bg-gray-50 rounded-md">
        <h2 className="text-lg font-semibold mb-2">用户管理系统说明</h2>
        <p className="mb-2">本系统提供以下功能：</p>
        <ul className="list-disc list-inside space-y-1 ml-4">
          <li>用户注册与登录</li>
          <li>用户信息管理</li>
          <li>基于角色的权限控制</li>
          <li>管理员可管理所有用户</li>
        </ul>
        <p className="mt-4 text-sm text-gray-600">API端点：</p>
        <ul className="list-disc list-inside space-y-1 ml-4 text-sm text-gray-600">
          <li>/api/users/register - 用户注册</li>
          <li>/api/users/login - 用户登录</li>
          <li>/api/users - 获取用户列表（需要管理员权限）</li>
          <li>/api/users/[id] - 获取、更新或删除特定用户</li>
        </ul>
      </div>
    </div>
  );
}