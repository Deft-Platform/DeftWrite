#!/usr/bin/env bash
# One-command local DeftWrite: Postgres + migrations + server + web.
# No auth, no deploy — just the app, backed by a real local Postgres.
set -euo pipefail
cd "$(dirname "$0")/.."

export DATABASE_URL="${DATABASE_URL:-postgresql://deftwrite:deftwrite@localhost:5432/deftwrite}"
# Fixed DeftWrite local ports (stable, bookmarkable; dodge the common 5173/3001).
export DEFTWRITE_WEB_PORT="${DEFTWRITE_WEB_PORT:-5280}"
export DEFTWRITE_API_PORT="${DEFTWRITE_API_PORT:-3280}"
export PORT="$DEFTWRITE_API_PORT"
export WEB_URL="http://localhost:$DEFTWRITE_WEB_PORT"

if ! docker info >/dev/null 2>&1; then
  echo "Docker isn't running. Start Docker Desktop, then re-run: bun start" >&2
  exit 1
fi

echo "→ Starting Postgres (deftwrite-db)…"
docker compose up -d postgres

echo "→ Waiting for Postgres to accept connections…"
until docker exec deftwrite-db pg_isready -U deftwrite >/dev/null 2>&1; do sleep 1; done

echo "→ Applying migrations…"
bun run db:migrate

echo "→ Launching server (:$DEFTWRITE_API_PORT) + web…"
echo ""
echo "   ┌──────────────────────────────────────────────┐"
echo "   │  DeftWrite is at  http://localhost:$DEFTWRITE_WEB_PORT        │"
echo "   │  (stable port — safe to bookmark)              │"
echo "   └──────────────────────────────────────────────┘"
echo ""
exec bun run dev:all
