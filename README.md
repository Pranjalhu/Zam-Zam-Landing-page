# Zamzam Photo Studio — Landing Page + Admin Panel

**Next.js 16 · React 19 · TypeScript · Tailwind CSS 4**

A "Royal Gold Glass" landing page (gold logo, 3 photos, 3 big buttons, albums, services, footer) with a mobile-friendly admin panel built in React.

## Admin panel (`/admin`)

- **Live:** visitors online now, last 5 minutes, a 5-minute chart (1 h–24 h), clicks per button and album, and recent clicks. Refreshes every 5 s.
- **Stats:** today, 14-day chart, clicks per button and album, a day-wise table, and a reset button.
- **Buttons:** label, link, icon (visual picker) and look (Golden or Glass). Buttons can be added, removed, reordered or hidden. "Jaldi link badlo" edits all links at once, and "Link test karo" opens a link to check it.
- **Logo & Photos:** name, big headline, tagline, small badges, logo, up to 5 photos, and the blurred background.
- **Albums:** tapping anywhere on a card opens the link (clicks are counted). Each album can have a badge, 3 photos and a description.
- **Text, Services, Footer, Rang (colours), Password.**

Saving puts link changes live within about 0.1 s.

## How it's built

| Part | How |
|---|---|
| Public page | React Server Component, pre-rendered as static HTML and rebuilt instantly on save (`revalidatePath`) |
| Admin | React client app (`src/components/admin`) + route handlers under `/api/admin/*` |
| Clicks | `/go/<id>` and `/album/<id>` count the click, then redirect to the latest link |
| Live | Page pings `/api/ping` every 25 s while visible; counted in memory, saved every minute |
| Data | `data/` folder: settings.json, stats.json, live.json, auth.json, uploads/ (no database) |
| Photos | Uploads re-encoded to WebP with sharp; small copies at `/img/<w>/<file>` with srcset |
| Fonts & icons | Self-hosted (no Google/CDN requests) |

## Tested

Run behind nginx, the same setup as on the VPS (200 parallel users, 20 s each):

| Test | Requests/sec | Avg latency | Errors |
|---|---|---|---|
| Landing page | ~8,100 | 24 ms | 0 |
| Resized photo | ~6,500 | 30 ms | 0 |
| Visit counter / live ping / button click | ~1,600–1,700 | ~120 ms | 0 |

1 lakh visitors/day is about 1–2 per second on average, so these numbers leave a very large margin. During an update the site kept serving the whole time; only the final restart caused 1 failed request.

Security checks that passed: script injection in every field, `javascript:` links, a fake (non-image) upload, path traversal, admin API calls without login or without the admin header, colour/style/icon injection, unknown extra fields (dropped), and password change logging out other devices.

## Deploy on the VPS (other sites keep running)

This app uses its own name (`zamzam-landing`), port (`3011`) and nginx file.

1. Point DNS **A** records for `@` and `www` to the VPS IP.
2. **Deploy key**, done once so updates never ask for a token:
   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/zamzam_deploy -N "" -C "zamzam-vps"
   cat ~/.ssh/zamzam_deploy.pub    # GitHub repo → Settings → Deploy keys → Add (read-only)
   cat >> ~/.ssh/config <<'EOC'

   Host github-zamzam
     HostName github.com
     User git
     IdentityFile ~/.ssh/zamzam_deploy
     IdentitiesOnly yes
   EOC
   ssh -o StrictHostKeyChecking=accept-new -T github-zamzam
   ```
3. Install (prints the admin password at the end):
   ```bash
   cd /var/www
   git clone git@github-zamzam:Pranjalhu/Zam-Zam-Landing-page.git
   cd Zam-Zam-Landing-page
   sudo bash deploy/setup.sh yourdomain.com
   ```

- **Update:** `cd /var/www/Zam-Zam-Landing-page && bash deploy/update.sh`. It builds next to the live site, then swaps the new build in.
- **Backup:** copy the `data/` folder.
- **Forgot the password:** `rm data/auth.json && pm2 restart zamzam-landing`. The `ADMIN_PASSWORD` in `.env` then works again.
- **Load test on the VPS** (not counted in stats): `HOST_HEADER=yourdomain.com node loadtest/run.mjs http://127.0.0.1:80`

## Develop

```bash
npm ci
cp .env.example .env   # set ADMIN_PASSWORD
npm run dev            # http://localhost:3011
npm run typecheck
```
