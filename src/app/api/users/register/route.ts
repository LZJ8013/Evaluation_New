import { NextRequest, NextResponse } from 'next/server';
import UserModel, { User, UserRegistrationRequest, UserRole } from '@/models/user';
import { generateSalt, hashPassword, generateToken, getUsersCollection } from '@/lib/auth';

// 直接定义API路由配置，确保在Node.js环境中运行
export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

/**
 * 用户注册API
 * POST /api/users/register
 */
export async function POST(request: NextRequest) {
  try {
    // 解析请求体
    const data: UserRegistrationRequest = await request.json();
    
    // 验证必填字段
    if (!data.username || !data.email || !data.password) {
      return NextResponse.json(
        { error: '用户名、邮箱和密码为必填项' },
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
    
    // 检查邮箱是否已存在
    const existingUser = await usersCollection.findOne({ email: data.email });
    if (existingUser) {
      return NextResponse.json(
        { error: '该邮箱已被注册' },
        { status: 409 }
      );
    }
    
    // 检查用户名是否已存在
    const existingUsername = await usersCollection.findOne({ username: data.username });
    if (existingUsername) {
      return NextResponse.json(
        { error: '该用户名已被使用' },
        { status: 409 }
      );
    }
    
    // 生成密码盐值和哈希
    const salt = generateSalt();
    const passwordHash = hashPassword(data.password, salt);
    
    // 创建新用户
    const newUser: User & { _id?: import('mongodb').ObjectId } = {
      username: data.username,
      email: data.email,
      passwordHash,
      salt,
      role: data.role || UserRole.USER,
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
      permissions: []
    };
    
    // 保存用户到数据库
    const result = await usersCollection.insertOne(newUser);

    // 确保_id字段不为undefined
    if (!newUser._id) {
      newUser._id = result.insertedId;
    }

    // 生成JWT令牌
    const token = generateToken(newUser);

    // 返回用户信息（不包含密码相关字段）
    const { passwordHash: _, salt: __, ...userWithoutPassword } = newUser;
    
    return NextResponse.json({
      message: '注册成功',
      user: userWithoutPassword,
      token
    }, { status: 201 });
    
  } catch (error) {
    console.error('用户注册错误:', error);
    return NextResponse.json(
      { error: '注册过程中发生错误', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}