#!/usr/bin/env bash
# 一键上传更新到自己的服务器（在本地电脑执行）
# 用法：./deploy/upload.sh 用户名@服务器IP /opt/evaluation-new
# 说明：只同步代码与配置，不会覆盖服务器上的 .env 和数据库数据
set -euo pipefail
cd "$(dirname "$0")/.."

TARGET="${1:-}"
REMOTE_DIR="${2:-/opt/evaluation-new}"

if [ -z "$TARGET" ]; then
  echo "用法：./deploy/upload.sh 用户名@服务器IP [远程目录，默认 /opt/evaluation-new]"
  echo "示例：./deploy/upload.sh root@192.168.1.50 /opt/evaluation-new"
  exit 1
fi

echo "==> 同步代码到 ${TARGET}:${REMOTE_DIR}"
ssh "$TARGET" "mkdir -p '$REMOTE_DIR'"
rsync -az --delete \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude '.git' \
  --exclude '.env' \
  --exclude '.env.local' \
  --exclude 'deploy/backups' \
  --exclude '.DS_Store' \
  --exclude '*.tar.gz' \
  ./ "${TARGET}:${REMOTE_DIR}/"

echo "==> 服务器端重新构建并启动"
ssh "$TARGET" "cd '$REMOTE_DIR' && if [ ! -f .env ]; then cp .env.docker.example .env && echo '已生成 .env，请先修改其中的数据库密码与密钥后重新执行'; exit 1; fi && docker compose up -d --build"

echo "==> 完成。查看状态：ssh ${TARGET} \"cd ${REMOTE_DIR} && docker compose ps\""
