/**
 * 用户认证工具函数
 */
import { randomBytes, pbkdf2Sync } from 'crypto';
import { sign, verify } from 'jsonwebtoken';
import { User, UserRole } from '../models/user';
import clientPromise from './mongodb';
import { Collection } from 'mongodb';

// JWT密钥，实际应用中应从环境变量获取
const JWT_SECRET = process.env.JWT_SECRET || 'merchant-evaluation-jwt-secret';

/**
 * 生成随机盐值
 * @returns 随机生成的盐值
 */
export function generateSalt(): string {
  return randomBytes(16).toString('hex');
}

/**
 * 使用PBKDF2算法哈希密码
 * @param password 原始密码
 * @param salt 盐值
 * @returns 哈希后的密码
 */
export function hashPassword(password: string, salt: string): string {
  return pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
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
  // 不包含敏感信息
  const payload = {
    sub: user._id?.toString(),
    username: user.username,
    email: user.email,
    role: user.role
  };
  
  return sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

/**
 * 验证JWT令牌
 * @param token JWT令牌
 * @returns 解码后的令牌数据或null
 */
export function verifyToken(token: string): any {
  try {
    return verify(token, JWT_SECRET);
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
  requiredRole: UserRole | string = UserRole.USER,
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
  
  // 处理字符串类型的角色
  const requiredRoleValue = typeof requiredRole === 'string' ? 
    roleHierarchy[requiredRole as keyof typeof roleHierarchy] || 1 : 
    roleHierarchy[requiredRole];
  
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
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB || 'merchant_evaluation');
  return db.collection('users');
}