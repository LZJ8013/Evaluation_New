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
import bcrypt from 'bcryptjs';

// JWT密钥只从环境变量读取，未配置时直接失败，避免使用可预测的默认密钥
function getJwtSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('缺少环境变量 NEXTAUTH_SECRET');
  }
  return secret;
}

const BCRYPT_ROUNDS = 10;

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
 * 使用 bcrypt 对密码进行哈希加密
 * @param {string} password - 原始密码
 * @returns {Promise<string>} 返回 bcrypt 哈希值
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * 旧版 HMAC-SHA512 密码哈希（仅用于兼容历史数据校验与登录后平滑迁移）
 */
function legacyHashPassword(password: string, salt: string): string {
  return crypto.createHmac('sha512', salt).update(password).digest('hex');
}

/**
 * 验证密码是否匹配
 * 支持 bcrypt 哈希（$2 开头）以及历史 HMAC-SHA512 哈希
 * @param {string} password - 待验证的密码
 * @param {string} hash - 存储的密码哈希值
 * @param {string} salt - 旧版 HMAC 盐值（bcrypt 哈希无需此参数）
 * @returns {Promise<boolean>} 密码正确返回true，否则返回false
 */
export async function verifyPassword(password: string, hash: string, salt = ''): Promise<boolean> {
  if (!hash) return false;

  if (hash.startsWith('$2')) {
    return bcrypt.compare(password, hash);
  }

  if (!salt) return false;
  const legacyHash = legacyHashPassword(password, salt);
  const a = Buffer.from(legacyHash);
  const b = Buffer.from(hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * 判断密码哈希是否为旧版 HMAC 格式（用于登录后自动升级为 bcrypt）
 */
export function isLegacyPasswordHash(hash: string): boolean {
  return !!hash && !hash.startsWith('$2');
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
  
  return jwt.sign(payload, getJwtSecret());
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
    const decoded = jwt.verify(token, getJwtSecret()) as any;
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