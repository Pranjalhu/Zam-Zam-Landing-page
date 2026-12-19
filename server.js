require('./lib/env')();
const express = require('express');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
const store = require('./lib/store');
const auth = require('./lib/auth');
const live = require('./lib/live');
const { render, safeUrl } = require('./lib/render');

const PORT = Number(process.env.PORT || 3000);
const ADMIN_PATH = '/' + String(process.env.ADMIN_PATH || 'admin').replace(/^\/+|\/+$/g, '');

const app = express();
app.disable('x-powered-by');
app.disable('etag');
app.set('trust proxy', 'loopback'); // real visitor IP + https flag come from nginx

// ---------- Security headers ----------
// Visit counter + live ping (every 25 s while the tab is visible, stops after ~17 min)
const BEACON = "(function(){var s;try{s=sessionStorage.getItem('zz_sid');if(!s){s=Math.random().toString(36).slice(2,12);sessionStorage.setItem('zz_sid',s)}}catch(e){s=Math.random().toString(36).slice(2,12)}function p(u){try{navigator.sendBeacon?navigator.sendBeacon(u):fetch(u,{method:'POST',keepalive:true})}catch(e){}}p('/api/hit?s='+s);var n=0,t=setInterval(function(){if(document.visibilityState==='visible'){p('/api/ping?s='+s);if(++n>40)clearInterval(t)}},25000);document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&n<=40)p('/api/ping?s='+s)})})();";
const BEACON_HASH = "'sha256-" + crypto.createHash('sha256').update(BEACON).digest('base64') + "'";
const CSP_PUBLIC = `default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src ${BEACON_HASH}; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`;
const CSP_ADMIN = "default-src 'self'; img-src 'self' https: data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  });
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

// ---------- Cached public page (one copy per domain: with/without www) ----------
const pages = new Map();
store.onChange(() => pages.clear());
function getPage(base) {
  let p = pages.get(base);
  if (p) return p;
  const html = render(store.getSettings(), base).replace(/<script>[\s\S]*?<\/script>/, `<script>${BEACON}</script>`);
  p = {
    html: Buffer.from(html),
    gz: zlib.gzipSync(html, { level: 9 }),
    br: zlib.brotliCompressSync(html),
    etag: '"' + crypto.createHash('sha1').update(html).digest('base64').slice(0, 20) + '"',
  };
  if (pages.size > 20) pages.clear();
  pages.set(base, p);
  return p;
}

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|curl|wget|python|autocannon/i;
const HOST_OK = /^[a-z0-9.-]{1,100}(:\d{1,5})?$/i;

app.get('/', (req, res) => {
  const host = HOST_OK.test(req.headers.host || '') ? req.headers.host.toLowerCase() : 'localhost';
  const page = getPage(`${req.secure ? 'https' : 'http'}://${host}`);
  res.set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', ETag: page.etag, Vary: 'Accept-Encoding', 'Content-Security-Policy': CSP_PUBLIC });
  if (req.headers['if-none-match'] === page.etag) return res.status(304).end();
  const ae = req.headers['accept-encoding'] || '';
  if (/\bbr\b/.test(ae)) { res.set('Content-Encoding', 'br'); return res.end(page.br); }
  if (/\bgzip\b/.test(ae)) { res.set('Content-Encoding', 'gzip'); return res.end(page.gz); }
  res.end(page.html);
});

// Per-IP limiter (in memory) for counters and login
function limiter(max, windowMs) {
  const m = new Map();
  setInterval(() => m.clear(), windowMs).unref();
  return (key) => { const n = (m.get(key) || 0) + 1; m.set(key, n); return n > max; };
}
const hitLimited = limiter(30, 60 * 1000);

// Visitor counter (sent by the page's tiny script — bots without JS aren't counted)
app.post('/api/hit', (req, res) => {
  const ua = req.headers['user-agent'] || '';
  if (!BOT.test(ua) && !hitLimited(req.ip)) { store.recordView(req.ip || '', ua); live.visit(String(req.query.s || '')); }
  res.status(204).end();
});

// Live ping: "this visitor still has the page open"
const pingLimited = limiter(20, 60 * 1000);
app.post('/api/ping', (req, res) => {
  if (!BOT.test(req.headers['user-agent'] || '') && !pingLimited(req.ip)) live.ping(String(req.query.s || ''));
  res.status(204).end();
});

// Button click → count → redirect to the link set in admin (always the latest link)
const clickLimited = limiter(60, 60 * 1000);
app.get('/go/:id', (req, res) => {
  const b = (store.getSettings().buttons || []).find((x) => x.id === req.params.id && x.enabled !== false);
  res.set({ 'Cache-Control': 'no-store, max-age=0', 'X-Robots-Tag': 'noindex' });
  const url = b ? safeUrl(b.url) : '#';
  if (!b || url === '#') return res.redirect(302, '/'); // broken link: don't count a click
  if (!BOT.test(req.headers['user-agent'] || '') && !clickLimited(req.ip)) { store.recordClick(b.id); live.click(b.id); }
  res.redirect(302, url);
});

