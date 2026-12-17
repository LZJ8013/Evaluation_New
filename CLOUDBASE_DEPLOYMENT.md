# 腾讯云开发 CloudBase 云托管部署说明

本项目包含 Next.js SSR 页面和 `/api/*` 后端接口，不能用 CloudBase 的静态网站托管（website 插件）部署，需使用 **云托管（容器服务）**。

## 部署原理

- 项目根目录已提供 `Dockerfile`（多阶段构建，基于 Node.js 20）与 `.dockerignore`
- `next.config.js` 使用 `output: 'standalone'`，镜像内只运行 `.next/standalone/server.js`
- 容器监听 `0.0.0.0:3000`，由云托管网关转发 HTTP 请求
- 数据库连接已改为懒加载，**构建阶段不需要配置 MongoDB 环境变量**，运行时才读取

## 一、推送代码到 GitHub

云托管直接从代码仓库构建镜像，仓库已配置为 `git@github.com:LZJ8013/Evaluation_New.git`，先确保最新代码已推送到 GitHub 仓库 `Evaluation_New`：

```bash
git add .
git commit -m "chore: 配置国内镜像源，完成 CloudBase 国内部署准备"
git push -u origin main
```

## 二、在 CloudBase 控制台创建云托管服务

1. 打开 [腾讯云开发 CloudBase 控制台](https://console.cloud.tencent.com/tcb)，选择或新建环境（按量计费/免费额度以控制台当前政策为准）
2. 进入 **云托管** → **新建服务**
   - 服务名称：`evaluation-new`
   - 部署方式：**代码仓库**（GitHub），选择本仓库，分支 `main`
   - 构建方式：**Dockerfile**（路径 `/Dockerfile`）
   - 监听端口：`3000`
   - 实例规格：`0.5 核 1G` 起步即可；最小实例数建议 `0`（省费用，有冷启动）或 `1`（无冷启动）
3. 配置 **环境变量**（见下表），然后发布版本

### 必需环境变量

| 变量名 | 示例值 | 说明 |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb+srv://user:pass@cluster.mongodb.net/` | MongoDB 连接串 |
| `MONGODB_DB` | `campus_evaluation` | 数据库名 |
| `NEXTAUTH_URL` | `https://<云托管默认域名>` | 生产访问地址 |
| `NEXTAUTH_SECRET` | 随机长字符串 | 认证密钥 |
| `JWT_SECRET` | 随机长字符串 | JWT 签名密钥 |
| `NEXT_PUBLIC_BASE_URL` | `https://<云托管默认域名>` | 用于密码重置邮件链接 |
| `NODE_ENV` | `production` | 运行环境 |

### 可选环境变量

| 变量名 | 示例值 | 说明 |
| --- | --- | --- |
| `ENABLE_LOGIN_AUTH` | `true` | 开启登录鉴权（缺省为关闭） |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | - | 忘记密码邮件服务 |

## 三、验证部署

部署成功后访问云托管提供的公网域名：

- `/login`、`/` 等页面能否正常打开
- `/api/check-db` 返回数据库连接状态（`/admin/env-check` 可查看环境变量自检）

## 四、注意事项

1. **MongoDB 网络可达**：若使用 MongoDB Atlas，需要在 Atlas 的 Network Access 中放通公网访问（云托管出口 IP 不固定），或改用腾讯云 MongoDB 并通过内网连接。
2. **国内镜像源已配置**：
   - 依赖安装：项目根目录 `.npmrc` 已将 npm registry 指向 `https://registry.npmmirror.com`，并启用 `replace-registry-host=always` 替换 `package-lock.json` 中的 registry.npmjs.org 地址，本地和云托管构建都会走国内源
   - Docker 基础镜像：`Dockerfile` 默认使用国内镜像 `docker.m.daocloud.io/library/node:20-slim`，如该镜像不可用可通过 `--build-arg NODE_IMAGE=<可用镜像地址>` 覆盖
3. **页面访问慢或超时**：部分接口查询较重时，可在云托管控制台适当调大实例规格与请求超时时间。
4. **本地验证生产构建**：

```bash
npm run build
npm start
```

或直接验证容器运行时的 standalone 产物：

```bash
cp -R .next/static .next/standalone/.next/static
cp -R public .next/standalone/public
cd .next/standalone && PORT=3000 node server.js
```

## 五、已修复的历史部署问题

- 原 `cloudbaserc.js` 使用 `@cloudbase/framework-plugin-website` 静态托管插件，无法运行 Next.js API 路由，且构建环境 Node 版本过低（报错 `Cannot find module 'node:events'`）—— 已改为云托管 + Dockerfile（Node 20）
- 原 `next.config.js` 末尾重复 `module.exports` 覆盖了 `output: 'standalone'` 等配置 —— 已合并为单一配置
- 原 `src/lib/mongodb.ts`、`src/lib/db.ts`、`src/lib/special-score-entries.ts` 在模块加载时即校验 `MONGODB_URI`，导致无环境变量时构建失败 —— 已改为请求时懒加载连接
