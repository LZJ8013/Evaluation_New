#!/usr/bin/env bash
# MongoDB 数据恢复：从归档文件恢复到当前数据库（会覆盖同名集合）
# 用法：./deploy/restore.sh deploy/backups/Evaluation_New-20261229-120000.archive.gz
set -euo pipefail
cd "$(dirname "$0")/.."
set -a
source .env
set +a

FILE="${1:-}"
if [ -z "$FILE" ] || [ ! -f "$FILE" ]; then
  echo "用法：./deploy/restore.sh <备份文件.archive.gz>"
  exit 1
fi

docker compose exec -T mongo mongorestore \
  --username "$MONGO_USER" \
  --password "$MONGO_PASSWORD" \
  --authenticationDatabase admin \
  --nsInclude "${MONGODB_DB}.*" \
  --drop \
  --archive --gzip < "$FILE"

echo "恢复完成：$FILE"
