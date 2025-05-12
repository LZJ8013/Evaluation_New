import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, getUsersCollection } from './lib/auth';
import { ObjectId } from 'mongodb';

/**
 * 身份验证中间件
 * 验证请求中的JWT令牌并添加用户信息到请求中
 */
export async function authMiddleware(request: NextRequest) {
  // 获取Authorization头
  const authHeader = request.headers.get('Authorization');
  
  // 如果没有Authorization头或不是Bearer令牌，返回未授权错误
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json(
      { error: '未授权访问' },
      { status: 401 }
    );
  }
  
  // 提取令牌
  const token = authHeader.split(' ')[1];
  
  // 验证令牌
  const decoded = verifyToken(token);
  if (!decoded) {
    return NextResponse.json(
      { error: '无效或过期的令牌' },
      { status: 401 }
    );
  }
  
  try {
    // 获取用户集合
    const usersCollection = await getUsersCollection();
    
    // 查找用户
    const user = await usersCollection.findOne({ _id: new ObjectId(decoded.sub) });
    
    // 如果用户不存在或已被禁用
    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: '用户不存在或已被禁用' },
        { status: 403 }
      );
    }
    
    // 将用户信息添加到请求中
    // 注意：在Next.js App Router中，我们不能直接修改请求对象
    // 这里我们可以使用NextResponse.next()并添加自定义头部
    // 在实际路由处理程序中，我们需要再次验证令牌并获取用户信息
    
    // 返回下一个响应
    return NextResponse.next();
    
  } catch (error) {
    console.error('身份验证错误:', error);
    return NextResponse.json(
      { error: '身份验证过程中发生错误' },
      { status: 500 }
    );
  }
}

/**
 * 配置中间件匹配的路径
 */
export const config = {
  matcher: [
    // 需要身份验证的API路径
    '/api/users/:path*',
    '/api/merchants/:path*',
    // 排除登录和注册API
    '/((?!api/users/login|api/users/register).*)',
  ],
};