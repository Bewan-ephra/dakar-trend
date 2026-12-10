#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

BACKUP_DIR="${BACKUP_DIR:-storage/app/backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
DATABASE="${DB_DATABASE:?DB_DATABASE doit être défini}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUTPUT="${BACKUP_DIR}/dakar-trend-${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"
CREDENTIALS_FILE="$(mktemp)"
cleanup() {
  rm -f "$CREDENTIALS_FILE"
}
trap cleanup EXIT
chmod 600 "$CREDENTIALS_FILE"

cat > "$CREDENTIALS_FILE" <<EOF
[client]
host=${DB_HOST:-127.0.0.1}
port=${DB_PORT:-3306}
user=${DB_USERNAME:?DB_USERNAME doit être défini}
password=${DB_PASSWORD:-}
EOF

mysqldump \
  --defaults-extra-file="$CREDENTIALS_FILE" \
  --single-transaction \
  --quick \
  --routines \
  --triggers \
  "$DATABASE" | gzip -c > "$OUTPUT"

find "$BACKUP_DIR" -type f -name 'dakar-trend-*.sql.gz' -mtime "+$RETENTION_DAYS" -delete

echo "Sauvegarde créée : $OUTPUT"
