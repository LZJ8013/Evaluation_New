# syntax=docker/dockerfile:1

# 国内镜像源（默认使用国内可访问的基础镜像；如需切换可通过 --build-arg NODE_IMAGE=... 覆盖）
ARG NODE_IMAGE=docker.m.daocloud.io/library/node:20-slim

# 1. 安装依赖（registry 由项目根目录 .npmrc 指定为 registry.npmmirror.com）
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci

# 2. 构建 Next.js（standalone 产物）
FROM ${NODE_IMAGE} AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# 3. 运行阶段（仅保留 standalone 产物，体积最小）
FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
