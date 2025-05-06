# Merchant Evaluation System

这是一个使用 [Next.js](https://nextjs.org) 和 MongoDB Atlas 构建的商户评估系统，项目使用 [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app) 引导创建。

## 开始使用

### 1. 连接MongoDB Atlas

在开始之前，您需要设置MongoDB Atlas连接：

1. 按照 `mongodb-atlas-guide.md` 中的指南创建MongoDB Atlas账户和集群
2. 复制 `.env.local.example` 文件为 `.env.local` 并填入您的MongoDB连接字符串
3. 运行测试脚本验证连接：

```bash
node mongodb-connection-test.js
```

### 2. 启动开发服务器

```bash
npm run dev
# 或
yarn dev
# 或
pnpm dev
# 或
bun dev
```

在浏览器中打开 [http://localhost:3000](http://localhost:3000) 查看结果。

您也可以访问以下链接检查MongoDB连接状态：
- [http://localhost:3000/api/mongodb-status](http://localhost:3000/api/mongodb-status) - API端点，返回JSON格式的连接状态
- [http://localhost:3000/mongodb-status](http://localhost:3000/mongodb-status) - 可视化界面，显示MongoDB连接状态

您可以通过修改 `app/page.tsx` 来开始编辑页面。当您编辑文件时，页面会自动更新。

本项目使用 [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) 自动优化并加载 [Geist](https://vercel.com/font)，这是 Vercel 的新字体系列。

## 了解更多

要了解有关 Next.js 的更多信息，请查看以下资源：

- [Next.js 文档](https://nextjs.org/docs) - 了解 Next.js 功能和 API。
- [学习 Next.js](https://nextjs.org/learn) - 一个交互式 Next.js 教程。

您可以查看 [Next.js GitHub 仓库](https://github.com/vercel/next.js) - 欢迎您的反馈和贡献！

## 在 Vercel 上部署

部署 Next.js 应用程序的最简单方法是使用 Next.js 创建者提供的 [Vercel 平台](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme)。

查看我们的 [Next.js 部署文档](https://nextjs.org/docs/app/building-your-application/deploying) 了解更多详情。
