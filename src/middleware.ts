import { NextRequest, NextResponse } from 'next/server';
// 导入验证令牌函数 - 使用jsonwebtoken直接验证，避免导入服务器端auth模块
import jwt from 'jsonwebtoken';

// 移除Edge Runtime配置，让中间件在Node.js环境中运行

// JWT密钥，实际应用中应从环境变量获取
const JWT_SECRET = process.env.JWT_SECRET || 'merchant-evaluation-jwt-secret';

/**
 * 验证JWT令牌
 * @param token JWT令牌
 * @returns 解码后的令牌数据或null
 */
function verifyToken(token: string): any {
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
 * 中间件配置
 * 只对需要认证的页面路由应用中间件
 */
export const config = {
  matcher: [
    // 暂时注释掉所有路径，不进行认证保护
    // '/', // 添加根路径以保护数据大屏
    // '/dashboard/:path*',
    // '/profile/:path*',
    // 移除/merchants/:path*，使其可以公开访问
    // 排除所有API路由、静态资源、登录和注册页面
    // 注意：不要使用否定匹配模式，它可能导致意外匹配API路由
  ],
};