#!/bin/sh
# Runs inside the gie_backup container (see docker-compose.yml).
#   Every day at 02:00:  database  -> /backups/db/gie_portal-YYYYMMDD-HHMM.sql.gz   (kept BACKUP_KEEP_DAYS days)
#   Every Sunday 02:00:  files     -> /backups/files/files-YYYYMMDD.tar.gz         (last 4 kept)
# Restore a database backup with:  ./deploy.sh restore backups/db/<file>.sql.gz
set -u

KEEP_DAYS="${BACKUP_KEEP_DAYS:-14}"
mkdir -p /backups/db /backups/files

backup_db() {
  stamp="$(date +%Y%m%d-%H%M)"
  out="/backups/db/${PGDATABASE}-${stamp}.sql.gz"
  if pg_dump --clean --if-exists --no-owner --no-acl | gzip > "${out}.tmp"; then
    mv "${out}.tmp" "$out"
    echo "$(date '+%F %T') database backup: $out ($(du -h "$out" | cut -f1))"
  else
    rm -f "${out}.tmp"
    echo "$(date '+%F %T') database backup FAILED" >&2
  fi
  find /backups/db -name '*.sql.gz' -mtime "+${KEEP_DAYS}" -delete
}

backup_files() {
  out="/backups/files/files-$(date +%Y%m%d).tar.gz"
  if tar -czf "${out}.tmp" -C /data uploads storage 2>/dev/null; then
    mv "${out}.tmp" "$out"
    echo "$(date '+%F %T') files backup: $out ($(du -h "$out" | cut -f1))"
  else
    rm -f "${out}.tmp"
    echo "$(date '+%F %T') files backup FAILED" >&2
  fi
  ls -1t /backups/files/files-*.tar.gz 2>/dev/null | tail -n +5 | xargs -r rm -f
}

echo "GIE backups: database daily at 02:00 (kept ${KEEP_DAYS} days), files weekly on Sunday."
while true; do
  now="$(date +%s)"
  next="$(date -d "$(date +%F) 02:00" +%s 2>/dev/null || echo 0)"
  [ "$next" -le "$now" ] && next=$((next + 86400))
  # busybox date can't parse the string on some images: fall back to 24 hours from now.
  [ "$next" -le "$now" ] && next=$((now + 86400))
  sleep $((next - now))
  backup_db
  [ "$(date +%u)" = "7" ] && backup_files
done
