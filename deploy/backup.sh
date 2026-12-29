#!/usr/bin/env bash
# MongoDB 数据备份：导出为压缩归档到 deploy/backups/
# 用法：./deploy/backup.sh
set -euo pipefail
cd "$(dirname "$0")/.."
set -a
source .env
set +a

mkdir -p deploy/backups
STAMP="$(date +%Y%m%d-%H%M%S)"
FILE="deploy/backups/${MONGODB_DB}-${STAMP}.archive.gz"

docker compose exec -T mongo mongodump \
  --username "$MONGO_USER" \
  --password "$MONGO_PASSWORD" \
  --authenticationDatabase admin \
  --db "$MONGODB_DB" \
  --archive --gzip > "$FILE"

echo "备份完成：$FILE ($(du -h "$FILE" | cut -f1))"
# 只保留最近 30 份备份
ls -1t deploy/backups/*.archive.gz 2>/dev/null | tail -n +31 | xargs -r rm -f
