#!/bin/bash
# Backup diário do SQLite — agende no cron:
# 0 3 * * * /caminho/cavfoxy-atelie/backup-db.sh
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
BACKUP_DIR="$DIR/backups"
mkdir -p "$BACKUP_DIR"
STAMP=$(date +%Y%m%d)
# Cópia consistente mesmo com WAL ativo
sqlite3 "$DIR/data/cavfoxy.db" ".backup '$BACKUP_DIR/cavfoxy-$STAMP.db'"
# Mantém últimos 30 dias
ls -t "$BACKUP_DIR"/cavfoxy-*.db | tail -n +31 | xargs -r rm
# Opcional: enviar pro Cloudflare R2 (descomente e configure rclone)
# rclone copy "$BACKUP_DIR/cavfoxy-$STAMP.db" r2:seu-bucket/atelie/
