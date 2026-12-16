#!/bin/sh
# Release step for a fresh or existing database (run before each deploy, e.g. Railway pre-deploy).
# Safe to repeat: migrations are tracked, the seed skips existing rows,
# and the catalogue import only re-uploads packages whose contents changed.
set -e
cd "$(dirname "$0")/.."
echo "→ migrations"; npm run -s db:migrate
echo "→ seed (launch products, categories, admin account)"; npm run -s db:seed
if [ "${IMPORT_CATALOGUE:-true}" = "true" ]; then
  echo "→ catalogue import"
  npx tsx --conditions=react-server scripts/catalog/import-batch.ts \
    "$(node -e "console.log(require('./seed-assets/catalog/manifest.json').map(p=>p.slug).join(','))")"
fi
if [ "${IMPORT_CATALOGUE:-true}" = "true" ]; then
  echo "→ card thumbnails"
  npx tsx --conditions=react-server scripts/catalog/attach-cards.ts
fi
echo "✔ release complete"