// Album "Check Demo" links → counted the same way as buttons (id: album:<id>)
app.get('/album/:id', (req, res) => {
  const c = (store.getSettings().collages.items || []).find((x) => x.id === req.params.id);
  res.set({ 'Cache-Control': 'no-store, max-age=0', 'X-Robots-Tag': 'noindex' });
  const url = c ? safeUrl(c.url) : '#';
  if (!c || url === '#') return res.redirect(302, '/');
  if (!BOT.test(req.headers['user-agent'] || '') && !clickLimited(req.ip)) { store.recordClick('album:' + c.id); live.click('album:' + c.id); }
  res.redirect(302, url);
});

// Resized copies of uploaded photos (phones get small files, made once then cached on disk)
const IMG_W = new Set([240, 360, 480, 720]);
const CACHE_DIR = path.join(store.DATA_DIR, 'cache');
fs.mkdirSync(CACHE_DIR, { recursive: true });
const inflight = new Map();
app.get('/img/:w/:file', async (req, res) => {
  const w = Number(req.params.w), file = req.params.file;
  const src = path.join(store.UPLOAD_DIR, file);
  if (!IMG_W.has(w) || !/^[a-z0-9]+\.(webp|jpg|png)$/.test(file) || !fs.existsSync(src)) return res.status(404).end();
  const out = path.join(CACHE_DIR, w + '-' + file.replace(/\.\w+$/, '.webp'));
  const send = () => res.sendFile(out, { maxAge: '365d', immutable: true, headers: { 'Content-Type': 'image/webp' } });
  if (fs.existsSync(out)) return send();
  if (!sharp) return res.sendFile(src, { maxAge: '365d', immutable: true });
  try {
    if (!inflight.has(out)) {
      inflight.set(out, sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer()
        .then((buf) => { const tmp = out + '.' + process.pid + '.tmp'; fs.writeFileSync(tmp, buf); fs.renameSync(tmp, out); })
        .finally(() => inflight.delete(out)));
    }
    await inflight.get(out);
    send();
  } catch { res.sendFile(src, { maxAge: '1h' }); }
});

