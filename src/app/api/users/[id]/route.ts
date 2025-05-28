import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getUsersCollection, hasPermission, verifyToken } from '@/lib/auth';
import UserModel, { UserRole } from '@/models/user';

// 直接定义API路由配置，确保在Node.js环境中运行
export const runtime = 'nodejs';
export const preferredRegion = 'auto';
export const dynamic = 'force-dynamic';

/**
 * 获取当前用户的信息和权限
 * @param request 请求对象
 * @returns 用户信息或错误
 */
/**
 * 获取当前用户信息
 */
async function getCurrentUser(request: NextRequest) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  
  const token = authHeader.split(' ')[1];
  const user = await verifyToken(token);
  if (!user) {
    return null;
  }
  
  return user;
}

/**
 * 获取单个用户信息
 * GET /api/users/[id]
 */
export async function GET(request: NextRequest) {
  try {
    // 获取URL中的ID参数
    const id = request.nextUrl.pathname.split('/').pop();
    
    // 验证用户ID格式
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: '无效的用户ID格式' },
        { status: 400 }
      );
    }
    
    // 获取当前用户
    const currentUser = await getCurrentUser(request);
    if (!currentUser || !currentUser._id) {
      return NextResponse.json(
        { error: '未授权访问' },
        { status: 401 }
      );
    }
    
    // 检查权限：只有管理员可以查看任何用户，普通用户只能查看自己
    const isSelfQuery = currentUser._id.toString() === id;
    // 直接检查用户角色，避免使用枚举
    if (!isSelfQuery && currentUser.role !== 'admin') {
      return NextResponse.json(
        { error: '没有权限查看其他用户信息' },
        { status: 403 }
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
    const user = await usersCollection.findOne(
      { _id: new ObjectId(id) },
      { projection: { passwordHash: 0, salt: 0 } } // 不返回密码相关字段
    );
    
    if (!user) {
      return NextResponse.json(
        { error: '用户不存在' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(user);
    
  } catch (error) {
    console.error('获取用户信息错误:', error);
    return NextResponse.json(
      { error: '获取用户信息过程中发生错误', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

/**
 * 更新用户信息
 * PATCH /api/users/[id]
 */
export async function PATCH(request: NextRequest) {
  try {
    // 获取URL中的ID参数
    const id = request.nextUrl.pathname.split('/').pop();
    
    // 验证用户ID格式
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: '无效的用户ID格式' },
        { status: 400 }
      );
    }
    
    // 获取当前用户
    const currentUser = await getCurrentUser(request);
    if (!currentUser || !currentUser._id) {
      return NextResponse.json(
        { error: '未授权访问' },
        { status: 401 }
      );
    }
    
    // 检查权限：只有管理员可以修改任何用户，普通用户只能修改自己
    const isSelfUpdate = currentUser._id.toString() === id;
    if (!isSelfUpdate && currentUser.role !== 'admin') {
      return NextResponse.json(
        { error: '没有权限修改其他用户信息' },
        { status: 403 }
      );
    }
    
    // 解析请求体
    const body = await request.json();
    const { username, email, role } = body;
    
    // 验证必填字段
    if (!username || !email) {
      return NextResponse.json(
        { error: '用户名和邮箱不能为空' },
        { status: 400 }
      );
    }
    
    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: '邮箱格式不正确' },
        { status: 400 }
      );
    }
    
    // 获取用户集合
    const usersCollection = await getUsersCollection();
    if (!usersCollection) {
      return NextResponse.json(
        { error: '无法连接到用户数据库' },
        { status: 500 }
      );
    }
    
    // 检查邮箱是否已被其他用户使用
    const existingUser = await usersCollection.findOne({
      email: email,
      _id: { $ne: new ObjectId(id) }
    });
    
    if (existingUser) {
      return NextResponse.json(
        { error: '该邮箱已被其他用户使用' },
        { status: 400 }
      );
    }
    
    // 准备更新数据
    const updateData: any = {
      username,
      email,
      updatedAt: new Date()
    };
    
    // 只有管理员可以修改角色
    if (role && currentUser.role === 'admin') {
      updateData.role = role;
    }
    
    // 更新用户信息
    const result = await usersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );
    
    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: '用户不存在' },
        { status: 404 }
      );
    }
    
    // 获取更新后的用户信息
    const updatedUser = await usersCollection.findOne(
      { _id: new ObjectId(id) },
      { projection: { passwordHash: 0, salt: 0 } }
    );
    
    return NextResponse.json({
      message: '用户信息更新成功',
      user: updatedUser
    });
    
  } catch (error) {
    console.error('更新用户信息错误:', error);
    return NextResponse.json(
      { error: '更新用户信息过程中发生错误', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

/**
 * 删除用户
 * DELETE /api/users/[id]
 */
export async function DELETE(request: NextRequest) {
  try {
    // 获取URL中的ID参数
    const id = request.nextUrl.pathname.split('/').pop();
    
    // 验证用户ID格式
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: '无效的用户ID格式' },
        { status: 400 }
      );
    }
    
    // 获取当前用户
    const currentUser = await getCurrentUser(request);
    if (!currentUser || !currentUser._id) {
      return NextResponse.json(
        { error: '未授权访问' },
        { status: 401 }
      );
    }
    
    // 检查权限：只有管理员可以删除用户
    if (currentUser.role !== 'admin') {
      return NextResponse.json(
        { error: '没有权限删除用户' },
        { status: 403 }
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
    
    // 删除用户
    const result = await usersCollection.deleteOne({ _id: new ObjectId(id) });
    
    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: '用户不存在' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      message: '用户删除成功'
    });
    
  } catch (error) {
    console.error('删除用户错误:', error);
    return NextResponse.json(
      { error: '删除用户过程中发生错误', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}