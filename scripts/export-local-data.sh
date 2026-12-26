#!/usr/bin/env bash
# Packs the GIE content on THIS machine (development) for the server's first install:
#   deploy-data/gie_portal.sql.gz   the database (pages, news, publications, users, ...)
#   deploy-data/files.tar.gz        backend/uploads + backend/storage (images, PDFs)
#
# Run from the project folder (Git Bash on Windows, or Linux/macOS):
#   ./scripts/export-local-data.sh
# Reads the database settings from backend/.env. Set PG_DUMP=/path/to/pg_dump if it isn't found.
# Then copy deploy-data/ into the project folder on the server and run ./deploy.sh there.
set -euo pipefail
cd "$(dirname "$0")/.."

env_value() { grep -E "^$1=" backend/.env 2>/dev/null | tail -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//" -e 's/[[:space:]]*$//'; }

[ -f backend/.env ] || { echo "backend/.env not found."; exit 1; }
DB_HOST="$(env_value DB_HOST)"; DB_HOST="${DB_HOST:-localhost}"
DB_PORT="$(env_value DB_PORT)"; DB_PORT="${DB_PORT:-5432}"
DB_USER="$(env_value DB_USER)"; DB_USER="${DB_USER:-postgres}"
DB_NAME="$(env_value DB_NAME)"; DB_NAME="${DB_NAME:-gie_portal}"
export PGPASSWORD="$(env_value DB_PASSWORD)"

PG_DUMP="${PG_DUMP:-$(command -v pg_dump || true)}"
if [ -z "$PG_DUMP" ]; then
  for c in "/c/Program Files/PostgreSQL"/*/bin/pg_dump.exe /usr/lib/postgresql/*/bin/pg_dump; do
    [ -x "$c" ] && PG_DUMP="$c"
  done
fi
[ -n "$PG_DUMP" ] || { echo "pg_dump not found. Set PG_DUMP=/path/to/pg_dump."; exit 1; }

mkdir -p deploy-data
echo "Database $DB_NAME on $DB_HOST:$DB_PORT, using $("$PG_DUMP" --version)"
# No --clean: the server loads this only into an empty database.
"$PG_DUMP" -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" --no-owner --no-acl \
  | gzip > deploy-data/gie_portal.sql.gz
echo "  deploy-data/gie_portal.sql.gz  ($(du -h deploy-data/gie_portal.sql.gz | cut -f1))"

mkdir -p backend/uploads backend/storage
tar -czf deploy-data/files.tar.gz -C backend uploads storage
echo "  deploy-data/files.tar.gz       ($(du -h deploy-data/files.tar.gz | cut -f1))"

echo
echo "Next: copy deploy-data/ into the project folder on the server, then run ./deploy.sh there."
echo "  e.g. scp -r deploy-data server-mom@<server-ip>:~/gie-portal/"
