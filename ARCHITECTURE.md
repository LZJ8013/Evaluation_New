# 项目架构文档

## 项目概述

商户评价系统是一个现代化的全栈 Web 应用，采用 Next.js 15 和 MongoDB Atlas 构建，提供完整的商户信息管理和评价功能。

## 技术栈

### 前端技术
- **框架**: Next.js 15.3.1 (App Router)
- **UI 库**: React 19.0.0
- **样式**: Tailwind CSS 3.4.17
- **组件库**: Shadcn UI
- **动画**: tw-animate-css
- **类型检查**: TypeScript 5.7.2

### 后端技术
- **API**: Next.js API Routes
- **数据库**: MongoDB Atlas（数据库名 `Evaluation_New`）
- **ODM**: 原生 MongoDB Driver + Mongoose
- **认证**: NextAuth.js + JWT

### 开发工具
- **包管理**: npm
- **代码格式化**: Prettier
- **构建工具**: Next.js 内置 Webpack

## 项目结构

```
src/
├── app/                        # Next.js App Router 页面
│   ├── admin/                  # 管理后台（商户、评价、批次、公式、权限、报表、设置等）
│   ├── api/                    # API 路由
│   │   ├── admin/              # 管理接口（数据库状态、环境自检、系统设置、重置密码）
│   │   ├── auth/               # 登录态（me / logout）
│   │   ├── check-db/           # 数据库连接自检
│   │   ├── evaluations/        # 评价批次、录入、计分、扣分规则、公式、升降级、专项分
│   │   ├── merchants/          # 商户 CRUD 与 CSV 导入
│   │   └── users/              # 用户、注册、登录、忘记/重置密码
│   ├── forgot-password/        # 忘记密码
│   ├── home/                   # 首页
│   ├── login/                  # 登录
│   ├── register/               # 注册
│   ├── reset-password/         # 重置密码
│   ├── merchants-list/         # 商户列表 / 详情 / 新增
│   ├── users/                  # 用户管理页
│   ├── layout.tsx              # 根布局
│   ├── page.tsx                # 入口页
│   └── globals.css             # 全局样式
├── components/                 # 可复用组件
│   ├── ui/                     # Shadcn UI 基础组件
│   ├── admin-nav.tsx           # 后台导航
│   ├── admin-link.tsx          # 后台链接组件
│   ├── user-info.tsx           # 用户信息组件
│   └── FormulaTooltip.tsx      # 公式提示组件
├── lib/                        # 业务与工具库
│   ├── auth.ts / auth-client.ts        # 认证
│   ├── mongodb.ts / db.ts              # 数据库连接（懒加载）
│   ├── merchants.ts / evaluations.ts   # 商户、评价数据操作
│   ├── formula-engine.ts / formulas.ts # 公式计算
│   ├── deductions.ts / evaluation-entries.ts / special-score-entries.ts
│   ├── categories.ts / utils.ts
├── models/                     # Mongoose 数据模型（商户、用户、评价、公式等）
├── types/                      # 类型定义
└── middleware.ts               # 中间件（鉴权）
```

## 核心功能模块

### 1. 认证系统
- **文件**: `src/middleware.ts`, `src/lib/auth.ts`
- **功能**: JWT 令牌验证、路由保护
- **技术**: NextAuth.js + 自定义 JWT 处理

### 2. 商户管理
- **文件**: `src/app/merchants-list/`, `src/lib/merchants.ts`
- **功能**: 商户 CRUD 操作、列表展示、详情查看
- **特性**: 分页、搜索、筛选

### 3. 用户管理
- **文件**: `src/app/users/`, `src/models/user.ts`
- **功能**: 用户注册、登录、权限管理
- **角色**: 普通用户、管理员

### 4. 评价管理系统
- **文件**: `src/app/admin/evaluations/`, `src/lib/evaluations.ts`
- **功能**: 评价批次管理、商户评价状态跟踪、统计分析
- **特性**: 三状态管理（completed/draft/pending）、实时统计、批量操作

#### 评价状态架构
- **completed**: 已完成评价，有最终得分
- **draft**: 草稿状态，已录入但未完成
- **pending**: 待评价，未开始录入

#### 数据流设计
1. 批次创建 → 商户分配 → 评价录入 → 状态更新
2. 实时统计计算：已评价数/未评价数/完成进度
3. 状态判断逻辑：基于是否存在评价记录和最终得分

### 5. 数据库层
- **文件**: `src/lib/mongodb.ts`
- **功能**: 数据库连接管理、环境适配
- **特性**: 客户端/服务端环境自动切换

## 部署架构

### 腾讯云开发 CloudBase 云托管部署配置
- **部署方式**: 云托管容器服务（基于根目录 Dockerfile，Node.js 20，国内基础镜像 `docker.m.daocloud.io/library/node:20-slim`）
- **输出模式**: Standalone
- **监听端口**: 3000
- **依赖安装**: `.npmrc` 使用国内镜像 `registry.npmmirror.com`
- **云端环境**: 环境 `sporting-rattlesnake-d7a3d30a759`，服务 `evaluation-new`
- **详细步骤**: 见 [CLOUDBASE_DEPLOYMENT.md](./CLOUDBASE_DEPLOYMENT.md)

### 环境变量
```bash
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>/Evaluation_New?retryWrites=true&w=majority
MONGODB_DB=Evaluation_New
NEXTAUTH_URL=https://<云托管公网域名>
NEXTAUTH_SECRET=<随机密钥>
JWT_SECRET=<与 NEXTAUTH_SECRET 相同的随机密钥>
NEXT_PUBLIC_BASE_URL=https://<云托管公网域名>
NODE_ENV=production
ENABLE_LOGIN_AUTH=false   # 可选：true 开启登录鉴权
```

## 开发规范

### 代码组织
1. **组件**: 使用 Shadcn UI 设计系统
2. **样式**: Tailwind CSS 原子化类名
3. **类型**: 严格的 TypeScript 类型检查
4. **API**: RESTful 设计原则

### 文件命名
- 组件文件: `kebab-case.tsx`
- 页面文件: `page.tsx`
- API 路由: `route.ts`
- 工具函数: `camelCase.ts`

### 导入规范
```typescript
// 外部库
import React from 'react'
import { NextRequest } from 'next/server'

// 内部组件和工具
import { Button } from '@/components/ui/button'
import { connectToDatabase } from '@/lib/mongodb'
```

## 性能优化

### 构建优化
- **代码分割**: Next.js 自动代码分割
- **图片优化**: Next.js Image 组件
- **字体优化**: 本地字体文件

### 运行时优化
- **数据库连接**: 连接池复用
- **API 缓存**: 适当的缓存策略
- **客户端状态**: 最小化状态管理

## 安全考虑

### 认证安全
- JWT 令牌过期机制
- 路由级别的权限控制
- 敏感信息环境变量化

### 数据安全
- MongoDB 连接字符串加密
- API 输入验证
- CORS 配置

## 监控和日志

### 错误处理
- 统一的错误处理机制
- 用户友好的错误提示
- 开发环境详细错误信息

### 性能监控
- 云托管日志与监控
- 数据库查询性能监控
- API 响应时间跟踪

---

**维护说明**: 本文档应随项目演进及时更新，确保架构信息的准确性和时效性。