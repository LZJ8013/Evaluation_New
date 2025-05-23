# Vercel 部署 MongoDB 认证问题解决方案

## 问题描述

从日志文件可以看到，Vercel 部署中出现 MongoDB 认证失败错误：
```
获取商户列表失败: [MongoServerError: bad auth : Authentication failed.]
```

## 问题原因

1. **环境变量插值问题**：原来的 `vercel.json` 中使用了 `${MONGODB_USER}` 和 `${MONGODB_PASSWORD}` 变量插值语法，但 Vercel 不支持这种方式。

2. **连接选项缺失**：MongoDB 连接选项为空，可能导致连接不稳定。

3. **环境变量不完整**：缺少 NextAuth 相关的环境变量。

## 解决方案

### 1. 修复 vercel.json 配置

已将 `vercel.json` 中的环境变量修改为：
```json
{
  "env": {
    "MONGODB_URI": "mongodb+srv://trae-evaluation:smzx62782313@evaluationcluster.zoylzwg.mongodb.net/?retryWrites=true&w=majority&appName=evaluationcluster",
    "NODE_ENV": "production",
    "MONGODB_DB": "merchant_evaluation",
    "NEXTAUTH_URL": "https://evaluation-1tqg4sycj-lzjs-projects-13774a0f.vercel.app",
    "NEXTAUTH_SECRET": "YOUR_NEXTAUTH_SECRET"
  }
}
```

### 2. 优化 MongoDB 连接选项

已在 `src/lib/mongodb.ts` 中添加了适当的连接选项：
```javascript
const options = {
  serverSelectionTimeoutMS: 5000, // 服务器选择超时
  connectTimeoutMS: 10000, // 连接超时
  socketTimeoutMS: 45000, // Socket超时
  maxPoolSize: 10, // 连接池最大连接数
  retryWrites: true, // 启用重试写入
  w: 'majority' // 写入关注级别
};
```

### 3. 增强错误处理和日志记录

已在 `src/lib/merchants.ts` 中添加了详细的日志记录，便于调试。

## 部署步骤

### 方法一：使用 vercel.json（推荐）

1. **提交代码更改**：
   ```bash
   git add .
   git commit -m "修复 Vercel MongoDB 连接问题"
   git push
   ```

2. **触发重新部署**：
   - Vercel 会自动检测到代码更改并重新部署
   - 或者在 Vercel 控制台手动触发重新部署

### 方法二：在 Vercel 控制台手动设置环境变量

如果 `vercel.json` 方法不起作用，可以在 Vercel 项目设置中手动添加环境变量：

1. 登录 Vercel 控制台
2. 进入项目设置 → Environment Variables
3. 添加以下环境变量：
   - `MONGODB_URI`: `mongodb+srv://trae-evaluation:smzx62782313@evaluationcluster.zoylzwg.mongodb.net/?retryWrites=true&w=majority&appName=evaluationcluster`
   - `MONGODB_DB`: `merchant_evaluation`
   - `NODE_ENV`: `production`
   - `NEXTAUTH_URL`: `https://your-vercel-domain.vercel.app`
   - `NEXTAUTH_SECRET`: `your-secret-key`

4. 重新部署项目

## 验证步骤

1. **检查数据库连接**：
   访问 `https://your-vercel-domain.vercel.app/api/check-db`

2. **检查商户 API**：
   访问 `https://your-vercel-domain.vercel.app/api/merchants`

3. **查看 Vercel 日志**：
   在 Vercel 控制台查看函数日志，确认连接成功

## 注意事项

1. **安全性**：在生产环境中，建议使用 Vercel 的环境变量功能而不是在 `vercel.json` 中硬编码敏感信息。

2. **NEXTAUTH_SECRET**：请将 `YOUR_NEXTAUTH_SECRET` 替换为一个强随机字符串。

3. **域名更新**：请将 `NEXTAUTH_URL` 中的域名替换为你的实际 Vercel 部署域名。

4. **MongoDB Atlas 网络访问**：确保 MongoDB Atlas 的网络访问列表包含 `0.0.0.0/0`（允许所有 IP）或 Vercel 的出站 IP 地址。

## 故障排除

如果问题仍然存在：

1. 检查 MongoDB Atlas 用户权限
2. 验证数据库名称是否正确
3. 确认网络访问设置
4. 查看 Vercel 函数日志获取详细错误信息