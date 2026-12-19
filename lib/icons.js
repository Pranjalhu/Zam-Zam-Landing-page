// Turns a Font Awesome class ("fas fa-paper-plane", "fab fa-whatsapp") into an inline SVG.
// Only the icons actually used get sent — no 100 KB icon stylesheet for every visitor.
const fs = require('fs');
const path = require('path');

const BASE = path.join(path.dirname(require.resolve('@fortawesome/fontawesome-free/package.json')), 'svgs');
const SET = { fas: 'solid', far: 'regular', fab: 'brands', 'fa-solid': 'solid', 'fa-regular': 'regular', 'fa-brands': 'brands' };
const cache = new Map();

function icon(cls, extraClass = 'ic') {
  const key = String(cls || '').trim();
  if (!key) return '';
  if (cache.has(key + extraClass)) return cache.get(key + extraClass);
  const parts = key.split(/\s+/);
  const set = SET[parts.find((p) => SET[p])] || 'solid';
  const name = (parts.find((p) => /^fa-[a-z0-9-]+$/.test(p) && !SET[p]) || '').slice(3);
  let svg = '';
  if (name) {
    for (const s of [set, 'solid', 'brands', 'regular']) {
      const f = path.join(BASE, s, name + '.svg');
      if (fs.existsSync(f)) { svg = fs.readFileSync(f, 'utf8'); break; }
    }
  }
  svg = svg
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace('<svg ', `<svg class="${extraClass}" aria-hidden="true" focusable="false" fill="currentColor" `);
  cache.set(key + extraClass, svg);
  return svg;
}

module.exports = { icon };
