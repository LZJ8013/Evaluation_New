# MongoDB 在 Vercel 上的部署指南

本指南提供了在 Vercel 上部署使用 MongoDB 的 Next.js 应用时可能遇到的问题和解决方案。

## 常见问题

### 1. MongoDB 连接问题

在 Vercel 上部署使用 MongoDB 的应用时，可能会遇到以下连接问题：

- **连接超时**：Vercel 的 serverless 函数可能无法在默认超时时间内完成 MongoDB 连接
- **IP 白名单限制**：MongoDB Atlas 默认只允许特定 IP 地址连接
- **Edge Runtime 不兼容**：Vercel 的 Edge Runtime 不支持 MongoDB 官方驱动
- **连接池管理**：serverless 环境中的连接池管理与传统服务器不同

### 2. Edge Runtime 兼容性问题

Vercel 的 Edge Runtime 不支持以下模块：

- `mongodb`（官方 MongoDB 驱动）
- `jsonwebtoken`
- `crypto`
- 其他依赖 Node.js 原生模块的包

## 解决方案

### 1. MongoDB 连接配置

#### 修改 MongoDB 连接选项

```typescript
// mongodb.ts
const options = {
  // 增加连接超时时间
  connectTimeoutMS: 30000,
  // 增加socket超时时间
  socketTimeoutMS: 45000,
  // 启用重试写入
  retryWrites: true,
  // 启用自动重连
  autoReconnect: true,
  // 设置最大连接池大小
  maxPoolSize: 10,
  // 设置最小连接池大小
  minPoolSize: 1,
};
```

#### 添加连接超时处理

```typescript
// 在API路由中添加超时处理
const timeoutPromise = new Promise((_, reject) => {
  setTimeout(() => reject(new Error('MongoDB连接超时')), 10000);
});

// 使用Promise.race处理超时
const clientPromiseWithTimeout = Promise.race([
  clientPromise,
  timeoutPromise
]);
```

### 2. MongoDB Atlas 配置

#### IP 白名单设置

在 MongoDB Atlas 中，将 IP 白名单设置为 `0.0.0.0/0`，允许所有 IP 地址访问：

1. 登录 MongoDB Atlas
2. 进入 Network Access 页面
3. 点击 "Add IP Address"
4. 输入 `0.0.0.0/0` 并添加描述
5. 点击 "Confirm"

> **注意**：这会允许所有 IP 地址访问您的数据库。在生产环境中，请确保使用强密码和适当的安全措施。

### 3. Vercel 配置

#### 环境变量设置

在 Vercel 项目设置中，添加以下环境变量：

- `MONGODB_URI`：MongoDB 连接字符串
- `MONGODB_DB`：数据库名称
- `NODE_ENV`：设置为 `production`

#### 函数配置

在 `vercel.json` 中增加函数超时时间和内存限制：

```json
{
  "functions": {
    "src/app/api/**/*": {
      "memory": 1024,
      "maxDuration": 10
    }
  }
}
```

### 4. Edge Runtime 兼容性解决方案

#### 确保 API 路由在 Node.js 环境中运行

创建 `src/app/api/route-config.ts` 文件：

```typescript
// 导出配置，明确指定运行时为Node.js
export const runtime = 'nodejs';

// 导出配置，禁用Edge Runtime
export const preferredRegion = 'auto';

// 导出动态函数，确保路由在请求时执行
export const dynamic = 'force-dynamic';
```

在每个 API 路由文件中导入此配置。

#### 配置 Next.js 以支持 Node.js 模块

在 `next.config.js` 中添加：

```javascript
module.exports = {
  experimental: {
    serverComponentsExternalPackages: [
      'mongodb',
      'jsonwebtoken',
      'crypto',
      'mongodb-connection-string-url',
      'bson',
      '@mongodb-js/saslprep'
    ]
  }
}
```

## 调试技巧

### 1. 使用详细日志

在 MongoDB 连接代码中添加详细的日志记录：

```typescript
console.log(`MongoDB连接环境: ${process.env.NODE_ENV}`);

// 连接成功日志
console.log('MongoDB客户端连接成功');

// 连接失败日志
console.error('MongoDB连接失败:', error);
```

### 2. 创建连接状态检查页面

创建一个专门的页面来检查 MongoDB 连接状态，显示详细的连接信息和错误信息。

### 3. 检查 Vercel 日志

在 Vercel 部署后，检查函数日志以获取详细的错误信息：

1. 登录 Vercel 控制台
2. 进入项目 -> Deployments -> 最新部署
3. 点击 "Functions" 选项卡
4. 查找相关函数的日志

## 最佳实践

### 1. 连接池管理

- 在开发环境中重用连接
- 在生产环境中为每个请求创建新连接（Vercel 推荐）
- 使用适当的连接池大小

### 2. 错误处理

- 添加详细的错误处理和日志记录
- 实现连接超时处理
- 提供用户友好的错误消息

### 3. 性能优化

- 使用索引优化查询
- 减少不必要的数据库操作
- 考虑使用缓存减少数据库负载

## 替代方案

如果仍然遇到 MongoDB 连接问题，可以考虑以下替代方案：

1. **使用 Prisma ORM**：Prisma 提供了更好的 serverless 环境支持
2. **使用 MongoDB Atlas Data API**：REST API 方式访问 MongoDB，无需直接连接
3. **使用 PlanetScale 或 Supabase**：这些数据库服务专为 serverless 环境设计

## 参考资源

- [Vercel 文档：Serverless 函数](https://vercel.com/docs/concepts/functions/serverless-functions)
- [MongoDB Atlas 文档](https://docs.atlas.mongodb.com/)
- [Next.js 文档：API 路由](https://nextjs.org/docs/api-routes/introduction)
- [MongoDB Node.js 驱动文档](https://docs.mongodb.com/drivers/node/)