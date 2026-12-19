// Settings + stats storage in plain JSON files (atomic writes).
// Stats are counted in memory and flushed to disk every few seconds,
// so heavy traffic never waits on the disk.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const defaults = require('./defaults');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const STATS_FILE = path.join(DATA_DIR, 'stats.json');
const KEEP_DAYS = 120;

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function atomicWrite(file, obj) {
  const tmp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 1));
  fs.renameSync(tmp, file);
}
function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
const clone = (o) => JSON.parse(JSON.stringify(o));

// Fill in any keys missing from saved settings (e.g. after an update adds new fields).
function mergeDefaults(def, saved) {
  if (Array.isArray(def)) return Array.isArray(saved) ? saved : clone(def);
  if (def && typeof def === 'object') {
    const out = {};
    for (const k of Object.keys(def)) out[k] = mergeDefaults(def[k], saved ? saved[k] : undefined);
    return out;
  }
  return saved === undefined || saved === null ? def : saved;
}

let settings = mergeDefaults(defaults, readJson(SETTINGS_FILE, null));
let version = Date.now();
const listeners = [];

function getSettings() { return settings; }
function getVersion() { return version; }
function onChange(fn) { listeners.push(fn); }
function saveSettings(next) {
  settings = mergeDefaults(defaults, next);
  atomicWrite(SETTINGS_FILE, settings);
  version = Date.now();
  listeners.forEach((fn) => fn(settings));
  return settings;
}
function resetSettings() { return saveSettings(clone(defaults)); }

// ---------- Stats ----------
// stats = { days: { 'YYYY-MM-DD': { views, unique, clicks: { buttonId: n } } } }
let stats = readJson(STATS_FILE, { days: {} });
let dirty = false;
let uniqDay = '';
let uniqSet = new Set();

function today() {
  // India time (IST) so the "day" matches the owner's day.
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}
function dayObj(d) {
  if (!stats.days[d]) stats.days[d] = { views: 0, unique: 0, clicks: {} };
  return stats.days[d];
}
function recordView(ip, ua) {
  const d = today();
  const o = dayObj(d);
  o.views++;
  if (uniqDay !== d) { uniqDay = d; uniqSet = new Set(); }
  const key = crypto.createHash('sha1').update(ip + '|' + ua).digest('base64').slice(0, 12);
  if (!uniqSet.has(key)) { uniqSet.add(key); o.unique++; }
  dirty = true;
}
function recordClick(id) {
  const o = dayObj(today());
  o.clicks[id] = (o.clicks[id] || 0) + 1;
  dirty = true;
}
function getStats() { return { today: today(), days: stats.days }; }
function resetStats() { stats = { days: {} }; uniqSet = new Set(); dirty = true; flush(); }

function flush() {
  if (!dirty) return;
  const keys = Object.keys(stats.days).sort();
  while (keys.length > KEEP_DAYS) delete stats.days[keys.shift()];
  try { atomicWrite(STATS_FILE, stats); dirty = false; } catch (e) { console.error('stats flush failed', e.message); }
}
setInterval(flush, 5000).unref();

module.exports = {
  DATA_DIR, UPLOAD_DIR,
  getSettings, saveSettings, resetSettings, getVersion, onChange,
  recordView, recordClick, getStats, resetStats, flush,
};
