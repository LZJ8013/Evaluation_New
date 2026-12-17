# 开发日志

## [1.0.1] - 2026-12-17

代码审查后的安全与稳定性修复（保留 `ENABLE_LOGIN_AUTH=false`，不启用网页登录验证，便于调试）。

### 修复

- 修复重置密码 / 管理员修改密码后无法登录的问题：密码哈希统一为 bcrypt，登录校验同时兼容历史 HMAC-SHA512 哈希，旧账号登录成功后自动升级为 bcrypt
- 统一密码重置令牌密钥读取顺序为 `NEXTAUTH_SECRET || JWT_SECRET`，避免不同环境密钥不一致
- 移除 JWT 密钥硬编码默认回退值（中间件、auth、忘记/重置密码），密钥缺失时校验失败或返回配置错误
- `/api/admin/env-check` 对敏感环境变量（`MONGODB_URI`、`NEXTAUTH_SECRET`、`JWT_SECRET`）在服务端脱敏，并补充 `JWT_SECRET`、`NEXT_PUBLIC_BASE_URL`、`ENABLE_LOGIN_AUTH` 检查及数据库名文案修正
- 登录 Cookie 在生产环境启用 `secure`；登录、注册、改密、用户列表等接口不再向客户端返回内部错误详情
- 避免账号枚举：登录失败统一提示“邮箱或密码错误”，忘记密码接口将 SMTP 配置校验提前并对存在/不存在的邮箱返回一致提示
- `/api/check-db` 改用全局缓存的 MongoDB 连接并执行 `ping`，不再单独创建连接，也不再返回数据库错误细节

## [1.0.0] - 2026-12-17

时隔约一年半（2025-06 → 2026-12）重启项目开发，开发环境整体切换到 Trae 国内版并换用新一代大模型，项目重新完成国内化部署与上线验证，正式发布 1.0.0。

### 开发环境

- 开发工具：Trae 海外版 → Trae 国内版，模型能力大幅提升，重新梳理并修复了历史遗留的部署与配置问题
- 本地运行环境：Node.js 22.15.0 / npm 10.9.2，`npm run dev` 默认端口 `3000`
- 依赖镜像：新增项目级 `.npmrc`，npm registry 切换为 `https://registry.npmmirror.com` 并启用 `replace-registry-host=always`，本地与云端构建均走国内源

### 部署迁移（Vercel → 腾讯云开发 CloudBase 云托管）

- 移除 Vercel 部署方案（原 `vercel.json` 已删除），改为腾讯云开发 CloudBase **云托管（容器服务）**
- 新增根目录 `Dockerfile`（多阶段构建，Node 20，`output: 'standalone'`）与 `.dockerignore`，容器监听 `0.0.0.0:3000`
- `Dockerfile` 基础镜像默认使用国内可访问的 `docker.m.daocloud.io/library/node:20-slim`，支持 `--build-arg NODE_IMAGE=...` 覆盖
- 修复 `next.config.js` 末尾重复 `module.exports` 覆盖 `standalone` 等配置的问题
- 数据库连接改为请求时懒加载，构建阶段不再校验 `MONGODB_URI`，无环境变量也可正常构建
- 线上环境：CloudBase 环境 `sporting-rattlesnake-d7a3d30a759`（上海），服务 `evaluation-new`
- 公网访问地址：`https://evaluation-new-367644-14-1528764400.sh.run.tcloudbase.com`

### 数据库

- 原 MongoDB Atlas 集群 `evaluationcluster.zoylzwg.mongodb.net` 已失效（域名 NXDOMAIN），无法连接
- 新建 MongoDB Atlas 集群 `cluster0.8tcvm2j.mongodb.net`，数据库名 `Evaluation_New`，已恢复业务数据：
  - `merchants` 155 条、`users` 4 条、`evaluation_batches` 1 条、`evaluation_entries` 2 条、`evaluation_specialScore` 3 条
  - 参数集合：`params_formulaItems` 11 条、`params_deductionRules` 11 条、`params_gradeThresholds` 5 条
- Atlas **Network Access** 添加 `0.0.0.0/0`（备注 `CloudBase cloudrun access`），放通云托管出口访问
- 本地 `.env.local` 与 CloudBase 环境变量同步更新 `MONGODB_URI`、`MONGODB_DB=Evaluation_New`

### CloudBase 环境变量

已在云托管服务中配置：`MONGODB_URI`、`MONGODB_DB`、`NODE_ENV=production`、`NEXTAUTH_SECRET`、`JWT_SECRET`、`NEXTAUTH_URL`、`NEXT_PUBLIC_BASE_URL`、`ENABLE_LOGIN_AUTH=false`（密钥随机生成，仅保存在环境变量中）。

### 验证结果

- 本地：`/api/check-db` 返回 `All checks passed`，`/login`、`/`、`/api/merchants` 均正常
- 线上：CloudBase 版本 `evaluation-new-005` 正常，`/api/check-db` 数据库连接成功，商户数据接口返回正常

### 文档与项目整理

- 重写 [CLOUDBASE_DEPLOYMENT.md](./CLOUDBASE_DEPLOYMENT.md) 为完整的 CloudBase 云托管部署教程（含控制台步骤、环境变量、常见问题）
- 更新 [ARCHITECTURE.md](./ARCHITECTURE.md) 的项目结构与部署配置说明，同步 [README.md](./README.md) 技术栈与文档链接
- 重写 `scripts/README.md`，与现有数据维护脚本保持一致
- 清理无用文件：仓库中的 `.DS_Store`、旧 Webify 构建日志 `doc/webify-build-log_*.txt`、未使用的 Next.js 模板 SVG（`public/*.svg`，保留 `public/.gitkeep` 占位）、临时测试脚本 `scripts/test-update-merchant.js`

## [0.1.5] - 2026-12-17

- 更新 CloudBase 云托管部署教程
- 版本号由 0.1.4 升级至 0.1.5

## [0.1.4] - 2026-12-17

- 部署方式由 Vercel 切换为腾讯云开发 CloudBase 云托管（新增 `Dockerfile`、`.dockerignore`）
- 移除静态托管插件配置与 `vercel.json`
- 修复 `next.config.js` 配置覆盖问题与数据库连接懒加载
- 项目更名为 `Evaluation_New`（仓库 `github.com:LZJ8013/Evaluation_New`）

## [2.0] - 2024-12

- 数据库整合：`merchant_evaluation` 与 `evaluation` 合并为 `campus_evaluation`（见 [DATABASE_MIGRATION.md](./DATABASE_MIGRATION.md)）
- 评价状态三态管理（completed / draft / pending）与商户编号规则完善
