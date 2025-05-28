# 忘记密码功能配置指南

## 功能概述

本系统已集成忘记密码功能，用户可以通过邮箱重置密码。功能包括：

1. **忘记密码页面** (`/forgot-password`) - 用户输入邮箱地址
2. **邮件发送** - 系统发送包含重置链接的邮件
3. **重置密码页面** (`/reset-password`) - 用户通过邮件链接设置新密码

## 配置步骤

### 1. 环境变量配置

复制 `.env.example` 文件为 `.env.local`，并配置以下邮件相关环境变量：

```bash
cp .env.example .env.local
```

### 2. 邮件服务配置

#### Gmail 配置（推荐）

1. 启用两步验证
2. 生成应用专用密码
3. 配置环境变量：

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=your-email@gmail.com
```

#### QQ邮箱配置

1. 开启SMTP服务
2. 获取授权码
3. 配置环境变量：

```env
SMTP_HOST=smtp.qq.com
SMTP_PORT=587
SMTP_USER=your-email@qq.com
SMTP_PASS=your-authorization-code
SMTP_FROM=your-email@qq.com
```

#### 163邮箱配置

1. 开启SMTP服务
2. 获取授权码
3. 配置环境变量：

```env
SMTP_HOST=smtp.163.com
SMTP_PORT=587
SMTP_USER=your-email@163.com
SMTP_PASS=your-authorization-code
SMTP_FROM=your-email@163.com
```

### 3. 其他必需配置

```env
# JWT密钥（用于生成重置令牌）
JWT_SECRET=your-jwt-secret-key-here

# 应用基础URL（用于生成重置链接）
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

## 使用流程

### 用户端操作

1. **访问忘记密码页面**
   - 在登录页面点击"忘记密码？"链接
   - 或直接访问 `/forgot-password`

2. **输入邮箱地址**
   - 输入注册时使用的邮箱地址
   - 点击"发送重置邮件"按钮

3. **检查邮箱**
   - 查收重置密码邮件
   - 点击邮件中的重置链接

4. **设置新密码**
   - 在重置密码页面输入新密码
   - 确认新密码
   - 点击"重置密码"按钮

5. **登录系统**
   - 使用新密码登录系统

### 安全特性

- **令牌有效期**：重置链接有效期为1小时
- **一次性使用**：每个重置链接只能使用一次
- **邮箱验证**：只有注册用户的邮箱才能收到重置邮件
- **密码加密**：新密码使用bcrypt加密存储

## 故障排除

### 常见问题

1. **邮件发送失败**
   - 检查SMTP配置是否正确
   - 确认邮箱服务商的SMTP服务已开启
   - 验证用户名和密码/授权码是否正确

2. **重置链接无效**
   - 检查链接是否已过期（1小时有效期）
   - 确认JWT_SECRET配置正确
   - 验证用户邮箱是否存在于数据库中

3. **页面访问异常**
   - 确认路由配置正确
   - 检查中间件是否影响页面访问

### 调试方法

1. **查看服务器日志**
   ```bash
   npm run dev
   ```

2. **检查网络请求**
   - 使用浏览器开发者工具查看API请求
   - 检查请求参数和响应状态

3. **测试邮件配置**
   - 可以先使用邮件客户端测试SMTP配置
   - 确认防火墙没有阻止SMTP端口

## API 接口

### 发送重置邮件

```http
POST /api/users/forgot-password
Content-Type: application/json

{
  "email": "user@example.com"
}
```

### 重置密码

```http
POST /api/users/reset-password
Content-Type: application/json

{
  "token": "jwt-reset-token",
  "password": "new-password"
}
```

## 注意事项

1. **生产环境部署**
   - 确保使用HTTPS协议
   - 配置正确的NEXT_PUBLIC_BASE_URL
   - 使用强密码作为JWT_SECRET

2. **邮件模板自定义**
   - 可以修改 `/api/users/forgot-password/route.ts` 中的邮件模板
   - 建议添加公司Logo和品牌信息

3. **安全建议**
   - 定期更换JWT_SECRET
   - 监控异常的密码重置请求
   - 考虑添加验证码或其他安全措施