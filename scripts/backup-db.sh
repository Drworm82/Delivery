#!/usr/bin/env bash
# backup-db.sh — timestamped gzip PostgreSQL backup via Docker
# Usage: ./scripts/backup-db.sh
#
# Requires: docker exec access to the postgres container
#
# Restore:
#   gunzip -c backups/tiendita_20260517_143000.sql.gz | docker exec -i tiendita_postgres psql -U tiendita tiendita
#
set -eo pipefail

BACKUP_DIR="/srv/tiendita/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DB_NAME="tiendita"
DB_USER="tiendita"
CONTAINER="tiendita_postgres"
FILENAME="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "📀 Backing up $DB_NAME from container $CONTAINER..."

docker exec "$CONTAINER" \
  pg_dump -U "$DB_USER" "$DB_NAME" \
  | gzip > "$FILENAME"

echo "✅ Backup created: $FILENAME"
echo "   Size: $(du -h "$FILENAME" | cut -f1)"
