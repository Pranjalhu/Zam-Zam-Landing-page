// Live visitor tracking.
// Each open page sends a tiny "ping" every 25 s (only while the tab is visible).
// - liveNow:   visitors seen in the last 60 s
// - active5:   visitors seen in the last 5 minutes
// - buckets:   5-minute slots for the last 24 h (visits, clicks per button, peak live)
// Everything is in memory (fast) and saved to data/live.json every minute.
const fs = require('fs');
const path = require('path');
const { DATA_DIR } = require('./store');

const FILE = path.join(DATA_DIR, 'live.json');
const SLOT = 5 * 60 * 1000;
const KEEP_SLOTS = 288; // 24 h
const MAX_SESSIONS = 100000;

const seen = new Map(); // sid -> last seen ms
let buckets = new Map(); // slot -> { t, v, c: {id:n}, p }
let recent = []; // last clicks [{ id, t }]

try {
  const j = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  for (const b of j.buckets || []) buckets.set(b.t / SLOT, b);
  recent = j.recent || [];
} catch {}

const slotOf = (ms) => Math.floor(ms / SLOT);
function bucket(now = Date.now()) {
  const k = slotOf(now);
  let b = buckets.get(k);
  if (!b) {
    b = { t: k * SLOT, v: 0, c: {}, p: 0 };
    buckets.set(k, b);
    for (const old of buckets.keys()) if (old <= k - KEEP_SLOTS) buckets.delete(old);
  }
  return b;
}

const SID = /^[a-z0-9]{6,16}$/;
function ping(sid) {
  if (!SID.test(sid || '')) return;
  if (!seen.has(sid) && seen.size >= MAX_SESSIONS) return;
  seen.set(sid, Date.now());
}
function visit(sid) { ping(sid); bucket().v++; }
function click(id) {
  const b = bucket();
  b.c[id] = (b.c[id] || 0) + 1;
  recent.push({ id, t: Date.now() });
  if (recent.length > 40) recent = recent.slice(-40);
}

function counts() {
  const now = Date.now();
  let live = 0, active5 = 0;
  for (const [sid, t] of seen) {
    const age = now - t;
    if (age > SLOT) { seen.delete(sid); continue; }
    active5++;
    if (age <= 60000) live++;
  }
  return { live, active5 };
}

// Track the peak "live now" in each 5-minute slot
setInterval(() => { const { live } = counts(); const b = bucket(); if (live > b.p) b.p = live; }, 10000).unref();

function snapshot() {
  const { live, active5 } = counts();
  const b = bucket();
  if (live > b.p) b.p = live;
  return {
    now: Date.now(),
    live,
    active5,
    buckets: [...buckets.values()].sort((a, x) => a.t - x.t),
    recent: recent.slice(-25).reverse(),
  };
}

function save() {
  try {
    const tmp = FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({ buckets: [...buckets.values()], recent }));
    fs.renameSync(tmp, FILE);
  } catch (e) { console.error('live save failed', e.message); }
}
setInterval(save, 60000).unref();

module.exports = { ping, visit, click, snapshot, save };
