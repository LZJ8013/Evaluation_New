import { NextRequest, NextResponse } from 'next/server';
// 导入验证令牌函数 - 使用jsonwebtoken直接验证，避免导入服务器端auth模块
import jwt from 'jsonwebtoken';

// 移除Edge Runtime配置，让中间件在Node.js环境中运行

// JWT密钥只从环境变量获取，未配置时校验直接失败（不再使用硬编码默认密钥）
const JWT_SECRET = process.env.NEXTAUTH_SECRET;

/**
 * 检查是否启用登录验证
 * 简化逻辑，默认不启用登录验证
 */
function isLoginAuthEnabled(): boolean {
  // 默认不启用登录验证，可以通过环境变量控制
  return process.env.ENABLE_LOGIN_AUTH === 'true';
}

/**
 * 验证JWT令牌
 * @param token JWT令牌
 * @returns 解码后的令牌数据或null
 */
function verifyToken(token: string): any {
  if (!JWT_SECRET) return null;
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * 身份验证中间件
 * 验证请求中的JWT令牌，但不进行数据库操作
 * 数据库验证将在API路由中进行
 */
export function middleware(request: NextRequest) {
  // 检查是否启用登录验证
  const authEnabled = isLoginAuthEnabled();
  
  // 如果未启用登录验证，直接放行
  if (!authEnabled) {
    return NextResponse.next();
  }
  
  // 对于页面路由，检查cookie中的token
  const token = request.cookies.get('authToken')?.value;
  
  // 如果没有token，重定向到登录页面
  if (!token) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('returnUrl', request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }
  
  // 验证令牌
  const decoded = verifyToken(token);
  if (!decoded) {
    // 清除无效token并重定向到登录页面
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('returnUrl', request.nextUrl.pathname + request.nextUrl.search);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete('authToken');
    return response;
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
 * 中间件配置
 * 只对需要认证的页面路由应用中间件，明确排除API路由
 */
export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|login|register).*)',
  ],
};