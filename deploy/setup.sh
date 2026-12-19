#!/usr/bin/env bash
# One-time setup on Ubuntu VPS.  Usage (inside the project folder):
#   sudo bash deploy/setup.sh yourdomain.com
set -e
DOMAIN="$1"
[ -z "$DOMAIN" ] && { echo "Usage: sudo bash deploy/setup.sh yourdomain.com"; exit 1; }
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"

command -v node >/dev/null || { curl -fsSL https://deb.nodesource.com/setup_20.x | bash -; apt-get install -y nodejs; }
command -v nginx >/dev/null || apt-get install -y nginx
command -v pm2 >/dev/null || npm i -g pm2
command -v certbot >/dev/null || apt-get install -y certbot python3-certbot-nginx

if [ ! -f .env ]; then
  cp .env.example .env
  PW="$(openssl rand -base64 12 | tr -d '/+=')"
  sed -i "s/^ADMIN_PASSWORD=.*/ADMIN_PASSWORD=$PW/" .env
  sed -i "s/^SESSION_SECRET=.*/SESSION_SECRET=$(openssl rand -hex 32)/" .env
  echo ">>> Admin password: $PW   (saved in $APP_DIR/.env)"
fi
PORT="$(grep -E '^PORT=' .env | cut -d= -f2)"; PORT="${PORT:-3011}"

npm ci --omit=dev
mkdir -p data/uploads
chmod 755 "$APP_DIR" "$APP_DIR/data" "$APP_DIR/data/uploads"

sed -e "s#YOUR_DOMAIN#$DOMAIN#g" -e "s#APP_DIR#$APP_DIR#g" -e "s#APP_PORT#$PORT#g" deploy/nginx.conf > /etc/nginx/sites-available/zamzam-landing
ln -sf /etc/nginx/sites-available/zamzam-landing /etc/nginx/sites-enabled/zamzam-landing
nginx -t && systemctl reload nginx

pm2 start ecosystem.config.js || pm2 restart zamzam-landing --update-env
pm2 save
pm2 startup systemd -u "${SUDO_USER:-root}" --hp "$(eval echo ~${SUDO_USER:-root})" >/dev/null || true

certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect || \
  echo ">>> SSL abhi nahi laga — check karein ki domain ka A record is VPS ki IP par hai, phir: sudo certbot --nginx -d $DOMAIN"

echo ">>> Done:  https://$DOMAIN   Admin: https://$DOMAIN/$(grep -E '^ADMIN_PATH=' .env | cut -d= -f2)/"
