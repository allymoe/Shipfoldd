#!/usr/bin/env bash
# Nightly backup: compressed Postgres dump, optionally copied to S3-compatible storage.
# Schedule with cron, e.g.:  15 2 * * *  cd /srv/shipfold && ./scripts/backup.sh >> backups/backup.log 2>&1
# Restore:  gunzip -c backups/shipfold-YYYYmmdd-HHMM.sql.gz | psql "$DATABASE_URL"
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL must be set}"
KEEP_DAYS="${BACKUP_KEEP_DAYS:-14}"
mkdir -p backups
FILE="backups/shipfold-$(date -u +%Y%m%d-%H%M).sql.gz"
pg_dump --no-owner --no-privileges "$DATABASE_URL" | gzip -9 > "$FILE"
echo "wrote $FILE ($(du -h "$FILE" | cut -f1))"
if [[ -n "${BACKUP_S3_URI:-}" ]]; then
  aws s3 cp "$FILE" "$BACKUP_S3_URI/" ${S3_ENDPOINT:+--endpoint-url "$S3_ENDPOINT"}
  echo "uploaded to $BACKUP_S3_URI"
fi
find backups -name 'shipfold-*.sql.gz' -mtime +"$KEEP_DAYS" -delete
