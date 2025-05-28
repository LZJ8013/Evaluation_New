/**
 * 客户端安全版本的认证工具函数
 * 不包含任何服务器端特定的代码或MongoDB依赖
 */
import { User, UserRole } from '../models/User';

// JWT密钥，实际应用中应从环境变量获取
const JWT_SECRET = 'merchant-evaluation-jwt-secret';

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
    [UserRole.ADMIN]: 4,
    [UserRole.MANAGER]: 3,
    [UserRole.EDITOR]: 2,
    [UserRole.USER]: 1,
    [UserRole.GUEST]: 0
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
 * 解析JWT令牌（客户端版本，仅用于UI显示）
 * 注意：这个函数不验证令牌的有效性，仅用于解析令牌内容
 * @param token JWT令牌
 * @returns 解析后的用户信息或null
 */
export function parseTokenClient(token: string): any {
  try {
    // 简单的JWT解析，不验证签名（仅用于客户端显示）
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    
    return JSON.parse(jsonPayload);
  } catch (error) {
    // 解析令牌失败
    return null;
  }
}