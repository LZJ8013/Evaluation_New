import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongodb';
import UserModel, { User } from '@/models/user';
import { ObjectId } from 'mongodb';

export async function POST(request: NextRequest) {
  try {
    const { token, password } = await request.json();

    if (!token || !password) {
      return NextResponse.json(
        { error: '令牌和密码不能为空' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: '密码长度至少6位' },
        { status: 400 }
      );
    }

    // 验证JWT令牌（密钥只从环境变量读取）
    const resetSecret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;
    if (!resetSecret) {
      console.error('缺少环境变量 JWT_SECRET / NEXTAUTH_SECRET');
      return NextResponse.json(
        { error: '服务配置错误，请联系管理员' },
        { status: 500 }
      );
    }
    let decoded;
    try {
      decoded = jwt.verify(token, resetSecret) as any;
    } catch (error) {
      return NextResponse.json(
        { error: '无效或已过期的重置链接' },
        { status: 400 }
      );
    }

    // 连接数据库
    const { db } = await connectToDatabase();
    const usersCollection = db.collection<User>('users');

    // 查找用户
    const user = await usersCollection.findOne({ _id: new ObjectId(decoded.userId) });
    if (!user) {
      return NextResponse.json(
        { error: '用户不存在' },
        { status: 404 }
      );
    }

    // 验证邮箱是否匹配
    if (user.email !== decoded.email) {
      return NextResponse.json(
        { error: '无效的重置链接' },
        { status: 400 }
      );
    }

    // 加密新密码
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // 更新用户密码
    await usersCollection.updateOne(
      { _id: new ObjectId(decoded.userId) },
      { 
        $set: {
          passwordHash: hashedPassword,
          salt: '',
          updatedAt: new Date(),
        }
      }
    );

    return NextResponse.json(
      { message: '密码重置成功' },
      { status: 200 }
    );
  } catch (error) {
    console.error('重置密码失败:', error);
    return NextResponse.json(
      { error: '重置密码失败，请稍后重试' },
      { status: 500 }
    );
  }
}