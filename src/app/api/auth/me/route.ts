import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import UserModel from '@/models/user';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.NEXTAUTH_SECRET || 'merchant-evaluation-jwt-secret';

export async function GET(request: NextRequest) {
  try {
    // 检查是否启用登录验证
    const isAuthEnabled = process.env.ENABLE_LOGIN_AUTH === 'true';
    
    if (!isAuthEnabled) {
      // 如果登录验证关闭，返回默认管理员用户信息
      return NextResponse.json({
        username: '管理员',
        email: 'admin@example.com',
        role: 'admin'
      });
    }

    // 连接数据库
    await connectDB();

    // 从cookie获取token
    const token = request.cookies.get('authToken')?.value;
    
    if (!token) {
      return NextResponse.json(
        { error: '未登录' },
        { status: 401 }
      );
    }

    // 验证token
    let decoded: any;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (error) {
      return NextResponse.json(
        { error: '登录已过期' },
        { status: 401 }
      );
    }

    // 查找用户
    const user = await UserModel.findById(decoded.sub).select('-passwordHash -salt');
    if (!user) {
      return NextResponse.json(
        { error: '用户不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      username: user.username,
      email: user.email,
      role: user.role
    });

  } catch (error) {
    console.error('获取用户信息失败:', error);
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    );
  }
}