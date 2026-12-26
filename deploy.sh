#!/usr/bin/env bash
# GIE portal: install or update on the server with one command.
#
#   ./deploy.sh                         install the first time, or update (keeps all data)
#   ./deploy.sh status                  what is running, and the site's address
#   ./deploy.sh logs [service]          follow the logs (backend, frontend, nginx, db, backup)
#   ./deploy.sh backup                  back up the database and files now
#   ./deploy.sh restore <file.sql.gz>   put a database backup back (asks first)
#   ./deploy.sh create-admin <email> ["Full Name"]   create an admin, or reset its password
#   ./deploy.sh stop                    stop GIE (data is kept)
#
# First run: creates .env with new random secrets and the site address
# (override with: GIE_HOST=10.100.14.6 GIE_PORT=3003 ./deploy.sh).
# If deploy-data/ holds gie_portal.sql.gz and files.tar.gz (made with
# scripts/export-local-data.sh), they are loaded into the EMPTY database once.
# An existing database is never overwritten by a deploy.
set -euo pipefail

cd "$(dirname "$0")"
ROOT="$(pwd)"
STAMP="$(date +%Y%m%d-%H%M%S)"

bold() { printf '\033[1m%s\033[0m\n' "$*"; }
info() { printf '  %s\n' "$*"; }
warn() { printf '\033[33m  ! %s\033[0m\n' "$*"; }
fail() { printf '\033[31m  x %s\033[0m\n' "$*" >&2; exit 1; }
step() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }

# ---------------------------------------------------------------- checks

command -v docker >/dev/null 2>&1 || fail "Docker is not installed."
docker compose version >/dev/null 2>&1 || fail "Docker Compose v2 is missing (the 'docker compose' command)."
docker info >/dev/null 2>&1 || fail "Can't reach Docker. Run as a user in the 'docker' group, or with sudo."

compose() { docker compose "$@"; }

random_secret() {
  if command -v openssl >/dev/null 2>&1; then openssl rand -hex 32
  else head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n'; fi
}

# ---------------------------------------------------------------- settings (.env)

create_env() {
  local host port
  port="${GIE_PORT:-3003}"
  host="${GIE_HOST:-$(hostname -I 2>/dev/null | awk '{print $1}')}"
  [ -n "$host" ] || host="localhost"
  if [ -t 0 ] && [ -z "${GIE_HOST:-}" ]; then
    read -r -p "  Server address people will use [$host]: " answer || true
    host="${answer:-$host}"
    read -r -p "  Port for GIE [$port]: " answer || true
    port="${answer:-$port}"
  fi
  cat > .env <<EOF
# GIE portal settings, created by deploy.sh on $(date '+%F %T').
# Keep this file private: it holds the passwords and secrets.
# After changing GIE_PORT or GIE_PUBLIC_URL, run ./deploy.sh again (the site is rebuilt).

GIE_PORT=$port
GIE_PUBLIC_URL=http://$host:$port

DB_USER=gie
DB_PASSWORD=$(random_secret)
DB_NAME=gie_portal

JWT_SECRET=$(random_secret)
JWT_EXPIRATION_TIME=12h
AUTH_SECRET=$(random_secret)

# Email for password reset codes (leave empty to turn email off).
EMAIL_SERVICE=
EMAIL_HOST=
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=
EMAIL_PASS=
EMAIL_FROM=
APP_NAME=GIE Portal

# Days kept: database backups, and audit log entries.
BACKUP_KEEP_DAYS=14
AUDIT_RETENTION_DAYS=730
EOF
  chmod 600 .env
  info "Created .env (address http://$host:$port, new random secrets)."
}

load_env() {
  local line key val
  while IFS= read -r line || [ -n "$line" ]; do
    case "$line" in ''|\#*) continue ;; esac
    key="${line%%=*}"; val="${line#*=}"
    val="${val%\"}"; val="${val#\"}"; val="${val%\'}"; val="${val#\'}"
    case "$key" in GIE_PORT|GIE_PUBLIC_URL|DB_USER|DB_PASSWORD|DB_NAME|BACKUP_KEEP_DAYS) export "$key=$val" ;; esac
  done < .env
  GIE_PORT="${GIE_PORT:-3003}"; DB_USER="${DB_USER:-gie}"; DB_NAME="${DB_NAME:-gie_portal}"
  [ -n "${GIE_PUBLIC_URL:-}" ] || fail "GIE_PUBLIC_URL is missing in .env."
  [ -n "${DB_PASSWORD:-}" ] || fail "DB_PASSWORD is missing in .env."
}

# ---------------------------------------------------------------- helpers

running() { [ "$(docker inspect -f '{{.State.Running}}' "$1" 2>/dev/null || true)" = "true" ]; }

psql_db() { compose exec -T db psql -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 "$@"; }

wait_for_db() {
  local i
  for i in $(seq 1 60); do
    if compose exec -T db pg_isready -U "$DB_USER" -d "$DB_NAME" >/dev/null 2>&1; then return 0; fi
    sleep 2
  done
  fail "The database did not start. See: ./deploy.sh logs db"
}

backup_now() {
  local label="${1:-manual}"
  mkdir -p backups/db backups/files
  if running gie_postgres; then
    local out="backups/db/${DB_NAME}-${label}-${STAMP}.sql.gz"
    compose exec -T db pg_dump -U "$DB_USER" -d "$DB_NAME" --clean --if-exists --no-owner --no-acl | gzip > "$out"
    info "Database backup: $out ($(du -h "$out" | cut -f1))"
  else
    info "No database running yet: nothing to back up."
  fi
  if [ "$label" = "manual" ]; then
    local files="backups/files/files-${STAMP}.tar.gz"
    tar -czf "$files" -C backend uploads storage 2>/dev/null && info "Files backup: $files ($(du -h "$files" | cut -f1))"
  fi
}

