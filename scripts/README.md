# 测试数据说明

本目录包含用于商户评估系统的测试数据脚本。

## 测试数据内容

### 商户数据

已插入的商户测试数据包括以下5个商户：

1. **阳光超市** - 零售类别，状态为活跃
2. **星辰咖啡** - 餐饮类别，状态为活跃
3. **科技电器** - 电子产品类别，状态为待定
4. **健康药房** - 医药类别，状态为活跃
5. **时尚服饰** - 服装类别，状态为非活跃

### 用户数据

已插入的用户测试数据包括以下4个用户：

1. **管理员** - admin@example.com / password123
2. **经理** - manager@example.com / password123
3. **普通用户** - user@example.com / password123
4. **非活跃用户** - inactive@example.com / password123 (账户已禁用)

## 使用方法

### 运行测试数据脚本

如果需要重新插入测试数据，可以运行以下命令：

```bash
node scripts/insert-test-data.js
```

注意：运行此脚本会先清空现有的商户和用户数据，然后插入测试数据。

### 验证数据

插入数据后，可以通过以下方式验证：

1. 访问 [http://localhost:3000/mongodb-status](http://localhost:3000/mongodb-status) 检查MongoDB连接状态
2. 使用上述用户凭据登录系统
3. 登录后访问商户列表和用户列表页面查看数据

## 数据模型

测试数据符合系统中定义的数据模型：

- `src/models/merchant.ts` - 商户数据模型
- `src/models/user.ts` - 用户数据模型