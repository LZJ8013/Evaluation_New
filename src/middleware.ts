import { NextRequest, NextResponse } from 'next/server';
// 移除对MongoDB相关模块的导入，避免在Edge Runtime中使用
// 仅使用JWT验证，不进行数据库操作
import { verifyToken } from './lib/auth';

// 指定此中间件在Edge Runtime中运行
export const runtime = 'experimental-edge';

/**
 * 身份验证中间件
 * 验证请求中的JWT令牌，但不进行数据库操作
 * 数据库验证将在API路由中进行
 */
export function middleware(request: NextRequest) {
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
  
  // 将用户ID添加到请求头中，以便API路由可以使用
  const headers = new Headers(request.headers);
  headers.set('X-User-ID', decoded.sub);
  headers.set('X-User-Role', decoded.role);
  
  // 返回带有用户信息的请求
  return NextResponse.next({
    request: {
      headers
    }
  });
}

/**
 * 配置中间件匹配的路径
 */
export const config = {
  matcher: [
    // 只对需要认证的页面路由应用中间件
    '/dashboard/:path*',
    '/profile/:path*',
    '/merchants/:path*',
    // 排除所有API路由、静态资源、登录和注册页面
    // 注意：不要使用否定匹配模式，它可能导致意外匹配API路由
  ],
};