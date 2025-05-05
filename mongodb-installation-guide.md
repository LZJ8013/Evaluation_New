# MongoDB 本地安装指南

本指南将帮助您在macOS系统上安装和配置MongoDB数据库。

## 安装方法

### 方法一：使用Homebrew安装（推荐）

Homebrew是macOS上最流行的包管理器，使用它安装MongoDB非常简便。

1. **安装Homebrew**（如果尚未安装）
   ```bash
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
   ```

2. **使用Homebrew安装MongoDB社区版**
   ```bash
   brew tap mongodb/brew
   brew install mongodb-community
   ```

3. **启动MongoDB服务**
   ```bash
   brew services start mongodb-community
   ```

### 方法二：手动下载安装

1. **访问MongoDB下载页面**：[https://www.mongodb.com/try/download/community](https://www.mongodb.com/try/download/community)

2. **选择版本和平台**：
   - 选择最新版本
   - 平台选择macOS
   - 包类型选择tgz

3. **下载并解压文件**

4. **创建数据目录**
   ```bash
   sudo mkdir -p /data/db
   sudo chown -R `id -un` /data/db
   ```

5. **将MongoDB的bin目录添加到PATH环境变量**

6. **启动MongoDB服务**
   ```bash
   mongod --dbpath /data/db
   ```

## 验证安装

安装完成后，您可以通过以下命令验证MongoDB是否正确安装：

```bash
# 检查MongoDB版本
mongod --version

# 连接到MongoDB服务
mongo
```

在mongo shell中，您可以执行以下命令来测试数据库：

```javascript
// 显示所有数据库
show dbs

// 创建/使用一个数据库
use mydb

// 插入一条测试数据
db.test.insertOne({name: "测试文档", value: 123})

// 查询数据
db.test.find()
```

## 与Next.js项目集成

在您的Next.js项目中，您可以使用MongoDB Node.js驱动程序或Mongoose ODM来连接MongoDB数据库。

### 安装必要的依赖

```bash
npm install mongodb
# 或者使用Mongoose
npm install mongoose
```

### 使用MongoDB驱动程序的简单连接示例

```javascript
// lib/mongodb.js
import { MongoClient } from 'mongodb'

const uri = 'mongodb://localhost:27017'
const options = {}

let client
let clientPromise

if (process.env.NODE_ENV === 'development') {
  // 在开发模式下重用数据库连接
  if (!global._mongoClientPromise) {
    client = new MongoClient(uri, options)
    global._mongoClientPromise = client.connect()
  }
  clientPromise = global._mongoClientPromise
} else {
  // 在生产环境中为每个请求创建新的连接
  client = new MongoClient(uri, options)
  clientPromise = client.connect()
}

export default clientPromise
```

### 在API路由或服务器组件中使用

```javascript
// app/api/example/route.js
import clientPromise from '@/lib/mongodb'

export async function GET() {
  const client = await clientPromise
  const db = client.db("mydb")
  
  const data = await db.collection("test").find({}).toArray()
  
  return Response.json({ data })
}
```

## 常见问题解决

1. **无法启动MongoDB服务**
   - 检查数据目录权限
   - 确保端口27017未被占用
   - 查看日志文件获取详细错误信息

2. **连接被拒绝**
   - 确认MongoDB服务正在运行
   - 检查防火墙设置
   - 验证连接字符串是否正确

3. **认证失败**
   - 确认用户名和密码正确
   - 检查用户是否有权限访问指定数据库

## 其他资源

- [MongoDB官方文档](https://docs.mongodb.com/)
- [MongoDB Node.js驱动程序文档](https://mongodb.github.io/node-mongodb-native/)
- [Mongoose文档](https://mongoosejs.com/docs/)