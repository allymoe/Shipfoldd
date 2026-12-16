#!/usr/bin/env bash
# Runs every time the codespace starts: serve the production build on port 3000 in the background.
cd "$(dirname "$0")/.."
if [ ! -f .next/BUILD_ID ]; then echo "No build yet — run: bash .devcontainer/setup.sh"; exit 0; fi
pkill -f "[n]ext start -p 3000" 2>/dev/null || true
nohup npx next start -p 3000 > /tmp/shipfold.log 2>&1 &
echo "Shipfold is starting on port 3000 (log: /tmp/shipfold.log)"
