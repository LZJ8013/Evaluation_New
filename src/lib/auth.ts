/**
 * 用户认证工具函数
 */
// 使用动态导入，避免在Edge Runtime中直接加载Node.js特定模块
import { User, UserRole } from '../models/user';

// 仅在服务器端导入这些模块
let crypto: any;
let jsonwebtoken: any;
let clientPromise: any;

// 检查是否在服务器端环境
if (typeof window === 'undefined') {
  // 服务器端环境
  crypto = require('crypto');
  jsonwebtoken = require('jsonwebtoken');
  clientPromise = require('./mongodb').default;
}

// JWT密钥，实际应用中应从环境变量获取
const JWT_SECRET = process.env.JWT_SECRET || 'merchant-evaluation-jwt-secret';

/**
 * 生成随机盐值
 * @returns 随机生成的盐值
 */
export function generateSalt(): string {
  // 确保在服务器端环境中执行
  if (typeof window !== 'undefined') {
    console.warn('generateSalt 只能在服务器端使用');
    return '';
  }
  return crypto.randomBytes(16).toString('hex');
}

/**
 * 使用PBKDF2算法哈希密码
 * @param password 原始密码
 * @param salt 盐值
 * @returns 哈希后的密码
 */
export function hashPassword(password: string, salt: string): string {
  // 确保在服务器端环境中执行
  if (typeof window !== 'undefined') {
    console.warn('hashPassword 只能在服务器端使用');
    return '';
  }
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

/**
 * 验证密码是否正确
 * @param password 输入的密码
 * @param salt 用户的盐值
 * @param storedHash 存储的密码哈希值
 * @returns 密码是否匹配
 */
export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const hash = hashPassword(password, salt);
  return hash === storedHash;
}

/**
 * 生成JWT令牌
 * @param user 用户对象
 * @returns JWT令牌
 */
export function generateToken(user: Partial<User>): string {
  // 确保在服务器端环境中执行
  if (typeof window !== 'undefined') {
    console.warn('generateToken 只能在服务器端使用');
    return '';
  }
  
  // 不包含敏感信息
  const payload = {
    sub: user._id?.toString(),
    username: user.username,
    email: user.email,
    role: user.role
  };
  
  return jsonwebtoken.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

/**
 * 验证JWT令牌
 * @param token JWT令牌
 * @returns 解码后的令牌数据或null
 */
export function verifyToken(token: string): any {
  // 确保在服务器端环境中执行
  if (typeof window !== 'undefined') {
    console.warn('verifyToken 只能在服务器端使用');
    return null;
  }
  
  try {
    return jsonwebtoken.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * 检查用户是否有权限执行操作
 * @param user 用户对象
 * @param requiredRole 所需角色
 * @param requiredPermission 所需特定权限
 * @returns 是否有权限
 */
export function hasPermission(
  user: User, 
  requiredRole: UserRole = UserRole.USER,
  requiredPermission?: string
): boolean {
  // 管理员拥有所有权限
  if (user.role === UserRole.ADMIN) return true;
  
  // 检查角色等级
  const roleHierarchy = {
    [UserRole.ADMIN]: 3,
    [UserRole.MANAGER]: 2,
    [UserRole.USER]: 1
  };
  
  // 获取所需角色的等级值
  const requiredRoleValue = roleHierarchy[requiredRole];
  
  if (roleHierarchy[user.role] < requiredRoleValue) {
    return false;
  }
  
  // 检查特定权限
  if (requiredPermission && user.permissions) {
    return user.permissions.includes(requiredPermission);
  }
  
  return true;
}

/**
 * 获取用户集合
 * @returns MongoDB用户集合
 */
export async function getUsersCollection() {
  // 确保在服务器端环境中执行
  if (typeof window !== 'undefined') {
    console.warn('getUsersCollection 只能在服务器端使用');
    throw new Error('此函数只能在服务器端使用');
  }
  
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB || 'merchant_evaluation');
  return db.collection('users');
}