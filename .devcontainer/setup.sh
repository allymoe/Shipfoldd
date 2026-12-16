#!/usr/bin/env bash
# One-time setup when the codespace / dev container is created:
# environment file, dependencies, database, catalogue import and production build.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -n "${CODESPACE_NAME:-}" ]; then
  PUBLIC_HOST="${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
  APP_URL="https://${PUBLIC_HOST}"
  # Codespaces port forwarding rewrites the browser's Origin header to localhost:3000.
  ACTION_ORIGINS="${PUBLIC_HOST},localhost:3000"
else
  ACTION_ORIGINS=""
  PUBLIC_HOST=""
  APP_URL="http://localhost:3000"
fi

if [ ! -f .env.local ]; then
  ADMIN_PASSWORD="Shipfold-$(openssl rand -hex 6)"
  cat > .env.local <<ENV
APP_URL=${APP_URL}
APP_SECRET=$(openssl rand -base64 48 | tr -d '\n')
DATABASE_URL=postgres://shipfold:shipfold@localhost:5432/shipfold
DATABASE_SSL=false
TRUST_PROXY=true
SERVER_ACTIONS_ALLOWED_ORIGINS=${ACTION_ORIGINS}
STORAGE_DRIVER=local
STORAGE_LOCAL_DIR=./storage
EMAIL_DRIVER=log
EMAIL_FROM="Shipfold <hello@localhost>"
SEED_ADMIN_EMAIL=admin@shipfold.local
SEED_ADMIN_PASSWORD=${ADMIN_PASSWORD}
ENV
  printf 'Shipfold admin login (this codespace only)\n  e-mail:   admin@shipfold.local\n  password: %s\n' "$ADMIN_PASSWORD" > .devcontainer/admin-login.txt
fi

npm ci

echo "Waiting for PostgreSQL…"
for i in $(seq 1 60); do
  node -e "const c=new (require('pg').Client)({connectionString:'postgres://shipfold:shipfold@localhost:5432/shipfold'});c.connect().then(()=>c.end()).then(()=>process.exit(0)).catch(()=>process.exit(1))" && break
  sleep 2
done

npm run db:migrate
npm run db:seed
# The 356 generated catalogue products (idempotent: re-running only updates changed packages).
npx tsx --conditions=react-server scripts/catalog/import-batch.ts \
  "$(node -e "console.log(require('./seed-assets/catalog/manifest.json').map(p=>p.slug).join(','))")"

# next.config reads SERVER_ACTIONS_ALLOWED_ORIGINS at build time.
set -a; . ./.env.local; set +a
npm run build
# postStartCommand can run while this first-time setup is still going, so start the server here too.
bash .devcontainer/start.sh
echo "✔ Shipfold is set up and running on port 3000. Admin login is in .devcontainer/admin-login.txt"