# PostgreSQL 17/18 dumps contain a few lines version 16 doesn't understand.
pg16_filter() { sed -e '/^SET transaction_timeout/d' -e '/^\\restrict/d' -e '/^\\unrestrict/d'; }

check_port() {
  local holder
  holder="$(docker ps --filter "publish=$GIE_PORT" --format '{{.Names}}' | grep -v '^gie_nginx$' || true)"
  [ -z "$holder" ] || fail "Port $GIE_PORT is already used by: $holder. Set another GIE_PORT in .env."
  if ! running gie_nginx && command -v ss >/dev/null 2>&1 && ss -tln 2>/dev/null | awk '{print $4}' | grep -qE "[:.]$GIE_PORT\$"; then
    fail "Port $GIE_PORT is already in use on this server. Set another GIE_PORT in .env."
  fi
}

import_bundle_if_empty() {
  local tables
  tables="$(psql_db -tAc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'" | tr -d '[:space:]')"
  local dump="deploy-data/gie_portal.sql.gz" files="deploy-data/files.tar.gz"

  if [ "$tables" != "0" ]; then
    info "Database already has data ($tables tables): kept as it is."
    [ -f "$dump" ] && warn "deploy-data/ was NOT loaded, because the database isn't empty."
    return 0
  fi
  if [ ! -f "$dump" ]; then
    warn "Empty database and no deploy-data/gie_portal.sql.gz: starting with an empty site."
    warn "Create the first admin afterwards: ./deploy.sh create-admin you@example.com \"Your Name\""
    return 0
  fi

  info "Loading the database from $dump ..."
  gunzip -c "$dump" | pg16_filter | psql_db -q >/dev/null
  info "Database loaded."
  if [ -f "$files" ]; then
    if [ -n "$(ls -A backend/uploads 2>/dev/null)" ]; then
      warn "backend/uploads already has files: $files not unpacked."
    else
      info "Unpacking uploaded files from $files ..."
      tar -xzf "$files" -C backend
      info "Files unpacked."
    fi
  fi
  mkdir -p "deploy-data/loaded-$STAMP"
  mv "$dump" "deploy-data/loaded-$STAMP/"
  [ -f "$files" ] && mv "$files" "deploy-data/loaded-$STAMP/"
  info "Moved the loaded data to deploy-data/loaded-$STAMP/ so it isn't loaded twice."
}

wait_for_site() {
  local url="http://127.0.0.1:$GIE_PORT/en" i code
  info "Waiting for the site at $url (the first build can take several minutes) ..."
  for i in $(seq 1 120); do
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$url" 2>/dev/null || true)"
    if [ "$code" = "200" ]; then info "The site answers (HTTP 200)."; return 0; fi
    sleep 5
  done
  compose ps
  compose logs --tail=40 backend frontend nginx || true
  fail "The site did not answer within 10 minutes. The logs above show why."
}

show_status() {
  compose ps
  echo
  info "Website: $GIE_PUBLIC_URL"
  info "Admin:   $GIE_PUBLIC_URL/en/access/identity/gateway"
}

# ---------------------------------------------------------------- commands

cmd="${1:-deploy}"
case "$cmd" in deploy|install|update) ;; *) [ -f .env ] || fail "No .env yet. Run ./deploy.sh first." ;; esac

case "$cmd" in
  deploy|install|update)
    bold "GIE portal deploy ($STAMP)"
    step "1/6 Settings"
    [ -f .env ] || create_env
    load_env
    info "Address: $GIE_PUBLIC_URL   (only port $GIE_PORT is opened)"
    check_port
    mkdir -p backend/uploads backend/storage backups/db backups/files deploy-data

    step "2/6 Backup"
    backup_now "pre-update"

    step "3/6 Database"
    compose up -d db
    wait_for_db
    import_bundle_if_empty

    step "4/6 Build (website and API)"
    compose build --pull

    step "5/6 Start"
    compose up -d --remove-orphans

    step "6/6 Check"
    wait_for_site
    echo
    bold "GIE portal is running."
    show_status
    info "Backups:  backups/db (daily 02:00, kept ${BACKUP_KEEP_DAYS:-14} days), backups/files (weekly)"
    ;;
  status)
    load_env; show_status ;;
  logs)
    shift; compose logs -f --tail=100 "$@" ;;
  backup)
    load_env; bold "Backup"; backup_now manual ;;
  restore)
    load_env
    file="${2:-}"
    [ -n "$file" ] && [ -f "$file" ] || fail "Usage: ./deploy.sh restore backups/db/<file>.sql.gz"
    warn "This replaces the whole GIE database with $file."
    read -r -p "  Type RESTORE to continue: " answer
    [ "$answer" = "RESTORE" ] || fail "Cancelled."
    backup_now "pre-restore"
    compose stop frontend backend
    gunzip -c "$file" | pg16_filter | psql_db -q >/dev/null
    compose up -d
    info "Restored from $file. The previous database is in backups/db (pre-restore)."
    ;;
  create-admin)
    load_env
    shift
    [ -n "${1:-}" ] || fail 'Usage: ./deploy.sh create-admin you@example.com "Full Name"'
    running gie_backend || fail "The backend isn't running. Run ./deploy.sh first."
    if [ -n "${ADMIN_PASSWORD:-}" ]; then
      compose exec -T -e ADMIN_PASSWORD="$ADMIN_PASSWORD" backend node scripts/create-admin.js "$@"
    else
      compose exec -T backend node scripts/create-admin.js "$@"
    fi
    ;;
  stop)
    compose stop; info "GIE stopped. Data is kept; ./deploy.sh starts it again." ;;
  *)
    sed -n '2,12p' "$0"; exit 2 ;;
esac
