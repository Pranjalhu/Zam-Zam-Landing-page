#!/usr/bin/env bash
# One-time setup on Ubuntu VPS.  Usage (inside the project folder):
#   sudo bash deploy/setup.sh yourdomain.com
set -e
DOMAIN="$1"
[ -z "$DOMAIN" ] && { echo "Usage: sudo bash deploy/setup.sh yourdomain.com"; exit 1; }
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"

# Node.js 20+ is needed for Next.js 16
NODE_MAJOR="$(node -v 2>/dev/null | sed 's/v\([0-9]*\).*/\1/' || echo 0)"
if [ "${NODE_MAJOR:-0}" -lt 20 ]; then curl -fsSL https://deb.nodesource.com/setup_22.x | bash -; apt-get install -y nodejs; fi
command -v nginx >/dev/null || apt-get install -y nginx
command -v pm2 >/dev/null || npm i -g pm2
command -v certbot >/dev/null || apt-get install -y certbot python3-certbot-nginx

if [ ! -f .env ]; then
  cp .env.example .env
  PW="$(openssl rand -base64 12 | tr -d '/+=')"
  sed -i "s/^ADMIN_PASSWORD=.*/ADMIN_PASSWORD=$PW/" .env
  sed -i "s/^SESSION_SECRET=.*/SESSION_SECRET=$(openssl rand -hex 32)/" .env
  sed -i "s#^SITE_URL=.*#SITE_URL=https://$DOMAIN#" .env
  echo ">>> Admin password: $PW   (saved in $APP_DIR/.env)"
fi
PORT="$(grep -E '^PORT=' .env | cut -d= -f2)"; PORT="${PORT:-3011}"
# If another app (e.g. a docker container) already uses this port, pick the next free one
if ss -ltn | grep -q ":$PORT " && ! pm2 describe zamzam-landing >/dev/null 2>&1; then
  while ss -ltn | grep -q ":$PORT "; do PORT=$((PORT+1)); done
  sed -i "s/^PORT=.*/PORT=$PORT/" .env
  echo ">>> Port busy — using free port $PORT"
fi

mkdir -p data/uploads data/cache /var/cache/nginx
echo ">>> Installing packages and building (2-4 minutes)..."
npm ci
set -a; . ./.env; set +a
DATA_DIR="$APP_DIR/data" npm run build
npm run release
chmod 755 "$APP_DIR" "$APP_DIR/data" "$APP_DIR/data/uploads" "$APP_DIR/data/cache"

sed -e "s#YOUR_DOMAIN#$DOMAIN#g" -e "s#APP_DIR#$APP_DIR#g" -e "s#APP_PORT#$PORT#g" deploy/nginx.conf > /etc/nginx/sites-available/zamzam-landing
ln -sf /etc/nginx/sites-available/zamzam-landing /etc/nginx/sites-enabled/zamzam-landing
nginx -t && systemctl reload nginx

pm2 start ecosystem.config.js || pm2 restart ecosystem.config.js --update-env
pm2 save
pm2 startup systemd -u "${SUDO_USER:-root}" --hp "$(eval echo ~${SUDO_USER:-root})" >/dev/null || true

certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect || \
  echo ">>> SSL abhi nahi laga — domain ka A record is VPS ki IP par hona chahiye. Baad me: sudo certbot --nginx -d $DOMAIN -d www.$DOMAIN"

echo ">>> Done:  https://$DOMAIN    Admin: https://$DOMAIN/admin"
