# Vercel 部署指南

本文档专门记录商户评价系统在 Vercel 平台的部署配置和问题解决方案。

## 部署概述

项目采用 Vercel 平台进行部署，利用其对 Next.js 的原生支持和全球 CDN 网络。

## 问题概述

Vercel 部署持续失败，主要错误信息为 `Module not found`，无法解析路径别名 `@/components/ui/*`，例如：
- `Module not found: Can't resolve '@/components/ui/card'`
- `Module not found: Can't resolve '@/components/ui/button'`

此问题在将 `tailwindcss` 相关依赖移至 `dependencies` 后仍然存在。

## 根本原因分析

经过多次排查，本地配置（`tsconfig.json` 路径别名、文件存在性及大小写、`package.json` 依赖项）均正确无误，After applying these changes (moving `tailwindcss`, `postcss`, `autoprefixer`, `tw-animate-css`, and `typescript` to `dependencies`, and configuring webpack aliases), the local build should succeed.这表明问题可能出在 Vercel 的构建环境如何处理或覆盖 Next.js 的 webpack 配置，特别是路径别名解析。

尽管 `tsconfig.json` 中的 `paths` 配置了路径别名，但这主要影响 TypeScript 的编译时检查和 IDE 的智能提示。Next.js 在构建时虽然会参考 `tsconfig.json`，但在某些复杂的 Vercel 构建场景下，可能需要更显式地在 `next.config.js` 中为 webpack 配置路径别名。

## 环境配置

### 1. 环境变量设置

创建 `.env.local` 文件（参考 `.env.example`）：

```bash
# MongoDB Configuration
MONGODB_URI=your_mongodb_connection_string
MONGODB_DB=merchant_evaluation

# NextAuth Configuration
NEXTAUTH_URL=your_deployment_url
NEXTAUTH_SECRET=your_secret_key

# Environment
NODE_ENV=production
```

### 2. 依赖管理

确保以下包在 `dependencies` 中（非 `devDependencies`）：

```json
{
  "dependencies": {
    "tailwindcss": "^3.4.17",
    "postcss": "^8.5.0",
    "autoprefixer": "^10.4.20",
    "tw-animate-css": "^0.1.0",
    "typescript": "^5.7.2"
  }
}
```

### 2. Ensure `tw-animate-css` is in `dependencies`

- **Problem**: The Vercel build log showed `Module not found: Can't resolve 'tw-animate-css'`.
- **Root Cause**: The `tw-animate-css` package was listed in `devDependencies` in `package.json`. Vercel's production build process typically only installs packages listed in `dependencies`.
- **Solution**: Moved `tw-animate-css` from `devDependencies` to `dependencies` in `package.json`.

```diff
--- a/package.json
+++ b/package.json
@@ -41,5 +41,6 @@
       "autoprefixer": "^10.4.20",
       "postcss": "^8.4.49",
-      "tailwindcss": "^3.4.17"
+      "tailwindcss": "^3.4.17",
+      "tw-animate-css": "^1.3.0"
     },
     "devDependencies": {
@@ -48,5 +49,4 @@
       "@types/react-dom": "^19",
       "dotenv": "^16.5.0",
-      "tw-animate-css": "^1.3.0",
       "typescript": "^5"
     }
 
```

### 3. Ensure `typescript` is in `dependencies`

- **Problem**: The Vercel build log showed an error: `It looks like you're trying to use TypeScript but do not have the required package(s) installed. Please install typescript by running: npm install --save-dev typescript`.
- **Root Cause**: The `typescript` package was listed in `devDependencies` in `package.json`. For Vercel's production build, if TypeScript is used (indicated by `tsconfig.json`), the `typescript` package itself needs to be available as a regular dependency.
- **Solution**: Moved `typescript` from `devDependencies` to `dependencies` in `package.json`.

```diff
--- a/package.json
+++ b/package.json
@@ -42,5 +42,6 @@
       "postcss": "^8.4.49",
       "tailwindcss": "^3.4.17",
-      "tw-animate-css": "^1.3.0"
+      "tw-animate-css": "^1.3.0",
+      "typescript": "^5"
     },
     "devDependencies": {
@@ -48,6 +49,5 @@
       "@types/react": "^19",
       "@types/react-dom": "^19",
-      "dotenv": "^16.5.0",
-      "typescript": "^5"
+      "dotenv": "^16.5.0"
     }
   }
```

### 4. Explicitly Configure Webpack Aliases in `next.config.js`

为了确保 Vercel 构建过程中的 Webpack 能够正确解析 `@/*` 路径别名，我们需要在 `next.config.js` 文件中进行显式配置。

**修改 `next.config.js`：**

```javascript
const webpack = require('webpack'); // 如果之前没有，请确保引入
const path = require('path'); // 如果之前没有，请确保引入

/** @type {import('next').NextConfig} */
const nextConfig = {
  // ... 其他配置 (例如 output: 'standalone', serverExternalPackages)

  webpack: (config, { isServer, webpack }) => { // 注意：确保 webpack 实例在解构参数中可用
    // 添加显式的 Webpack 路径别名
    config.resolve.alias = {
      ...config.resolve.alias, // 保留 Next.js 可能已有的其他别名
      '@': path.resolve(__dirname, 'src'), // 将 @ 指向 src 目录
    };

    // ... 其他的 webpack 修改 (例如 if (!isServer) { ... })

    return config;
  },
};

module.exports = nextConfig;
```

**关键点**：
- 引入 `path` 模块。
- 在 `webpack` 函数中，修改 `config.resolve.alias`。
- 使用 `path.resolve(__dirname, 'src')` 来确保 `@` 指向项目根目录下的 `src` 文件夹。

### 5. 部署步骤

#### 1. 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建测试
npm run build
```

#### 2. Vercel 部署

1. 连接 GitHub 仓库到 Vercel
2. 配置环境变量（不要在 `vercel.json` 中硬编码）
3. 部署应用

#### 3. 验证部署

- 检查应用功能
- 验证数据库连接
- 测试认证流程

## 技术说明

*   **`tsconfig.json` vs `next.config.js`**：`tsconfig.json` 中的 `paths` 主要服务于 TypeScript 编译器和开发环境。而 `next.config.js` 中的 `webpack` 配置直接影响 Next.js 如何构建项目，包括模块如何被解析和打包。在某些部署环境中，特别是像 Vercel 这样有自己构建优化流程的平台，显式地在 `next.config.js` 中配置 webpack 别名可以提供更强的保证。
*   **Vercel 构建缓存**：如果问题仍然存在，尝试在 Vercel 项目设置中触发一次“重新部署（不使用缓存）”的选项，以排除旧缓存可能带来的影响。

## 项目清理记录

### 已删除的文件
- 重复的部署文档（`VERCEL_BUILD_FIX.md`, `VERCEL_DEPLOYMENT_FIX.md` 等）
- 临时调试文件（`db_check.js`, `build-debug.log`）
- 重复的组件文件
- 空的目录结构

### 代码优化
- 移除所有 `console.log` 调试语句
- 清理硬编码的环境变量
- 简化 webpack 配置
- 统一代码风格和注释

---

**注意**：此文档记录了项目的最终部署配置，确保在生产环境中的稳定运行。