#!/usr/bin/env bash
# Pull the latest code, build it next to the running site, then swap it in.
# The site keeps running during the build; only the final restart takes ~1-2 seconds.
# Settings, photos and stats in data/ are never touched.
set -e
cd "$(dirname "$0")/.."
APP_DIR="$(pwd)"
git -c credential.helper= pull
npm ci
set -a; . ./.env; set +a
DATA_DIR="$APP_DIR/data" npm run build
npm run release
pm2 restart ecosystem.config.js --update-env
echo "Updated."
