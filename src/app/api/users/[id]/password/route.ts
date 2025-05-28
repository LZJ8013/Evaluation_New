import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import UserModel from '@/models/User';

/**
 * 修改用户密码
 * PATCH /api/users/[id]/password
 */
export async function PATCH(request: NextRequest) {
  try {
    // 获取URL中的ID参数
    const id = request.nextUrl.pathname.split('/')[3]; // /api/users/[id]/password
    
    // 验证用户ID格式
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: '无效的用户ID格式' },
        { status: 400 }
      );
    }

    // 解析请求体
    const { password } = await request.json();
    
    if (!password) {
      return NextResponse.json(
        { error: '密码不能为空' },
        { status: 400 }
      );
    }
    
    if (password.length < 6) {
      return NextResponse.json(
        { error: '密码长度至少6位' },
        { status: 400 }
      );
    }

    // 连接数据库
    await connectDB();

    // 检查用户是否存在
    const existingUser = await UserModel.findById(id);
    if (!existingUser) {
      return NextResponse.json(
        { error: '用户不存在' },
        { status: 404 }
      );
    }

    // 生成新的密码哈希
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // 更新用户密码
    await UserModel.findByIdAndUpdate(id, {
      passwordHash: hashedPassword,
      updatedAt: new Date()
    });

    return NextResponse.json({
      message: '密码修改成功'
    });

  } catch (error) {
    console.error('修改密码错误:', error);
    return NextResponse.json(
      { error: '修改密码过程中发生错误', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}