#!/usr/bin/env bash
# Pull latest code from GitHub and restart (settings, photos & stats in data/ are kept)
set -e
cd "$(dirname "$0")/.."
# Ignore any saved GitHub token from other projects (it may not have access to this repo)
git -c credential.helper= pull
npm ci --omit=dev
pm2 restart zamzam-landing --update-env
echo "Updated."
