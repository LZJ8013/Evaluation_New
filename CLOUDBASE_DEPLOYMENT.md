# 腾讯云开发 CloudBase 云托管部署教程

本项目包含 Next.js SSR 页面和 `/api/*` 后端接口，不能用 CloudBase 的静态网站托管（website 插件）部署，需使用 **云托管（容器服务）**。

## 部署原理

- 项目根目录已提供 `Dockerfile`（多阶段构建，基于 Node.js 20）与 `.dockerignore`
- `next.config.js` 使用 `output: 'standalone'`，镜像内只运行 `.next/standalone/server.js`
- 容器监听 `0.0.0.0:3000`，由云托管网关转发 HTTP 请求
- 数据库连接已改为懒加载，**构建阶段不需要配置 MongoDB 环境变量**，运行时才读取
- 国内镜像源已配置：`.npmrc` 使用 `registry.npmmirror.com`，`Dockerfile` 基础镜像默认 `docker.m.daocloud.io/library/node:20-slim`

## 一、准备信息

1. 代码已推送到 GitHub 仓库 `LZJ8013/Evaluation_New` 的 `main` 分支（本地 remote 已配置）
2. 从本地 `.env.local` 中取出 MongoDB 连接串（`MONGODB_URI`）和数据库名（`MONGODB_DB`）
3. 生成两个随机密钥（终端执行一次即可）：

```bash
openssl rand -hex 32
```

`NEXTAUTH_SECRET` 和 `JWT_SECRET` 建议填**同一个**随机值（代码中登录鉴权用 `NEXTAUTH_SECRET`，重置密码用 `JWT_SECRET`，保持一致可避免签名不匹配）。

## 二、在 CloudBase 控制台创建环境

1. 打开 [腾讯云开发 CloudBase 控制台](https://console.cloud.tencent.com/tcb) 并登录腾讯云账号
2. 按提示开通云开发，**新建环境**：
   - 地域：选择国内地域（如 `上海` 或 `广州`）
   - 套餐：按量计费（或使用当前可用的免费额度）
3. 创建完成后记下环境 ID（形如 `evaluation-xxxxxxxxxxxx`）

## 三、新建云托管服务

进入该环境 → 左侧 **云托管** → **新建服务**，按下表填写：

| 配置项 | 填写值 |
| --- | --- |
| 服务名称 | `evaluation-new` |
| 部署方式 | 代码仓库（GitHub） |
| 代码仓库 | 首次使用需授权 GitHub 并选择 `LZJ8013/Evaluation_New`（私有仓库需授予访问权限），分支 `main` |
| 构建方式 | Dockerfile，路径 `/Dockerfile`，构建上下文为仓库根目录 |
| 监听端口 | `3000` |
| 实例规格 | `0.5 核 1G` 起步即可 |
| 最小实例数 | `0`（省费用，有冷启动）或 `1`（无冷启动） |
| 公网访问 | 开启 |

> 若控制台要求先选择“代码部署/镜像部署”，请选择**代码部署**并关联上述 GitHub 仓库。

## 四、配置环境变量

进入服务 → **配置 / 环境变量**，逐条添加后保存：

### 必需环境变量

| 变量名 | 填写值 | 说明 |
| --- | --- | --- |
| `MONGODB_URI` | 本地 `.env.local` 中的连接串 | 形如 `mongodb+srv://user:pass@cluster.mongodb.net/campus_evaluation?...` |
| `MONGODB_DB` | `campus_evaluation` | 数据库名 |
| `NODE_ENV` | `production` | 运行环境 |
| `NEXTAUTH_SECRET` | 第一步生成的随机值 | 登录鉴权 / JWT 签名密钥 |
| `JWT_SECRET` | 同上同一随机值 | 密码重置 JWT 密钥 |
| `NEXTAUTH_URL` | `https://<云托管公网域名>` | 发布后拿到的默认域名，见第五步 |
| `NEXT_PUBLIC_BASE_URL` | `https://<云托管公网域名>` | 用于忘记密码邮件里的重置链接 |

### 可选环境变量

| 变量名 | 示例值 | 说明 |
| --- | --- | --- |
| `ENABLE_LOGIN_AUTH` | `true` | 开启登录鉴权（缺省为关闭） |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | 如 `smtp.qq.com` / `587` 等 | 忘记密码邮件服务，国内建议用 QQ 邮箱或 163 邮箱 |

> `NEXTAUTH_URL` 和 `NEXT_PUBLIC_BASE_URL` 可以先填临时占位（如 `http://localhost:3000`），首次构建拿到公网域名后再改回真实域名并重新发布。

## 五、发布并获取公网域名

1. 保存环境变量后，点击 **发布版本 / 部署**，等待构建日志完成（首次约数分钟）
2. 部署成功后，在服务详情页复制 **公网访问域名**（形如 `https://evaluation-new-xxxxxx.sh.run.tcloudbase.com` 或 `https://xxxx.tcloudbaseapp.com`）
3. 回到 **环境变量**，把 `NEXTAUTH_URL`、`NEXT_PUBLIC_BASE_URL` 改为该域名（带 `https://`，结尾不带 `/`），保存并**重新发布**让变量生效

## 六、验证部署

访问公网域名检查：

- `/login`、`/` 页面能否正常打开
- `/api/check-db` 返回数据库连接状态
- `/admin/env-check` 查看环境变量自检结果（缺哪个变量会标红）

## 七、常见问题排查

1. **构建时拉取 GitHub 代码失败**：在云托管服务的代码源设置里重新授权 GitHub，确认已选择 `LZJ8013/Evaluation_New` 且分支为 `main`
2. **Docker 基础镜像拉取失败**：`Dockerfile` 默认使用 `docker.m.daocloud.io/library/node:20-slim`，若不可用可把该地址改成其他可访问的国内镜像源（或 Docker Hub `node:20-slim`）
3. **npm 依赖安装失败**：项目 `.npmrc` 已指向 `https://registry.npmmirror.com` 并启用 `replace-registry-host=always`，如仍失败可查看构建日志中的具体报错包
4. **MongoDB 连接超时 / 数据库查询失败**：本项目使用 MongoDB Atlas，需在 Atlas 控制台 **Network Access** 中添加 `0.0.0.0/0` 放通公网（云托管出口 IP 不固定）；也可改用腾讯云 MongoDB 并通过内网连接
5. **页面能打开但接口很慢或超时**：部分统计查询较重，可在控制台适当调大实例规格与请求超时时间
6. **登录后跳转异常**：检查 `NEXTAUTH_URL` 是否与公网域名完全一致（含 `https://`、无结尾 `/`），修改后需重新发布
7. **容器端口**：必须为 `3000`，与 `Dockerfile` 中 `EXPOSE 3000` 一致

## 八、本地验证

本地验证生产构建：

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

## 九、已修复的历史部署问题

- 原 `cloudbaserc.js` 使用 `@cloudbase/framework-plugin-website` 静态托管插件，无法运行 Next.js API 路由，且构建环境 Node 版本过低（报错 `Cannot find module 'node:events'`）—— 已改为云托管 + Dockerfile（Node 20）
- 原 `next.config.js` 末尾重复 `module.exports` 覆盖了 `output: 'standalone'` 等配置 —— 已合并为单一配置
- 原 `src/lib/mongodb.ts`、`src/lib/db.ts`、`src/lib/special-score-entries.ts` 在模块加载时即校验 `MONGODB_URI`，导致无环境变量时构建失败 —— 已改为请求时懒加载连接
