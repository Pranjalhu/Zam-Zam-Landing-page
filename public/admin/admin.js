(() => {
  const API = location.pathname.replace(/\/[^/]*$/, '') + '/api';
  const $ = (s) => document.querySelector(s);
  let S = null; // settings being edited
  let dirty = false;
  let tab = 'live';

  const ICONS = [
    ['fas fa-paper-plane', 'Paper plane'], ['fas fa-comment-dots', 'Chat dots'], ['fas fa-comments', 'Chats'],
    ['fab fa-whatsapp', 'WhatsApp'], ['fab fa-telegram', 'Telegram'], ['fab fa-instagram', 'Instagram'],
    ['fab fa-facebook', 'Facebook'], ['fab fa-youtube', 'YouTube'], ['fas fa-gift', 'Gift'], ['fas fa-tags', 'Tags'],
    ['fas fa-crown', 'Crown'], ['fas fa-user-plus', 'User plus'], ['fas fa-phone', 'Phone'], ['fas fa-location-dot', 'Location'],
    ['fas fa-camera', 'Camera'], ['fas fa-camera-retro', 'Camera retro'], ['fas fa-video', 'Video'], ['fas fa-book-open', 'Album'],
    ['fas fa-heart', 'Heart'], ['fas fa-star', 'Star'], ['fas fa-link', 'Link'], ['fas fa-arrow-right', 'Arrow'], ['', '(No icon)'],
  ];

  function msg(t, err) {
    const m = $('#msg'); m.textContent = t; m.className = err ? 'err' : ''; m.style.display = 'block';
    clearTimeout(msg.t); msg.t = setTimeout(() => (m.style.display = 'none'), 2500);
  }
  async function api(path, opt = {}) {
    const r = await fetch(API + path, { ...opt, headers: { 'X-Admin': '1', ...(opt.body && !(opt.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...(opt.headers || {}) } });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && path !== '/login') { showLogin(); throw new Error('login'); }
    if (!r.ok) throw new Error(j.error || 'Error ' + r.status);
    return j;
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const touch = () => { dirty = true; $('#saveBtn').innerHTML = '<i class="fas fa-floppy-disk"></i> Save karein •'; $('#liveTxt').innerHTML = '<span style="color:#f5b921">● Unsaved changes</span>'; };

  // ---------- small form builders (bind directly to an object + key) ----------
  function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function text(obj, key, label, opts = {}) {
    const w = el(`<div><label>${esc(label)}</label>${opts.area ? '<textarea></textarea>' : '<input type="text">'}${opts.hint ? `<div class="hint">${esc(opts.hint)}</div>` : ''}</div>`);
    const i = w.querySelector('input,textarea'); i.value = obj[key] ?? ''; if (opts.ph) i.placeholder = opts.ph;
    if (opts.sync) i.dataset.sync = opts.sync;
    let bad = null;
    if (opts.url) { bad = el('<div class="bad">Link https:// se shuru hona chahiye (ya tel: / mailto:)</div>'); w.appendChild(bad); i.inputMode = 'url'; i.autocapitalize = 'off'; i.spellcheck = false; }
    const check = () => { if (bad) bad.style.display = i.value.trim() && !/^(https?:\/\/\S+|tel:|mailto:|sms:|whatsapp:|tg:)/i.test(i.value.trim()) ? 'block' : 'none'; };
    check();
    i.oninput = () => {
      obj[key] = i.value; touch(); check(); opts.onInput && opts.onInput(i.value);
      if (opts.sync) document.querySelectorAll(`[data-sync="${opts.sync}"]`).forEach((o) => { if (o !== i) { o.value = i.value; o.dispatchEvent(new Event('check')); } });
    };
    i.addEventListener('check', check);
    return w;
  }
  function toggle(obj, key, label) {
    const w = el(`<label class="tog"><input type="checkbox"> ${esc(label)}</label>`);
    const i = w.querySelector('input'); i.checked = obj[key] !== false;
    i.onchange = () => { obj[key] = i.checked; touch(); };
    return w;
  }
  function color(obj, key, label) {
    const w = el(`<div><label>${esc(label)}</label><input type="color"></div>`);
    const i = w.querySelector('input'); i.value = /^#[0-9a-f]{6}$/i.test(obj[key]) ? obj[key] : '#000000';
    i.oninput = () => { obj[key] = i.value; touch(); };
    return w;
  }
  function image(obj, key, label, max) {
    const w = el(`<div><label>${esc(label)}</label><div class="img"><div class="pv"></div><div class="u"><input type="text" placeholder="Image link ya upload karein"><div class="acts"><button class="btn sm sec up"><i class="fas fa-upload"></i> Upload</button><button class="btn sm sec clr">Hatao</button></div></div></div></div>`);
    const i = w.querySelector('input'); const pv = w.querySelector('.pv');
    const show = () => { pv.style.backgroundImage = obj[key] ? `url("${String(obj[key]).replace(/"/g, '')}")` : 'none'; };
    i.value = obj[key] || ''; show();
    i.oninput = () => { obj[key] = i.value.trim(); show(); touch(); };
    w.querySelector('.clr').onclick = () => { obj[key] = ''; i.value = ''; show(); touch(); };
    w.querySelector('.up').onclick = () => pickFile(async (f) => {
      const fd = new FormData(); fd.append('file', f);
      msg('Upload ho raha hai…');
      try { const r = await api('/upload' + (max ? '?max=' + max : ''), { method: 'POST', body: fd }); obj[key] = r.url; i.value = r.url; show(); touch(); msg('Upload ho gaya — Save dabayein'); }
      catch (e) { if (e.message !== 'login') msg(e.message, true); }
    });
    return w;
  }
  function iconSelect(obj, key, label) {
    const w = el(`<div><label>${esc(label)}</label><div class="row" style="align-items:center"><div class="iconpv"><i></i></div><div><select></select></div></div></div>`);
    const s = w.querySelector('select'); const ic = w.querySelector('.iconpv i');
    const list = ICONS.some(([v]) => v === obj[key]) ? ICONS : [[obj[key], obj[key]], ...ICONS];
    s.innerHTML = list.map(([v, n]) => `<option value="${esc(v)}">${esc(n)}</option>`).join('');
    s.value = obj[key] || ''; ic.className = s.value;
    s.onchange = () => { obj[key] = s.value; ic.className = s.value; touch(); };
    return w;
  }
  function pickFile(cb) { const f = $('#file'); f.value = ''; f.onchange = () => f.files[0] && cb(f.files[0]); f.click(); }
  function card(title, children, extra) {
    const c = el(`<div class="card"><h3><span>${title}</span><span class="x"></span></h3></div>`);
    if (extra) c.querySelector('.x').append(...[].concat(extra));
    children.forEach((ch) => ch && c.appendChild(ch));
    return c;
  }
  function smallBtn(html, cls, fn) { const b = el(`<button class="btn sm ${cls}">${html}</button>`); b.onclick = fn; return b; }
  function move(arr, i, d) { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; touch(); draw(); }

  function clickName(id) {
    if (id.startsWith('album:')) { const a = (S.collages.items || []).find((x) => 'album:' + x.id === id); return '📁 ' + (a ? a.title : 'Album (hata diya)'); }
    const b = S.buttons.find((x) => x.id === id); return b ? '🔘 ' + b.label : id + ' (hata diya)';
  }
  const ago = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? s + 's pehle' : s < 3600 ? Math.floor(s / 60) + ' min pehle' : Math.floor(s / 3600) + ' ghante pehle'; };
  const hhmm = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // ---------- LIVE area ----------
  let liveRange = 24; // number of 5-min bars (24 = 2 hours)
  async function drawLive(v, quiet) {
    if (!quiet) v.innerHTML = '<div class="card">Loading…</div>';
    let L, st;
    try { [L, st] = await Promise.all([api('/live'), api('/stats')]); } catch (e) { return; }
    const today = st.days[st.today] || { views: 0, unique: 0, clicks: {} };
    const todayClicks = Object.values(today.clicks || {}).reduce((a, b) => a + b, 0);
    const slot = 300000, nowSlot = Math.floor(L.now / slot) * slot;
    const byT = new Map(L.buckets.map((b) => [b.t, b]));
    const bars = []; for (let i = liveRange - 1; i >= 0; i--) { const t = nowSlot - i * slot; bars.push(byT.get(t) || { t, v: 0, c: {}, p: 0 }); }
    const sumC = (b) => Object.values(b.c || {}).reduce((a, x) => a + x, 0);
    const maxV = Math.max(1, ...bars.map((b) => Math.max(b.v, b.p)));
    const cur = bars[bars.length - 1];
    const sumIds = (n) => { const o = {}; bars.slice(-n).forEach((b) => Object.entries(b.c || {}).forEach(([k, x]) => (o[k] = (o[k] || 0) + x))); return o; };
    const c5 = sumIds(1), c60 = sumIds(12);
    const ids = [...new Set([...S.buttons.filter((b) => b.enabled !== false).map((b) => b.id), ...(S.collages.items || []).map((a) => 'album:' + a.id), ...Object.keys(today.clicks || {})])];
    v.innerHTML = '';
    v.appendChild(el(`<div class="livehero">
      <div class="lh-top"><span class="pulse"></span> LIVE <span class="lh-time">${new Date(L.now).toLocaleTimeString()}</span></div>
      <div class="lh-num">${L.live}</div>
      <div class="lh-lbl">log abhi website par hain</div>
      <div class="lh-grid">
        <div><b>${L.active5}</b><span>Pichhle 5 min</span></div>
        <div><b>${cur.v}</b><span>Is 5 min visits</span></div>
        <div><b>${sumC(cur)}</b><span>Is 5 min clicks</span></div>
        <div><b>${today.views}</b><span>Aaj visits</span></div>
        <div><b>${today.unique}</b><span>Aaj unique</span></div>
        <div><b>${todayClicks}</b><span>Aaj clicks</span></div>
      </div></div>`));
    const ch = el(`<div class="card"><h3><span>Har 5 minute ka live</span><span class="rng"></span></h3>
      <div class="lchart">${bars.map((b) => `<div class="lc" title="${hhmm(b.t)} • ${b.v} visits • ${b.p} live peak • ${sumC(b)} clicks"><i style="height:${(b.v / maxV) * 100}%"></i>${b.p ? `<s style="bottom:${(b.p / maxV) * 100}%"></s>` : ''}</div>`).join('')}</div>
      <div class="lc-axis"><span>${hhmm(bars[0].t)}</span><span>${hhmm(bars[Math.floor(bars.length / 2)].t)}</span><span>abhi</span></div>
      <div class="legend"><span><i class="lg-bar"></i> Visits</span><span><i class="lg-dot"></i> Live (sabse zyada)</span></div></div>`);
    const rng = ch.querySelector('.rng');
    [[12, '1 ghanta'], [24, '2 ghante'], [72, '6 ghante'], [288, '24 ghante']].forEach(([n, l]) => rng.appendChild(smallBtn(l, n === liveRange ? '' : 'sec', () => { liveRange = n; drawLive($('#view'), true); })));
    v.appendChild(ch);
    v.appendChild(el(`<div class="card"><h3>Clicks — kis par kitne</h3><table><tr><th>Button / Album</th><th>5 min</th><th>1 ghanta</th><th>Aaj</th></tr>
      ${ids.map((id) => `<tr><td>${esc(clickName(id))}</td><td>${c5[id] || 0}</td><td>${c60[id] || 0}</td><td><b>${(today.clicks || {})[id] || 0}</b></td></tr>`).join('')}</table></div>`));
    v.appendChild(el(`<div class="card"><h3>Har 5 minute ki report</h3><table><tr><th>Samay</th><th>Visits</th><th>Live peak</th><th>Clicks</th></tr>
      ${bars.slice(-12).reverse().map((b) => `<tr><td>${hhmm(b.t)}</td><td>${b.v}</td><td>${b.p}</td><td>${sumC(b)}</td></tr>`).join('')}</table></div>`));
    v.appendChild(el(`<div class="card"><h3>Abhi ke clicks</h3>${L.recent.length ? `<div class="feed">${L.recent.map((r) => `<div><span>${esc(clickName(r.id))}</span><small>${ago(L.now - r.t)}</small></div>`).join('')}</div>` : '<p class="hint">Abhi koi click nahi.</p>'}</div>`));
    v.appendChild(el('<p class="hint" style="text-align:center">Har 5 second me apne aap update hota hai.</p>'));
  }

  // ---------- tabs ----------
  const TABS = {
    live: ['<span class="ldot"></span> Live', drawLive],
    stats: ['<i class="fas fa-chart-simple"></i> Stats', drawStats],
    buttons: ['<i class="fas fa-hand-pointer"></i> Buttons', drawButtons],
    top: ['<i class="fas fa-image"></i> Logo & Photos', drawTop],
    hero: ['<i class="fas fa-heading"></i> Text', drawHero],
    collages: ['<i class="fas fa-images"></i> Albums', drawCollages],
    services: ['<i class="fas fa-briefcase"></i> Services', drawServices],
    footer: ['<i class="fas fa-shoe-prints"></i> Footer', drawFooter],
    theme: ['<i class="fas fa-palette"></i> Rang', drawTheme],
    security: ['<i class="fas fa-lock"></i> Password', drawSecurity],
  };
  function drawTabs() {
    $('#tabs').innerHTML = '';
    for (const [k, [label]] of Object.entries(TABS)) {
      const b = el(`<button class="${k === tab ? 'on' : ''}">${label}</button>`);
      b.onclick = () => { tab = k; drawTabs(); draw(); };
      $('#tabs').appendChild(b);
      if (k === tab) setTimeout(() => b.scrollIntoView({ inline: 'center', block: 'nearest' }), 0);
    }
  }
  function draw() { const v = $('#view'); v.innerHTML = ''; $('#saveBar').style.display = ['stats', 'security', 'live'].includes(tab) ? 'none' : 'flex'; clearInterval(draw.t); if (tab === 'stats') draw.t = setInterval(() => document.visibilityState === 'visible' && tab === 'stats' && redrawStats(), 30000); if (tab === 'live') draw.t = setInterval(() => document.visibilityState === 'visible' && tab === 'live' && drawLive($('#view'), true), 5000); TABS[tab][1](v); window.scrollTo(0, 0); }

  function redrawStats() { const v = $('#view'); const y = window.scrollY; v.innerHTML = ''; drawStats(v, true).then(() => window.scrollTo(0, y)); }
  async function drawStats(v, quiet) {
    if (!quiet) v.innerHTML = '<div class="card">Loading…</div>';
    let st; try { st = await api('/stats'); } catch (e) { return; }
    const days = st.days; const d0 = st.today;
    const keys = []; for (let i = 13; i >= 0; i--) { const d = new Date(d0 + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - i); keys.push(d.toISOString().slice(0, 10)); }
    const get = (k) => days[k] || { views: 0, unique: 0, clicks: {} };
    const sumClicks = (o) => Object.values(o.clicks || {}).reduce((a, b) => a + b, 0);
    const t = get(d0);
    const all = Object.values(days);
    const tot = { views: all.reduce((a, o) => a + o.views, 0), clicks: all.reduce((a, o) => a + sumClicks(o), 0) };
    const max = Math.max(1, ...keys.map((k) => get(k).views));
    const btnIds = [...new Set([...S.buttons.map((b) => b.id), ...(S.collages.items || []).map((a) => 'album:' + a.id), ...all.flatMap((o) => Object.keys(o.clicks || {}))])];
    const name = clickName;
    const sumBtn = (id, ks) => ks.reduce((a, k) => a + ((get(k).clicks || {})[id] || 0), 0);
    v.innerHTML = '';
    v.appendChild(el(`<div class="card"><h3>Aaj (${d0})</h3><div class="stats">
      <div class="stat"><b>${t.views}</b><span>Visits</span></div>
      <div class="stat"><b>${t.unique}</b><span>Unique visitors</span></div>
      <div class="stat"><b>${sumClicks(t)}</b><span>Button clicks</span></div></div></div>`));
    v.appendChild(el(`<div class="card"><h3>Pichhle 14 din — visits</h3><div class="bars" style="margin-bottom:20px">${keys.map((k) => `<div style="height:${(get(k).views / max) * 100}%" title="${k}: ${get(k).views}"><span>${k.slice(8)}</span></div>`).join('')}</div></div>`));
    v.appendChild(el(`<div class="card"><h3>Button / Album clicks</h3><table><tr><th>Naam</th><th>Aaj</th><th>7 din</th><th>Total</th></tr>
      ${btnIds.map((id) => `<tr><td>${esc(name(id))}</td><td>${sumBtn(id, [d0])}</td><td>${sumBtn(id, keys.slice(-7))}</td><td>${sumBtn(id, Object.keys(days))}</td></tr>`).join('')}</table></div>`));
    v.appendChild(el(`<div class="card"><h3>Din-wise</h3><table><tr><th>Date</th><th>Visits</th><th>Unique</th><th>Clicks</th></tr>
      ${keys.slice().reverse().map((k) => `<tr><td>${k}</td><td>${get(k).views}</td><td>${get(k).unique}</td><td>${sumClicks(get(k))}</td></tr>`).join('')}</table>
      <p class="hint">Total (sab din): ${tot.views} visits, ${tot.clicks} clicks</p></div>`));
    const r = card('Stats reset', [el('<p class="hint">Saari ginti zero ho jayegi.</p>')]);
    r.appendChild(smallBtn('Reset stats', 'red', async () => { if (confirm('Saare stats delete karein?')) { await api('/reset-stats', { method: 'POST' }); draw(); } }));
    v.appendChild(r);
    v.appendChild(smallBtn('<i class="fas fa-rotate"></i> Refresh', 'sec', draw));
    v.appendChild(el('<p class="hint">Har 30 second me apne aap update hota hai.</p>'));
  }

  function drawButtons(v) {
    v.appendChild(el('<p class="hint" style="margin-bottom:12px">Link badal kar <b>Save</b> dabayein — 1 second ke andar live. Buttons page par upar aur neeche dono jagah dikhte hain.</p>'));
    const quick = card('<i class="fas fa-bolt"></i> Jaldi link badlo', []);
    const ql = el('<div class="quick"></div>');
    S.buttons.forEach((b, i) => {
      const r = el(`<div class="q"><b>${esc(b.label)}</b></div>`);
      const t = text(b, 'url', '', { url: true, sync: 'u' + i, ph: 'https://...' });
      t.querySelector('label').remove(); t.style.flex = '1'; t.style.minWidth = '0';
      r.appendChild(t); ql.appendChild(r);
    });
    quick.appendChild(ql); v.appendChild(quick);
    S.buttons.forEach((b, i) => {
      const c = card(`Button ${i + 1}: ${esc(b.label)}`, [
        toggle(b, 'enabled', 'Page par dikhao'),
        text(b, 'label', 'Button ka naam'),
        text(b, 'url', 'Link (kahan khulega)', { url: true, sync: 'u' + i, ph: 'https://wa.me/91XXXXXXXXXX  ya  https://t.me/...', hint: 'WhatsApp: https://wa.me/91NUMBER  •  Telegram: https://t.me/username  •  Instagram: https://instagram.com/username' }),
        (() => { const r = el('<div class="btnrow"></div>'); r.appendChild(smallBtn('<i class="fas fa-arrow-up-right-from-square"></i> Link test karo', 'sec', () => { if (/^(https?:|tel:|mailto:|sms:|whatsapp:|tg:)/i.test(b.url)) window.open(b.url, '_blank', 'noopener'); else msg('Link sahi nahi hai', true); })); return r; })(),
        iconSelect(b, 'icon', 'Icon'),
        (() => {
          const w = el('<div><label>Button ka look</label><select><option value="gold">Golden (bhara hua — sabse zyada dhyan khinchta hai)</option><option value="glass">Glass (kaanch jaisa, golden border)</option></select></div>');
          const sel = w.querySelector('select'); sel.value = b.style === 'gold' ? 'gold' : 'glass';
          sel.onchange = () => { b.style = sel.value; touch(); };
          return w;
        })(),
      ], [smallBtn('↑', 'sec', () => move(S.buttons, i, -1)), smallBtn('↓', 'sec', () => move(S.buttons, i, 1)),
        smallBtn('<i class="fas fa-trash"></i>', 'red', () => { if (confirm('Ye button hatayein?')) { S.buttons.splice(i, 1); touch(); draw(); } })]);
      v.appendChild(c);
    });
    v.appendChild(smallBtn('<i class="fas fa-plus"></i> Naya button jodo', '', () => {
            S.buttons.push({ id: 'btn' + Date.now().toString(36), enabled: true, label: 'New button', url: 'https://', icon: 'fas fa-link', style: 'glass' });
      touch(); draw(); window.scrollTo(0, document.body.scrollHeight);
    }));
  }

  function drawTop(v) {
    v.appendChild(card('Studio ka naam & logo', [
      text(S.brand, 'name', 'Studio ka poora naam (logo, footer, title me)'),
      text(S.brand, 'headline', 'Bada naam (logo ke neeche, jaise ZAMZAM)'),
      text(S.brand, 'tagline', 'Chhoti line (jaise PHOTO STUDIO • CAPTURE YOUR MOMENTS)'),
      image(S.brand, 'logo', 'Logo (gol logo — khali chhodo to golden "Zamzam" logo banega)', 600),
    ]));
    S.brand.chips = S.brand.chips || [];
    const cc = card('Chhote badges (logo ke neeche)', [el('<p class="hint">Jaise: ⭐ 4.9 Rating, 📸 5000+ Shoots. Max 4. Khali chhodo to nahi dikhega.</p>')]);
    S.brand.chips.forEach((c, i) => {
      const r = el('<div class="row"></div>'); const t = text(S.brand.chips, i, `Badge ${i + 1}`); r.appendChild(t);
      r.appendChild(smallBtn('<i class="fas fa-trash"></i>', 'red', () => { S.brand.chips.splice(i, 1); touch(); draw(); })); cc.appendChild(r);
    });
    if (S.brand.chips.length < 4) cc.appendChild(el('<div style="margin-top:10px"></div>')).appendChild(smallBtn('<i class="fas fa-plus"></i> Badge jodo', 'sec', () => { S.brand.chips.push(''); touch(); draw(); }));
    v.appendChild(cc);
    const ph = card('Upar wali photos', [toggle(S.top, 'enabled', 'Upar wala section (logo + photos + buttons) dikhao'), toggle(S.top, 'background', 'Peeche dhundhli photo ka background'), el('<p class="hint">3 photo best lagti hain — beech wali badi dikhti hai.</p>')]);
    S.top.photos.forEach((p, i) => {
      const w = image(S.top.photos, i, `Photo ${i + 1}`, 800);
      w.appendChild(smallBtn('Ye photo hatao', 'red', () => { S.top.photos.splice(i, 1); touch(); draw(); }));
      ph.appendChild(w);
    });
    if (S.top.photos.length < 5) ph.appendChild(el('<div style="margin-top:12px"></div>')).appendChild(smallBtn('<i class="fas fa-plus"></i> Photo jodo', 'sec', () => { S.top.photos.push(''); touch(); draw(); }));
    v.appendChild(ph);
    v.appendChild(card('Google / WhatsApp share preview', [
      text(S.brand, 'pageTitle', 'Page title'),
      text(S.brand, 'metaDescription', 'Description', { area: true }),
    ]));
  }

  function drawHero(v) {
    v.appendChild(card('Intro text (albums ke neeche dikhta hai)', [
      toggle(S.hero, 'enabled', 'Dikhao'),
      text(S.hero, 'badge', 'Badge'), text(S.hero, 'title', 'Heading'), text(S.hero, 'highlight', 'Heading ka golden hissa'),
      text(S.hero, 'text', 'Paragraph', { area: true }),
    ]));
    v.appendChild(card('Neeche wala CTA box', [
      toggle(S.bottomCta, 'enabled', 'Dikhao'), text(S.bottomCta, 'title', 'Heading'), text(S.bottomCta, 'text', 'Text', { area: true }),
    ]));
  }

  function drawCollages(v) {
    v.appendChild(card('Album section', [
      toggle(S.collages, 'enabled', 'Dikhao'), text(S.collages, 'badge', 'Upar ki chhoti line (pill) — khali chhodo to nahi dikhegi'), text(S.collages, 'title', 'Heading'), text(S.collages, 'linkLabel', 'Button ka text (jaise Check Demo)'),
    ]));
    S.collages.items.forEach((c, i) => {
      v.appendChild(card(`Album ${i + 1}`, [
        text(c, 'title', 'Naam'), text(c, 'badge', 'Badge (optional, jaise: Only ₹99 / Trending)'), text(c, 'text', 'Description (optional)', { area: true }),
        text(c, 'url', 'Link — card par kahin bhi click karne par yahi khulega', { url: true, ph: 'https://... ya https://t.me/...' }),
        ...[0, 1, 2].map((k) => { c.images = c.images || []; return image(c.images, k, `Photo ${k + 1}${k === 0 ? ' (badi)' : ''}`, 900); }),
      ], [smallBtn('↑', 'sec', () => move(S.collages.items, i, -1)), smallBtn('↓', 'sec', () => move(S.collages.items, i, 1)),
        smallBtn('<i class="fas fa-trash"></i>', 'red', () => { if (confirm('Ye album hatayein?')) { S.collages.items.splice(i, 1); touch(); draw(); } })]));
    });
    v.appendChild(smallBtn('<i class="fas fa-plus"></i> Album jodo', '', () => { S.collages.items.push({ title: 'New Album', text: '', url: '', images: ['', '', ''] }); touch(); draw(); }));
  }

  function drawServices(v) {
    v.appendChild(card('Services section', [toggle(S.services, 'enabled', 'Dikhao'), text(S.services, 'title', 'Heading'), text(S.services, 'subtitle', 'Sub-heading')]));
    S.services.items.forEach((x, i) => {
      v.appendChild(card(`Service ${i + 1}`, [iconSelect(x, 'icon', 'Icon'), text(x, 'title', 'Naam'), text(x, 'text', 'Description', { area: true })],
        [smallBtn('↑', 'sec', () => move(S.services.items, i, -1)), smallBtn('↓', 'sec', () => move(S.services.items, i, 1)),
          smallBtn('<i class="fas fa-trash"></i>', 'red', () => { S.services.items.splice(i, 1); touch(); draw(); })]));
    });
    v.appendChild(smallBtn('<i class="fas fa-plus"></i> Service jodo', '', () => { S.services.items.push({ icon: 'fas fa-star', title: 'New Service', text: '' }); touch(); draw(); }));
  }

  function drawFooter(v) {
    v.appendChild(card('Footer', [
      text(S.footer, 'address', 'Address'), text(S.footer, 'phone', 'Phone'), text(S.footer, 'supportUrl', 'Contact Support link'),
      text(S.footer, 'privacy', 'Privacy Policy', { area: true }), text(S.footer, 'terms', 'Terms of Service', { area: true }),
      text(S.footer, 'disclaimer', 'Disclaimer (Meta ads ke liye)', { area: true }),
    ]));
  }

  function drawTheme(v) {
    const d = el('<div class="colors"></div>');
    d.append(color(S.theme, 'gold', 'Golden (main)'), color(S.theme, 'goldLight', 'Golden light'), color(S.theme, 'goldDark', 'Golden dark'),
      color(S.theme, 'background', 'Background'), color(S.theme, 'card', 'Cards'), color(S.theme, 'text', 'Text'), color(S.theme, 'muted', 'Halka text'));
    v.appendChild(card('Website ke rang', [d]));
    const r = card('Factory reset', [el('<p class="hint">Saari settings shuru wali ho jayengi (stats nahi hatenge).</p>')]);
    r.appendChild(smallBtn('Reset all settings', 'red', async () => { if (confirm('Pakka? Saare links/text/photos default ho jayenge.')) { S = await api('/reset-settings', { method: 'POST' }); dirty = false; msg('Reset ho gaya'); draw(); } }));
    v.appendChild(r);
  }

  function drawSecurity(v) {
    const o = { current: '', next: '', again: '' };
    const c = card('Admin password badlo', []);
    const f = (k, l) => { const w = el(`<div><label>${l}</label><input type="password" autocomplete="${k === 'current' ? 'current-password' : 'new-password'}"></div>`); w.querySelector('input').oninput = (e) => (o[k] = e.target.value); return w; };
    c.append(f('current', 'Purana password'), f('next', 'Naya password (kam se kam 8)'), f('again', 'Naya password dobara'));
    c.appendChild(el('<p class="hint">Badalte hi baaki sab phone/laptop se logout ho jayega.</p>'));
    const b = smallBtn('<i class="fas fa-key"></i> Password badlo', '', async () => {
      if (o.next !== o.again) return msg('Dono naye password same nahi hain', true);
      if (o.next.length < 8) return msg('Kam se kam 8 characters', true);
      try { await api('/password', { method: 'POST', body: JSON.stringify({ current: o.current, next: o.next }) }); msg('Password badal gaya ✓'); draw(); }
      catch (e) { if (e.message !== 'login') msg(e.message, true); }
    });
    b.style.marginTop = '12px'; c.appendChild(b);
    v.appendChild(c);
  }

  // ---------- save / login ----------
  $('#saveBtn').onclick = async () => {
    try {
      S.top.photos = S.top.photos.filter(Boolean);
      S = await api('/settings', { method: 'PUT', body: JSON.stringify(S) });
      dirty = false; $('#saveBtn').innerHTML = '<i class="fas fa-floppy-disk"></i> Save karein';
      $('#liveTxt').innerHTML = '<i class="fas fa-circle-check"></i> Live ' + new Date().toLocaleTimeString();
      msg('Save ho gaya ✓ Site par live'); draw();
    } catch (e) { if (e.message !== 'login') msg(e.message, true); }
  };
  window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  function showLogin() { $('#app').style.display = 'none'; $('#login').style.display = 'block'; $('#pw').focus(); }
  async function showApp() {
    S = await api('/settings');
    $('#login').style.display = 'none'; $('#app').style.display = 'block'; drawTabs(); draw();
  }
  async function login() {
    try { await api('/login', { method: 'POST', body: JSON.stringify({ password: $('#pw').value }) }); $('#pw').value = ''; await showApp(); }
    catch (e) { msg(e.message, true); }
  }
  $('#loginBtn').onclick = login;
  $('#pw').onkeydown = (e) => e.key === 'Enter' && login();
  $('#logout').onclick = async () => { await api('/logout', { method: 'POST' }); showLogin(); };

  api('/me').then((r) => (r.loggedIn ? showApp() : showLogin())).catch(showLogin);
})();
