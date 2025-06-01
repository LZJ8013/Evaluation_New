# CloudBase 部署说明

## CloudBase 部署配置说明

### 问题描述

在 CloudBase 部署过程中遇到多个构建错误：

1. **Node.js 版本过低**：构建环境使用 Node.js 14.17.6，与 Next.js 项目不兼容
2. **插件不存在**：`@cloudbase/framework-plugin-nextjs` 插件在 npm 仓库中不存在

### 解决方案

#### 1. 创建 cloudbaserc.js 配置文件

在项目根目录创建 `cloudbaserc.js` 文件，使用稳定的 website 插件：

```javascript
module.exports = {
  envId: '{{envId}}',
  version: '2.0',
  $schema: 'https://framework-1258016615.tcloudbaseapp.com/schema/latest.json',
  functionRoot: './functions',
  functions: [],
  framework: {
    name: 'evaluation',
    plugins: {
      client: {
        use: '@cloudbase/framework-plugin-website',
        inputs: {
          buildCommand: 'npm run build',
          outputPath: '.next',
          installCommand: 'npm install',
          httpPath: '/'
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