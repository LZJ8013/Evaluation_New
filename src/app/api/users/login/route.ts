import { NextRequest, NextResponse } from 'next/server';
import { UserLoginRequest } from '@/models/user';
import { verifyPassword, generateToken, getUsersCollection, hashPassword, isLegacyPasswordHash } from '@/lib/auth';

// 直接定义API路由配置，确保在Node.js环境中运行
export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

/**
 * 用户登录API
 * POST /api/users/login
 */
export async function POST(request: NextRequest) {
  try {
    // 解析请求体
    const data: UserLoginRequest = await request.json();
    
    // 验证必填字段
    if (!data.email || !data.password) {
      return NextResponse.json(
        { error: '邮箱和密码不能为空' },
        { status: 400 }
      );
    }
    
    // 获取用户集合
    const usersCollection = await getUsersCollection();
    if (!usersCollection) { // Add null check

      return NextResponse.json(
        { error: '无法连接到用户数据库' },
        { status: 500 }
      );
    }
    
    // 查找用户
    const user = await usersCollection.findOne({ email: data.email });
    
    // 检查用户是否存在（统一提示，避免账号枚举）
    if (!user) {
      return NextResponse.json(
        { error: '邮箱或密码错误' },
        { status: 401 }
      );
    }
    
    // 验证密码（同时兼容 bcrypt 与历史 HMAC 哈希）
    const isPasswordValid = await verifyPassword(data.password, user.passwordHash, user.salt);
    
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: '邮箱或密码错误' },
        { status: 401 }
      );
    }
    
    // 检查账户是否激活
    if (!user.isActive) {
      return NextResponse.json(
        { error: '账户已被禁用，请联系管理员' },
        { status: 403 }
      );
    }
    
    // 旧版 HMAC 哈希登录成功后自动升级为 bcrypt
    const updateFields: Record<string, any> = { lastLogin: new Date() };
    if (isLegacyPasswordHash(user.passwordHash)) {
      updateFields.passwordHash = await hashPassword(data.password);
      updateFields.salt = '';
    }
    await usersCollection.updateOne(
      { _id: user._id },
      { $set: updateFields }
    );
    
    // 生成JWT令牌
    const token = generateToken(user);
    // 返回用户信息（不包含密码相关字段）
    const { passwordHash: _, salt: __, ...userWithoutPassword } = user;
    
    // 设置 token 到 cookie
    const response = NextResponse.json({
      message: '登录成功',
      user: userWithoutPassword,
      token
    });
    response.cookies.set('authToken', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7 // 7 天
    });
    return response;
    
  } catch (error) {
    console.error('用户登录错误:', error);
    return NextResponse.json(
      { error: '登录过程中发生错误，请稍后重试' },
      { status: 500 }
    );
  }
}