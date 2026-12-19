// Zamzam Photo Studio — "Royal Gold Glass" landing page.
// Builds the public page HTML from settings. server.js caches the result and
// rebuilds only when the admin saves, so each visit is just a memory read.
const { icon } = require('./icons');

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const SAFE_URL = /^(https?:\/\/|tel:|mailto:|sms:|whatsapp:|tg:|\/(?!\/))/i;
const safeUrl = (u) => (SAFE_URL.test(String(u || '').trim()) ? String(u).trim() : '#');
const safeColor = (c, d) => (/^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? c : d);
const abs = (u, base) => (/^\//.test(u) ? base + u : u);
const cssUrl = (u) => String(u).replace(/["'()\\\s<>]/g, encodeURIComponent);

// Uploaded photos get small resized copies (/img/<width>/<file>) so phones download less
const UP = /^\/uploads\/([a-z0-9]+\.(?:webp|jpg|png))$/;
function img(u, alt, sizes, attrs, w = 480) {
  const url = safeUrl(u);
  const m = url.match(UP);
  if (!m) return `<img src="${esc(url)}" alt="${esc(alt)}" ${attrs}>`;
  const set = [240, 360, 480, 720].map((x) => `/img/${x}/${m[1]} ${x}w`).join(', ');
  return `<img src="/img/${w}/${m[1]}" srcset="${set}" sizes="${sizes}" alt="${esc(alt)}" ${attrs}>`;
}
const small = (u) => { const url = safeUrl(u); const m = url.match(UP); return m ? `/img/240/${m[1]}` : url; };

const FONTS = [
  ['Poppins', 400, 'poppins-latin-400-normal'], ['Poppins', 500, 'poppins-latin-500-normal'], ['Poppins', 600, 'poppins-latin-600-normal'],
  ['Playfair Display', 500, 'playfair-display-latin-500-normal'], ['Playfair Display', 600, 'playfair-display-latin-600-normal'],
  ['Great Vibes', 400, 'great-vibes-latin-400-normal'], ['Cinzel', 500, 'cinzel-latin-500-normal'], ['Cinzel', 700, 'cinzel-latin-700-normal'],
];
const fontCss = FONTS.map(([f, w, file]) => `@font-face{font-family:'${f}';font-style:normal;font-weight:${w};font-display:swap;src:url(/assets/fonts/${file}.woff2) format('woff2')}`).join('');

const FAVICON = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#070707" stroke="#f5b921" stroke-width="4"/><text x="32" y="43" text-anchor="middle" font-family="Georgia,serif" font-size="30" font-style="italic" fill="#f5b921">Z</text></svg>');

function buttons(list, cls = '') {
  return list.filter((b) => b.enabled !== false).map((b, i) => `
      <a class="zb ${b.style === 'gold' ? 'gold' : 'glass'} ${cls}" href="/go/${encodeURIComponent(b.id)}" rel="nofollow noopener" style="--d:${0.35 + i * 0.08}s">
        <span>${esc(b.label)}</span>${b.icon ? `<i class="zi">${icon(b.icon)}</i>` : ''}
      </a>`).join('');
}

function logo(brand) {
  if (brand.logo) return `<div class="logo has-img">${img(brand.logo, brand.name, '120px', 'width="120" height="120" fetchpriority="high"', 360)}</div>`;
  const parts = String(brand.name || '').trim().split(/\s+/);
  const first = parts.shift() || '';
  return `<div class="logo" role="img" aria-label="${esc(brand.name)}"><div class="logo-in">
      ${icon('fas fa-camera', 'lc')}
      <b>${esc(first)}</b>
      <small>${esc(parts.join(' ').toUpperCase())}</small>
    </div></div>`;
}

function strip(photos, name) {
  if (!photos.length) return '';
  const cls = photos.length === 3 ? 'three' : 'n' + Math.min(photos.length, 5);
  // middle photo is the "hero" photo when there are 3
  return `<div class="strip ${cls} fu" style="--d:.15s">${photos.slice(0, 5).map((p, i) => `<div class="ph">${img(p, name + ' photo ' + (i + 1), photos.length === 3 && i === 1 ? '(max-width:520px) 40vw, 200px' : '(max-width:520px) 32vw, 160px', i < 3 ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"', 480)}</div>`).join('')}</div>`;
}

function render(s, base = '') {
  const t = s.theme;
  const photos = (s.top.photos || []).filter(Boolean).slice(0, 5);
  const bgPhoto = s.top.background !== false ? (photos.length === 3 ? photos[1] : photos[0]) : '';
  const chips = (s.brand.chips || []).filter(Boolean).slice(0, 4);

  const top = s.top.enabled ? `
  <header class="top">
    ${bgPhoto ? `<div class="bg" style="background-image:url('${cssUrl(small(bgPhoto))}')" aria-hidden="true"></div>` : ''}
    <div class="glow" aria-hidden="true"></div>
    <div class="wrap">
      <div class="fu">${logo(s.brand)}</div>
      ${s.brand.headline ? `<h1 class="hl fu" style="--d:.05s">${esc(s.brand.headline)}</h1>` : ''}
      ${s.brand.tagline ? `<p class="tag fu" style="--d:.08s">${esc(s.brand.tagline)}</p>` : ''}
      ${chips.length ? `<div class="chips fu" style="--d:.1s">${chips.map((c) => `<span>${esc(c)}</span>`).join('')}</div>` : ''}
      ${strip(photos, s.brand.name)}
      <nav class="btns" aria-label="Contact">${buttons(s.buttons || [])}</nav>
    </div>
  </header>` : '';

  const items = (s.collages.items || []);
  const albums = s.collages.enabled && items.length ? `
  <section class="sec albums">
    <div class="sh">${s.collages.badge ? `<span class="pill">${esc(s.collages.badge)}</span>` : ''}<h2>${esc(s.collages.title)}</h2></div>
    <div class="agrid">
      ${items.map((c, n) => {
        const href = c.url ? (c.id ? '/album/' + encodeURIComponent(c.id) : esc(safeUrl(c.url))) : '';
        const pics = (c.images || []).filter(Boolean).slice(0, 3);
        const Tag = href ? 'a' : 'div';
        return `
      <${Tag} class="acard"${href ? ` href="${href}" rel="nofollow noopener" aria-label="${esc(c.title)} — ${esc(s.collages.linkLabel)}"` : ''} style="--d:${n * 0.1}s">
        <div class="ain">
          <div class="ag n${pics.length}">
            ${pics.map((im, k) => `<div class="cf">${img(im, c.title, k === 0 ? '(max-width:640px) 60vw, 280px' : '(max-width:640px) 38vw, 180px', 'loading="lazy" decoding="async"')}</div>`).join('')}
            ${c.badge ? `<span class="abadge">${icon('fas fa-fire')} ${esc(c.badge)}</span>` : ''}
          </div>
          <div class="afoot">
            <div class="at"><b>${esc(c.title)}</b>${c.text ? `<small>${esc(c.text)}</small>` : ''}</div>
            ${href ? `<span class="go">${esc(s.collages.linkLabel)} ${icon('fas fa-arrow-right')}</span>` : ''}
          </div>
        </div>
      </${Tag}>`;
      }).join('')}
    </div>
  </section>` : '';

  const hero = s.hero.enabled ? `
  <section class="sec">
    <div class="glass intro">
      ${s.hero.badge ? `<span class="pill">${esc(s.hero.badge)}</span>` : ''}
      <h2>${esc(s.hero.title)} <em>${esc(s.hero.highlight)}</em></h2>
      ${s.hero.text ? `<p>${esc(s.hero.text)}</p>` : ''}
    </div>
  </section>` : '';

  const services = s.services.enabled && s.services.items.length ? `
  <section class="sec">
    <div class="sh"><h2>${esc(s.services.title)}</h2>${s.services.subtitle ? `<p>${esc(s.services.subtitle)}</p>` : ''}</div>
    <div class="sgrid">
      ${s.services.items.map((x) => `<div class="glass svc"><i class="si">${icon(x.icon)}</i><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div>`).join('')}
    </div>
  </section>` : '';

  const bottom = s.bottomCta.enabled ? `
  <section class="sec">
    <div class="glass cta"><h2>${esc(s.bottomCta.title)}</h2>${s.bottomCta.text ? `<p>${esc(s.bottomCta.text)}</p>` : ''}<div class="btns">${buttons(s.buttons || [], 'nofu')}</div></div>
  </section>` : '';

  const f = s.footer;
  const ogImg = s.brand.logo || photos[1] || photos[0];
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${esc(s.brand.pageTitle)}</title>
<meta name="description" content="${esc(s.brand.metaDescription)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(s.brand.pageTitle)}">
<meta property="og:description" content="${esc(s.brand.metaDescription)}">
${base ? `<meta property="og:url" content="${esc(base)}/">` : ''}
${ogImg ? `<meta property="og:image" content="${esc(abs(safeUrl(ogImg), base))}">` : ''}
<meta name="theme-color" content="${safeColor(t.background, '#070707')}">
<link rel="icon" href="${FAVICON}">
<link rel="preload" href="/assets/fonts/cinzel-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/playfair-display-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>
${fontCss}
:root{--bg:${safeColor(t.background, '#070707')};--card:${safeColor(t.card, '#111111')};--g:${safeColor(t.gold, '#f5b921')};
--gl:${safeColor(t.goldLight, '#fce38a')};--gd:${safeColor(t.goldDark, '#c88a04')};--tx:${safeColor(t.text, '#ffffff')};--mu:${safeColor(t.muted, '#b3b3b3')};
--gg:linear-gradient(135deg,var(--gl) 0%,var(--g) 50%,var(--gd) 100%);--gb:color-mix(in srgb,var(--g) 55%,transparent);--gb2:color-mix(in srgb,var(--g) 30%,transparent)}
*{margin:0;padding:0;box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{background:var(--bg);color:var(--tx);font-family:'Poppins',system-ui,sans-serif;line-height:1.55;overflow-x:hidden;-webkit-font-smoothing:antialiased}
img{display:block;width:100%;height:100%;object-fit:cover}
a{color:inherit;text-decoration:none;-webkit-tap-highlight-color:transparent}
.ic{width:1em;height:1em;flex:none;display:inline-block;vertical-align:-.125em}
@keyframes fu{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes shine{0%,72%{left:-60%}100%{left:130%}}
@keyframes ring{to{transform:rotate(1turn)}}
.fu{animation:fu .7s var(--d,0s) both}
/* ---------- Top ---------- */
.top{position:relative;overflow:hidden;padding:calc(30px + env(safe-area-inset-top)) 18px 30px;text-align:center}
.bg{position:absolute;inset:-40px;background:center/cover no-repeat;filter:blur(22px) saturate(1.25);opacity:.32;transform:scale(1.1)}
.glow{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 0%,color-mix(in srgb,var(--g) 22%,transparent),transparent 55%),linear-gradient(180deg,color-mix(in srgb,var(--bg) 25%,transparent) 0%,var(--bg) 88%)}
.wrap{position:relative;max-width:480px;margin:0 auto}
.logo{position:relative;width:120px;height:120px;margin:0 auto;border-radius:50%;padding:3px;box-shadow:0 0 44px color-mix(in srgb,var(--g) 45%,transparent)}
.logo:before{content:'';position:absolute;inset:0;border-radius:50%;background:conic-gradient(var(--gl),var(--gd),var(--gl),#7a5200,var(--gl));animation:ring 8s linear infinite}
.logo-in,.logo.has-img img{position:relative;width:100%;height:100%;border-radius:50%;background:radial-gradient(circle,#161616,#050505)}
.logo-in{display:flex;flex-direction:column;align-items:center;justify-content:center}
.lc{width:20px;height:20px;color:var(--g);margin-bottom:-2px}
.logo b{font-family:'Great Vibes',cursive;font-weight:400;font-size:38px;line-height:1.05;background:var(--gg);-webkit-background-clip:text;background-clip:text;color:transparent;padding:0 4px}
.logo small{font-family:'Cinzel',serif;font-size:7.5px;letter-spacing:2px;color:var(--gl);max-width:92px}
.hl{font-family:'Cinzel',serif;font-weight:700;font-size:28px;letter-spacing:4px;margin:18px 0 4px;background:linear-gradient(180deg,#fff 20%,var(--gl));-webkit-background-clip:text;background-clip:text;color:transparent;line-height:1.2}
.tag{font-size:10.5px;letter-spacing:3px;color:color-mix(in srgb,var(--g) 80%,#fff);text-transform:uppercase}
.chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:16px 0 4px}
.chips span{font-size:11.5px;padding:6px 12px;border-radius:30px;background:rgba(255,255,255,.06);border:1px solid var(--gb2);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.strip{display:flex;gap:9px;justify-content:center;align-items:center;margin:20px 0 24px}
.ph{flex:1;max-width:170px;aspect-ratio:3/4;border-radius:16px;overflow:hidden;border:1.5px solid var(--gb);background:#111;box-shadow:0 12px 26px rgba(0,0,0,.6)}
.strip.three .ph:nth-child(2){flex:1.3;max-width:210px;aspect-ratio:3/4.3;transform:translateY(-6px);border-color:var(--g);box-shadow:0 16px 34px rgba(0,0,0,.7),0 0 26px color-mix(in srgb,var(--g) 25%,transparent)}
.strip.n1 .ph{max-width:260px}
.btns{display:flex;flex-direction:column;gap:12px}
.zb{position:relative;overflow:hidden;display:flex;align-items:center;gap:14px;min-height:62px;padding:8px 9px 8px 22px;border-radius:18px;transition:transform .15s,box-shadow .15s;animation:fu .7s var(--d) both}
.zb.nofu{animation:none}
.zb span{flex:1;text-align:left;font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:21px;letter-spacing:.3px}
.zi{width:44px;height:44px;border-radius:13px;display:flex;align-items:center;justify-content:center;font-size:17px;flex:none}
.zb.glass{background:rgba(255,255,255,.055);border:1px solid var(--gb);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 8px 22px rgba(0,0,0,.45)}
.zb.glass span{color:#f6e7bd}
.zb.glass .zi{background:var(--gg);color:#141006}
.zb.gold{background:var(--gg);box-shadow:0 10px 26px color-mix(in srgb,var(--g) 35%,transparent)}
.zb.gold span{color:#141006}
.zb.gold .zi{background:#111;color:var(--g)}
.zb.gold:after{content:'';position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.45),transparent);transform:skewX(-20deg);animation:shine 4s 1.4s infinite}
.zb:active{transform:scale(.97)}
.zb:focus-visible,.acard:focus-visible{outline:3px solid var(--gl);outline-offset:3px}
@media(hover:hover){.zb:hover{transform:translateY(-2px)}.zb.glass:hover{border-color:var(--g)}}
/* ---------- Sections ---------- */
.sec{padding:22px 18px 26px;max-width:1120px;margin:0 auto}
.sh{text-align:center;margin-bottom:18px}
.sh h2,.cta h2{font-family:'Cinzel',serif;font-weight:700;font-size:21px;letter-spacing:1px;line-height:1.3}
.sh p{color:var(--mu);font-size:13.5px;margin-top:6px}
.pill{display:inline-block;font-size:10.5px;font-weight:500;letter-spacing:2px;color:var(--g);border:1px solid var(--gb2);background:color-mix(in srgb,var(--g) 7%,transparent);padding:5px 13px;border-radius:30px;margin-bottom:10px}
.glass{background:linear-gradient(160deg,rgba(255,255,255,.06),rgba(255,255,255,.02));border:1px solid var(--gb2);border-radius:20px;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
/* ---------- Albums ---------- */
.albums{padding-top:16px}
.agrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:22px}
.acard{display:block;border-radius:22px;padding:1.5px;background:linear-gradient(160deg,var(--gl),#5c4100 40%,var(--gd) 75%,var(--gl));box-shadow:0 14px 34px rgba(0,0,0,.6);animation:fu .7s var(--d) both;transition:transform .2s,box-shadow .2s}
.ain{background:linear-gradient(180deg,#141414,var(--card));border-radius:21px;overflow:hidden}
.ag{position:relative;display:grid;grid-template-columns:1.6fr 1fr;grid-template-rows:1fr 1fr;gap:5px;aspect-ratio:13/10;padding:7px}
.ag.n1{grid-template-columns:1fr;grid-template-rows:1fr;aspect-ratio:4/5}
.ag.n2{grid-template-columns:1fr 1fr;grid-template-rows:1fr;aspect-ratio:8/5}
.n3 .cf:first-child{grid-row:1/3}
.cf{overflow:hidden;border-radius:13px;background:#1a1a1a}
.cf img{transition:transform .5s}
.abadge{position:absolute;top:15px;left:15px;display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:30px;background:var(--gg);color:#141006;font-size:12px;font-weight:600;box-shadow:0 4px 12px rgba(0,0,0,.5)}
.afoot{display:flex;align-items:center;gap:12px;padding:6px 14px 15px}
.at{flex:1;min-width:0}
.at b{display:block;font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:18px;line-height:1.3;color:#f6e7bd}
.at small{display:block;font-size:12.5px;color:var(--mu);margin-top:2px}
.go{flex:none;display:inline-flex;align-items:center;gap:6px;padding:10px 15px;border-radius:30px;background:var(--gg);color:#141006;font-size:13px;font-weight:600;box-shadow:0 6px 16px color-mix(in srgb,var(--g) 30%,transparent)}
.acard:active{transform:scale(.98)}
@media(hover:hover){.acard:hover{transform:translateY(-4px);box-shadow:0 18px 40px rgba(0,0,0,.7),0 0 30px color-mix(in srgb,var(--g) 22%,transparent)}.acard:hover .cf img{transform:scale(1.04)}}
/* ---------- Intro / services / CTA ---------- */
.intro{text-align:center;padding:26px 20px}
.intro h2{font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:25px;line-height:1.25}
.intro em{font-style:normal;background:var(--gg);-webkit-background-clip:text;background-clip:text;color:transparent}
.intro p{color:var(--mu);font-size:14px;margin-top:10px}
.sgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.svc{padding:20px 14px;text-align:center}
.si{width:46px;height:46px;margin:0 auto 10px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:var(--gg);color:#141006;font-size:19px}
.svc h3{font-size:15px;font-weight:600;margin-bottom:4px}
.svc p{font-size:12.5px;color:var(--mu)}
.cta{text-align:center;padding:28px 16px;background:radial-gradient(ellipse at 50% 0%,color-mix(in srgb,var(--g) 18%,transparent),transparent 65%),linear-gradient(160deg,rgba(255,255,255,.06),rgba(255,255,255,.02));border-color:var(--gb)}
.cta p{color:var(--mu);font-size:14px;margin:8px 0 20px}
.cta .btns{max-width:440px;margin:0 auto}
/* ---------- Footer ---------- */
footer{margin-top:12px;border-top:1px solid var(--gb2);padding:30px 20px calc(24px + env(safe-area-inset-bottom));text-align:center;color:var(--mu);font-size:13px;background:#040404}
.fname{font-family:'Cinzel',serif;font-weight:700;color:var(--gl);font-size:15px;letter-spacing:1px;margin-bottom:6px}
footer a{color:inherit}
.fl{display:flex;justify-content:center;flex-wrap:wrap;gap:16px;margin:14px 0}
.fl a,.fl summary{color:var(--g);cursor:pointer;list-style:none;padding:4px 0}
.fl summary::-webkit-details-marker{display:none}
.fl details p{max-width:420px;margin:8px auto 0;font-size:12px}
.disc{max-width:760px;margin:12px auto 0;font-size:11px;color:#5d5d5d}
@media(min-width:700px){.hl{font-size:34px}.sh h2,.cta h2{font-size:26px}.intro h2{font-size:30px}}
@media(max-width:360px){.zb span{font-size:18px}.hl{font-size:24px}.logo{width:104px;height:104px}.logo b{font-size:32px}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
</style>
</head>
<body>
${top}<main>${albums}${hero}${services}${bottom}</main>
<footer id="contact">
  <p class="fname">${esc(s.brand.name)}</p>
  <p>${esc(f.address)}${f.phone ? ` | <a href="tel:${esc(String(f.phone).replace(/[^+\d]/g, ''))}">${esc(f.phone)}</a>` : ''}</p>
  <div class="fl">
    ${f.privacy ? `<details><summary>Privacy Policy</summary><p>${esc(f.privacy)}</p></details>` : ''}
    ${f.terms ? `<details><summary>Terms of Service</summary><p>${esc(f.terms)}</p></details>` : ''}
    ${f.supportUrl ? `<a href="${esc(safeUrl(f.supportUrl))}" rel="nofollow noopener">Contact Support</a>` : ''}
  </div>
  <p>&copy; ${new Date().getFullYear()} ${esc(s.brand.name)}. All Rights Reserved.</p>
  ${f.disclaimer ? `<p class="disc">${esc(f.disclaimer)}</p>` : ''}
</footer>
<script></script>
</body>
</html>`;
}

module.exports = { render, safeUrl };
