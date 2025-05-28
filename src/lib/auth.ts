import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { Collection, Db, ObjectId } from 'mongodb'; // Add ObjectId import

// 检查是否在客户端环境中
const isClient = typeof window !== 'undefined';

// 创建一个模拟的MongoDB客户端，用于客户端环境
const createMockClient = () => {
  // 在客户端环境中使用模拟的MongoDB客户端
  return {
    connect: () => Promise.resolve({}),
    db: () => ({
      collection: () => ({
        findOne: () => Promise.resolve(null),
        find: () => ({
          toArray: () => Promise.resolve([])
        }),
        insertOne: () => Promise.resolve({ insertedId: 'mock-id' }),
        updateOne: () => Promise.resolve({ modifiedCount: 0 }),
        deleteOne: () => Promise.resolve({ deletedCount: 0 })
      })
    }),
    close: () => Promise.resolve()
  };
};

import UserModel, { User, UserRole } from '@/models/user';

// JWT密钥，应该存储在环境变量中
const JWT_SECRET = process.env.NEXTAUTH_SECRET || 'merchant-evaluation-jwt-secret';

/**
 * 生成随机盐值
 */
/**
 * 生成随机盐值用于密码加密
 * @param {number} length - 盐值长度，默认16位
 * @returns {string} 返回生成的盐值字符串
 */
export function generateSalt(length = 16): string {
  return crypto.randomBytes(Math.ceil(length / 2))
    .toString('hex')
    .slice(0, length);
}

/**
 * 使用盐值哈希密码
 */
/**
 * 使用盐值对密码进行哈希加密
 * @param {string} password - 原始密码
 * @param {string} salt - 盐值
 * @returns {string} 返回加密后的密码哈希值
 */
export function hashPassword(password: string, salt: string): string {
  const hash = crypto.createHmac('sha512', salt);
  hash.update(password);
  return hash.digest('hex');
}

/**
 * 验证密码是否匹配
 */
/**
 * 验证密码是否正确
 * @param {string} password - 待验证的密码
 * @param {string} hash - 存储的密码哈希值
 * @param {string} salt - 盐值
 * @returns {boolean} 密码正确返回true，否则返回false
 */
export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const passwordHash = hashPassword(password, salt);
  return passwordHash === hash;
}

/**
 * 生成JWT令牌
 */
/**
 * 为用户生成JWT令牌
 * @param {User & { _id?: ObjectId | string }} user - 用户对象
 * @returns {string} 返回生成的JWT令牌
 */
export function generateToken(user: User & { _id?: import('mongodb').ObjectId | string }): string {
  // 确保_id存在且为字符串
  if (!user._id) {
    throw new Error('用户ID不能为空');
  }
  
  const userId = typeof user._id === 'string' ? user._id : user._id.toString();
  const payload = {
    sub: userId, // 确保_id是字符串
    name: user.name,
    email: user.email,
    role: user.role,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 7) // 7天过期
  };
  
  return jwt.sign(payload, JWT_SECRET);
}

/**
 * 验证JWT令牌
 */
/**
 * 验证JWT令牌的有效性
 * @param {string} token - JWT令牌
 * @returns {any} 返回解码后的令牌载荷
 * @throws {Error} 当令牌无效或过期时抛出错误
 */
export async function verifyToken(token: string): Promise<User | null> {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const usersCollection = await getUsersCollection();
    const user = await usersCollection.findOne({ _id: new ObjectId(decoded.sub) });
    return user;
  } catch (error) {
    // Token验证失败
    return null;
  }
}

/**
 * 检查用户是否有权限执行操作
 */
export function hasPermission(user: User, requiredRole: UserRole, specificPermission?: string): boolean {
  if (!user) return false;
  
  // 管理员拥有所有权限
  if (user.role === 'admin') return true;
  
  // 角色等级检查
  const roleHierarchy: Record<UserRole, number> = {
    'admin': 100,
    'manager': 80,
    'editor': 60,
    'user': 40,
    'guest': 20
  };
  
  const userRoleLevel = roleHierarchy[user.role] || 0;
  const requiredRoleLevel = roleHierarchy[requiredRole] || 0;
  
  // 检查角色等级
  if (userRoleLevel >= requiredRoleLevel) {
    // 如果需要检查特定权限
    if (specificPermission && user.permissions) {
      return user.permissions.includes(specificPermission);
    }
    return true;
  }
  
  return false;
}

/**
 * 获取用户集合
 */
export async function getUsersCollection(): Promise<Collection<User>> {
  if (isClient) {
    // 在客户端环境中尝试访问用户集合
    throw new Error('Cannot access users collection on client side');
  }
  
  try {
    const { connectToDatabase } = await import('./mongodb');
    const { db } = await connectToDatabase();
    return db.collection<User>('users');
  } catch (error) {
    // 获取用户集合失败
    throw error;
  }
}