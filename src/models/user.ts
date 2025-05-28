// 用户模型定义
import { ObjectId } from 'mongodb';
import mongoose, { Schema, Document } from 'mongoose';

/**
 * 用户角色枚举
 * - admin: 管理员，拥有所有权限
 * - manager: 经理，拥有部分管理权限
 * - user: 普通用户，拥有基本操作权限
 * - editor: 编辑，拥有编辑权限
 * - guest: 访客，拥有有限权限
 */
export enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
  EDITOR = 'editor',
  USER = 'user',
  GUEST = 'guest'
}

/**
 * 用户模型接口
 */
export interface User {
  _id?: ObjectId;
  username: string;         // 用户名
  name?: string;            // 用户名 (可选)
  email: string;           // 电子邮件
  passwordHash: string;    // 密码哈希值
  salt: string;            // 密码盐值
  role: UserRole;          // 用户角色
  permissions?: string[];  // 特定权限列表
  createdAt: Date;         // 创建时间
  updatedAt: Date;         // 更新时间
  lastLogin?: Date;        // 最后登录时间
  isActive: boolean;       // 账户是否激活
}

/**
 * 用户注册请求接口
 */
export interface UserRegistrationRequest {
  username: string;
  email: string;
  password: string;
  role?: UserRole;
}

/**
 * 用户登录请求接口
 */
export interface UserLoginRequest {
  email: string;
  password: string;
}

/**
 * 用户登录响应接口
 */
export interface UserLoginResponse {
  user: Omit<User, 'passwordHash' | 'salt'>;
  token: string;
}

/**
 * 用户文档接口，扩展User接口以包含Document类型
 */
export interface UserDocument extends Omit<User, '_id'>, Document {
  _id: string;
}

/**
 * 用户Mongoose Schema
 */
const userSchema = new Schema<UserDocument>({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  name: {
    type: String,
    required: false,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  salt: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: Object.values(UserRole),
    required: true,
    default: UserRole.USER
  },
  permissions: {
    type: [String],
    required: false,
    default: []
  },
  lastLogin: {
    type: Date,
    required: false
  },
  isActive: {
    type: Boolean,
    required: true,
    default: true
  }
}, {
  timestamps: true // 自动添加createdAt和updatedAt字段
});

/**
 * 用户Mongoose模型
 */
const UserModel = mongoose.models.User || mongoose.model<UserDocument>('User', userSchema);

export default UserModel;