app.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nDisallow: ${ADMIN_PATH}/\nDisallow: /go/\n`));
app.get('/healthz', (req, res) => res.json({ ok: true }));

let sharp = null;
try { sharp = require('sharp'); } catch { console.warn('sharp not available — images stored as uploaded'); }

// Every album needs a stable id for click counting (/album/<id>)
function giveAlbumIds(items) {
  const used = new Set();
  for (const c of items) {
    c.id = String(c.id || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
    if (!c.id || used.has(c.id)) c.id = crypto.randomBytes(4).toString('hex');
    used.add(c.id);
  }
}
{
  const s = store.getSettings();
  const before = JSON.stringify(s.collages.items.map((c) => c.id));
  giveAlbumIds(s.collages.items);
  if (JSON.stringify(s.collages.items.map((c) => c.id)) !== before) store.saveSettings(s);
}

// Self-hosted fonts + icon font for admin (no third-party CDNs)
const FONT_DIRS = ['poppins', 'playfair-display', 'great-vibes', 'cinzel'].map((f) => path.join(path.dirname(require.resolve(`@fontsource/${f}/package.json`)), 'files'));
app.get('/assets/fonts/:file', (req, res) => {
  const name = req.params.file;
  if (!/^[a-z0-9-]+\.woff2$/.test(name)) return res.status(404).end();
  for (const d of FONT_DIRS) {
    const f = path.join(d, name);
    if (fs.existsSync(f)) return res.sendFile(f, { maxAge: '365d', immutable: true, headers: { 'Access-Control-Allow-Origin': '*' } });
  }
  res.status(404).end();
});
app.use('/assets/fa', express.static(path.dirname(require.resolve('@fortawesome/fontawesome-free/package.json')), { maxAge: '30d', index: false }));

// Uploaded images (nginx serves these directly in production; this is the fallback)
app.use('/uploads', express.static(store.UPLOAD_DIR, { maxAge: '365d', immutable: true, index: false }));

// ---------- Admin ----------
app.use(ADMIN_PATH, compression(), (req, res, next) => {
  res.set({ 'Content-Security-Policy': CSP_ADMIN, 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' });
  next();
});
app.use(cookieParser());
const COOKIE = 'zz_admin';

function requireAuth(req, res, next) {
  if (!auth.checkToken(req.cookies[COOKIE])) return res.status(401).json({ error: 'login required' });
  if (req.method !== 'GET' && req.headers['x-admin'] !== '1') return res.status(403).json({ error: 'bad request' });
  next();
}
const loginLimited = limiter(10, 15 * 60 * 1000);

app.post(ADMIN_PATH + '/api/login', express.json({ limit: '10kb' }), (req, res) => {
  if (loginLimited(req.ip)) return res.status(429).json({ error: 'Bahut galat try. 15 minute baad try karein.' });
  if (!auth.verifyPassword(String((req.body && req.body.password) || ''))) return res.status(401).json({ error: 'Galat password' });
  res.cookie(COOKIE, auth.makeToken(), { httpOnly: true, sameSite: 'strict', secure: req.secure, path: ADMIN_PATH, maxAge: 30 * 24 * 3600 * 1000 });
  res.json({ ok: true });
});
app.post(ADMIN_PATH + '/api/logout', (req, res) => { res.clearCookie(COOKIE, { path: ADMIN_PATH }); res.json({ ok: true }); });
app.post(ADMIN_PATH + '/api/password', requireAuth, express.json({ limit: '10kb' }), (req, res) => {
  const { current, next } = req.body || {};
  if (loginLimited(req.ip)) return res.status(429).json({ error: 'Bahut try ho gaye, 15 minute baad.' });
  if (!auth.verifyPassword(String(current || ''))) return res.status(400).json({ error: 'Purana password galat hai' });
  if (String(next || '').length < 8) return res.status(400).json({ error: 'Naya password kam se kam 8 characters ka ho' });
  auth.setPassword(String(next));
  // All old logins (other phones) are logged out; this device gets a fresh login
  res.cookie(COOKIE, auth.makeToken(), { httpOnly: true, sameSite: 'strict', secure: req.secure, path: ADMIN_PATH, maxAge: 30 * 24 * 3600 * 1000 });
  res.json({ ok: true });
});

app.get(ADMIN_PATH + '/api/me', (req, res) => res.json({ loggedIn: auth.checkToken(req.cookies[COOKIE]) }));
app.get(ADMIN_PATH + '/api/settings', requireAuth, (req, res) => res.json(store.getSettings()));
app.put(ADMIN_PATH + '/api/settings', requireAuth, express.json({ limit: '1mb' }), (req, res) => {
  const s = req.body;
  if (!s || typeof s !== 'object' || !Array.isArray(s.buttons)) return res.status(400).json({ error: 'invalid' });
  // Each button needs a unique, URL-safe id (used in /go/<id> for click counting)
  const seen = new Set();
  for (const b of s.buttons) {
    b.id = String(b.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30) || crypto.randomBytes(3).toString('hex');
    while (seen.has(b.id)) b.id += '-' + crypto.randomBytes(2).toString('hex');
    seen.add(b.id);
    b.url = String(b.url || '').trim();
    b.label = String(b.label || '').slice(0, 60);
    b.style = b.style === 'gold' ? 'gold' : 'glass';
  }
  if (s.collages && Array.isArray(s.collages.items)) giveAlbumIds(s.collages.items);
  res.json(store.saveSettings(s));
});
app.post(ADMIN_PATH + '/api/reset-settings', requireAuth, (req, res) => res.json(store.resetSettings()));
app.get(ADMIN_PATH + '/api/stats', requireAuth, (req, res) => res.json(store.getStats()));
app.get(ADMIN_PATH + '/api/live', requireAuth, (req, res) => res.json(live.snapshot()));
app.post(ADMIN_PATH + '/api/reset-stats', requireAuth, (req, res) => { store.resetStats(); res.json({ ok: true }); });

// Image upload: resized + converted to WebP so pages stay light for mobile visitors
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1 } });
app.post(ADMIN_PATH + '/api/upload', requireAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'File nahi mili' });
    const name = Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
    let out, ext;
    if (sharp) {
      const max = Math.min(Math.max(Number(req.query.max) || 1400, 200), 2000);
      out = await sharp(req.file.buffer, { limitInputPixels: 80e6 }).rotate().resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
      ext = '.webp';
    } else {
      const m = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[req.file.mimetype];
      if (!m) return res.status(400).json({ error: 'Sirf JPG/PNG/WebP' });
      out = req.file.buffer; ext = m;
    }
    fs.writeFileSync(path.join(store.UPLOAD_DIR, name + ext), out);
    res.json({ url: '/uploads/' + name + ext });
  } catch (e) {
    res.status(400).json({ error: 'Ye file image nahi lag rahi' });
  }
});

app.use(ADMIN_PATH, express.static(path.join(__dirname, 'public', 'admin'), { maxAge: 0 }));

app.use((req, res) => res.status(404).type('text/plain').send('Not found'));
app.use((err, req, res, next) => {
  const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Photo 15 MB se badi hai' : 'Error' });
});

const server = app.listen(PORT, process.env.HOST || '127.0.0.1', () => console.log(`Running on http://127.0.0.1:${PORT}  admin: ${ADMIN_PATH}`));
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;
function shutdown() { store.flush(); live.save(); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); }
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
