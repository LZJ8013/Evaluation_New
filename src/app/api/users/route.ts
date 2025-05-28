import { NextRequest, NextResponse } from 'next/server';
import UserModel, { User, UserRegistrationRequest, UserLoginRequest, UserRole } from '@/models/User';
import { generateSalt, hashPassword, verifyPassword, generateToken, getUsersCollection, verifyToken } from '@/lib/auth';

// 获取当前用户信息的辅助函数
async function getCurrentUser(request: NextRequest) {
  // 首先尝试从 Authorization 头获取 token
  const authHeader = request.headers.get('Authorization');
  let token: string | undefined;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else {
    // 如果没有 Authorization 头，尝试从 cookie 获取
    token = request.cookies.get('authToken')?.value;
  }
  
  if (!token) {
    return null;
  }
  
  const user = await verifyToken(token);
  if (!user) {
    return null;
  }
  
  return user;
}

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
    
    // 生成密码盐值和哈希
    const salt = generateSalt();
    const passwordHash = hashPassword(data.password, salt);
    
    // 创建新用户
    const newUser: User = {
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

/**
 * 用户登录API
 * POST /api/users/login
 */
export async function PUT(request: NextRequest) {
  try {
    // 解析请求体
    const data: UserLoginRequest = await request.json();
    
    // 验证必填字段
    if (!data.email || !data.password) {
      return NextResponse.json(
        { error: '邮箱和密码为必填项' },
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
    const user = await usersCollection.findOne({ email: data.email }) as User | null;
    
    // 检查用户是否存在
    if (!user) {
      return NextResponse.json(
        { error: '用户不存在或密码错误' },
        { status: 401 }
      );
    }
    
    // 验证密码
    const isPasswordValid = verifyPassword(data.password, user.passwordHash, user.salt);
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: '用户不存在或密码错误' },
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
    
    // 更新最后登录时间
    await usersCollection.updateOne(
      { _id: user._id },
      { $set: { lastLogin: new Date() } }
    );
    
    // 生成JWT令牌
    const token = generateToken(user);
    
    // 返回用户信息（不包含密码相关字段）
    const { passwordHash: _, salt: __, ...userWithoutPassword } = user;
    
    return NextResponse.json({
      message: '登录成功',
      user: userWithoutPassword,
      token
    });
    
  } catch (error) {
    console.error('用户登录错误:', error);
    return NextResponse.json(
      { error: '登录过程中发生错误', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

/**
 * 获取所有用户API（仅管理员可用）
 * GET /api/users
 */
export async function GET(request: NextRequest) {
  try {
    // 检查系统设置中是否启用了后台用户验证
    const { connectDB } = await import('@/lib/db');
    const SystemSettings = (await import('@/models/SystemSettings')).default;
    
    await connectDB();
    const settings = await SystemSettings.findOne();
    
    // 如果启用了后台用户验证，则需要验证用户权限
    if (settings && settings.enableBackendUserAuth) {
      // 获取当前用户
      const currentUser = await getCurrentUser(request);
      if (!currentUser || !currentUser._id) {
        return NextResponse.json(
          { error: '未授权访问' },
          { status: 401 }
        );
      }
      
      // 检查权限：只有管理员可以查看用户列表
      if (currentUser.role !== 'admin') {
        return NextResponse.json(
          { error: '没有权限查看用户列表' },
          { status: 403 }
        );
      }
    }
    
    // 获取用户集合
    const usersCollection = await getUsersCollection();
    if (!usersCollection) {
      return NextResponse.json(
        { error: '无法连接到用户数据库' },
        { status: 500 }
      );
    }
    
    // 获取所有用户（不包含密码相关字段）
    const users = await usersCollection.find(
      {},
      { projection: { passwordHash: 0, salt: 0 } }
    ).toArray();
    
    return NextResponse.json(users);
    
  } catch (error) {
    console.error('获取用户列表错误:', error);
    return NextResponse.json(
      { error: '获取用户列表过程中发生错误', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}