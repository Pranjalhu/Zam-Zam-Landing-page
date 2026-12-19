# Zamzam Photo Studio — Landing Page + Admin Panel

A "Royal Gold Glass" landing page: gold logo, 3 photos, 3 big buttons, albums, services and footer, with a mobile-friendly admin panel.

## Admin panel can change

- **Live** tab: visitors online now, last 5 minutes, a 5-minute chart (1 h to 24 h), clicks per button and album, and a feed of recent clicks (refreshes every 5 s).
- **Buttons:** label, link (WhatsApp / Telegram / Instagram / any URL), icon, and look (Golden or Glass). Buttons can be added, removed, reordered or hidden. "Jaldi link badlo" edits all links in one place.
- **Logo, big name, tagline, small badges** (e.g. ⭐ 4.9 Rating), top photos, and the blurred photo background.
- **Albums:** title, optional badge, photos and link. Tapping anywhere on a card opens the link, and those clicks are counted too.
- **Text:** intro, services, bottom box, footer, privacy and terms. **Rang:** colours. **Password:** change the admin password.

Saving a change makes it live within about 0.1 s. Nothing needs a restart.

## Tested

| Test (200 parallel users, 20 s each) | Requests/sec | Avg latency | Errors |
|---|---|---|---|
| Landing page | ~12,400 | 16 ms | 0 |
| Visit counter | ~16,800 | 11 ms | 0 |
| Button click redirect | ~11,600 | 17 ms | 0 |
| Live ping | ~17,000 | 11 ms | 0 |
| Resized photo | ~6,200 | 32 ms | 0 |

Security checks that passed: HTML injection in every text field, `javascript:` links, a non-image upload, path traversal, admin API calls without login or without the admin header, and colour/style injection.

## Deploy on VPS (same VPS as other sites is fine)

This app uses its own name (`zamzam-landing`), port (`3011`) and nginx file, so other sites keep running untouched.

1. Point the domain's DNS **A record** (`@`) and **www** to the VPS IP.
2. **Deploy key**, done once so `git pull` never asks for a token:
   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/zamzam_deploy -N "" -C "zamzam-vps"
   cat ~/.ssh/zamzam_deploy.pub     # add on GitHub: repo → Settings → Deploy keys (read-only)
   cat >> ~/.ssh/config <<'EOF'

   Host github-zamzam
     HostName github.com
     User git
     IdentityFile ~/.ssh/zamzam_deploy
     IdentitiesOnly yes
   EOF
   ssh -o StrictHostKeyChecking=accept-new -T github-zamzam
   ```
3. Install:
   ```bash
   cd /var/www
   git clone git@github-zamzam:Pranjalhu/Zam-Zam-Landing-page.git
   cd Zam-Zam-Landing-page
   sudo bash deploy/setup.sh yourdomain.com
   ```
   This prints the **admin password**. Then open `https://yourdomain.com/admin/` and change the password from the **Password** tab.

- **Update:** `cd /var/www/Zam-Zam-Landing-page && bash deploy/update.sh`
- **Backup:** copy the `data/` folder (settings, photos, stats).
- **Forgot the password:** `rm data/auth.json && pm2 restart zamzam-landing`. The `ADMIN_PASSWORD` in `.env` then works again.
- **Load test on the VPS** (not counted in stats): `npm i --no-save autocannon && node loadtest/run.js http://127.0.0.1:3011`

## Tech

Node.js (≥20) + Express, with JSON-file storage (no database). The page is pre-built in memory and served pre-compressed. Fonts and icons are self-hosted, and uploaded photos get small resized copies. Security: CSP, HSTS, scrypt password hash, login brute-force limit, and per-IP limits on the counters.
