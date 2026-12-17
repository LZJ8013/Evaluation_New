# 商户评价系统

一个基于 Next.js 15 和 MongoDB Atlas 构建的现代化商户信息管理和评价系统。

## 项目特性

- 🚀 **现代技术栈**: Next.js 15 + React 19 + TypeScript
- 🎨 **美观界面**: Tailwind CSS + Shadcn UI 组件库
- 🔐 **安全认证**: NextAuth.js + JWT 令牌验证
- 📊 **数据管理**: MongoDB Atlas 云数据库
- 🌐 **云部署**: 腾讯云开发 CloudBase 云托管（Docker 容器）
- 📱 **响应式设计**: 支持桌面端和移动端

## 核心功能

- **商户管理**: 商户信息的增删改查、列表展示、详情查看
- **评价管理**: 评价批次管理、商户评价录入、状态跟踪
  - 三种评价状态：已完成(completed)、草稿(draft)、待评价(pending)
  - 实时统计：总商户数、已评价数、未评价数、完成进度
  - 批次管理：创建、编辑、删除评价批次
- **用户系统**: 用户注册登录、权限管理、角色分配
- **管理后台**: 管理员专用的数据管理界面
- **数据导入导出**: 支持CSV格式的批量导入导出商户数据
- **搜索筛选**: 多条件搜索和数据筛选功能

## 快速开始

### 1. 环境配置

复制环境变量模板并配置：

```bash
cp .env.example .env.local
```

编辑 `.env.local` 文件，填入必要的配置信息：

```bash
# MongoDB 数据库连接
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>/Evaluation_New?retryWrites=true&w=majority
MONGODB_DB=Evaluation_New

# NextAuth 认证配置
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_secret_key
JWT_SECRET=your_secret_key

# 环境设置
NODE_ENV=development
# 可选：开启登录鉴权（默认关闭）
ENABLE_LOGIN_AUTH=false
```

### 2. 安装依赖

项目根目录 `.npmrc` 已配置国内镜像源 `registry.npmmirror.com`（无需手动切换 npm 源）：

```bash
npm install
```

### 3. 启动开发服务器

```bash
npm run dev
```

在浏览器中访问 [http://localhost:3000](http://localhost:3000) 查看应用。

### 4. 构建生产版本

```bash
npm run build
npm start
```

## 项目文档

- 📋 [架构文档](./ARCHITECTURE.md) - 详细的项目架构和技术说明
- 🎯 [设计文档](./DESIGN.md) - 系统功能设计和数据模型说明
- 📊 [评价状态管理指南](./doc/EVALUATION_STATUS_GUIDE.md) - 三种评价状态的设计和实现详解
- 🚀 [部署指南](./CLOUDBASE_DEPLOYMENT.md) - 腾讯云开发 CloudBase 云托管部署说明
- 📝 [开发日志](./CHANGELOG.md) - 版本变更与开发环境升级记录
- 📁 [项目结构](./ARCHITECTURE.md#项目结构) - 完整的目录结构说明

## 技术栈

- **前端**: Next.js 15.3.1, React 19.0.0, TypeScript 5
- **样式**: Tailwind CSS 3.4.17, Shadcn UI
- **后端**: Next.js API Routes, MongoDB Atlas（数据库 `Evaluation_New`）
- **认证**: NextAuth.js, JWT
- **部署**: 腾讯云开发 CloudBase 云托管（Node.js 20 容器）
- **运行环境**: Node.js >= 18（云端容器使用 Node 20）

## 开发指南

### 代码规范

- 使用 TypeScript 进行类型检查
- 遵循 ESLint 代码规范
- 使用 Prettier 格式化代码
- 组件采用函数式组件 + Hooks

### 目录结构

```
src/
├── app/          # Next.js App Router 页面
├── components/   # 可复用组件
├── lib/          # 工具库和配置
├── models/       # 数据模型
├── types/        # TypeScript 类型定义
└── middleware.ts # 路由中间件
```

## 贡献指南

1. Fork 本仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。
