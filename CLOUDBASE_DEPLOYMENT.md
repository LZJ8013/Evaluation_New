# CloudBase 部署说明

## 构建错误解决方案

### 问题描述
构建日志显示错误：`Error: Cannot find module 'node:events'`

### 根本原因
- CloudBase 构建环境使用的 Node.js 版本是 14.17.6
- 项目使用的 Next.js 15.3.1 需要 Node.js 18+ 才支持 `node:events` 模块导入语法

### 解决方案

#### 1. 已创建 CloudBase 配置文件
创建了 `cloudbaserc.js` 文件，指定使用 Node.js 18.15：

```javascript
module.exports = {
  envId: '{{envId}}',
  version: '2.0',
  framework: {
    name: 'evaluation',
    plugins: {
      client: {
        use: '@cloudbase/framework-plugin-nextjs',
        inputs: {
          buildCommand: 'npm run build',
          installCommand: 'npm install',
          runtime: 'Nodejs18.15',
          entry: './'
        }
      }
    }
  }
};
```

#### 2. 更新了 package.json
添加了 engines 字段明确指定 Node.js 版本要求：

```json
{
  "engines": {
    "node": ">=18.0.0",
    "npm": ">=8.0.0"
  }
}
```

#### 3. 调整了 Next.js 配置
修改 `next.config.js` 使用 `standalone` 输出模式，支持 API 路由：

```javascript
const nextConfig = {
  output: 'standalone',
  trailingSlash: false,
  images: {
    unoptimized: true
  }
};
```

### 部署步骤

1. **确保环境变量配置**
   - 在 CloudBase 控制台配置必要的环境变量
   - 参考 `.env.example` 文件

2. **推送代码**
   ```bash
   git add .
   git commit -m "Fix CloudBase deployment configuration"
   git push
   ```

3. **触发部署**
   - 在 CloudBase 控制台手动触发部署
   - 或者通过 CI/CD 自动部署

### 验证部署

构建成功后，应该能看到：
- ✅ Node.js 18.15 运行时
- ✅ Next.js 应用成功构建
- ✅ API 路由正常工作
- ✅ 静态资源正确加载

### 故障排除

如果仍然遇到问题：

1. **检查 Node.js 版本**
   确保 CloudBase 使用的是 Node.js 18+

2. **检查环境变量**
   确保所有必需的环境变量都已配置

3. **检查构建日志**
   查看详细的构建日志以识别具体错误

4. **本地测试**
   ```bash
   npm run build
   npm start
   ```

### 相关文档

- [CloudBase Framework 文档](https://docs.cloudbase.net/framework/)
- [Next.js 部署文档](https://nextjs.org/docs/deployment)
- [Node.js 版本兼容性](https://nodejs.org/en/about/releases/)