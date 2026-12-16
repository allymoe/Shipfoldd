#!/usr/bin/env bash
# Runs every time the codespace starts (and at the end of first-time setup):
# serve the production build on port 3000 in the background.
cd "$(dirname "$0")/.."
if [ ! -f .next/BUILD_ID ]; then echo "Shipfold: first-time setup is still running; it starts the server when it finishes."; exit 0; fi
# the server process renames itself "next-server", so stop either form
pkill -f "[n]ext-server" 2>/dev/null || true
pkill -f "[n]ext start -p 3000" 2>/dev/null || true
sleep 1
setsid nohup npx next start -p 3000 > /tmp/shipfold.log 2>&1 < /dev/null &
echo "Shipfold is starting on port 3000 (log: /tmp/shipfold.log)"
