import path from 'node:path';
import crypto from 'node:crypto';
import { DATA_DIR, atomicWrite, readJson } from './paths';
import type { DayStats } from './types';
import { single } from './single';

const FILE = path.join(DATA_DIR, 'stats.json');
const KEEP_DAYS = 120;

interface State { days: Record<string, DayStats>; dirty: boolean; uniqDay: string; uniq: Set<string> }
const st = single<State>('stats', () => {
  const s: State = { days: readJson(FILE, { days: {} as Record<string, DayStats> }).days || {}, dirty: false, uniqDay: '', uniq: new Set() };
  setInterval(flushStats, 5000).unref();
  const onExit = () => { flushStats(); };
  process.once('SIGTERM', onExit); process.once('SIGINT', onExit); process.once('beforeExit', onExit);
  return s;
});

// India time so a "day" matches the owner's day
export const today = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
function day(d: string) { return (st.days[d] ||= { views: 0, unique: 0, clicks: {} }); }

export function recordView(ip: string, ua: string) {
  const d = today(), o = day(d);
  o.views++;
  if (st.uniqDay !== d) { st.uniqDay = d; st.uniq = new Set(); }
  const k = crypto.createHash('sha1').update(ip + '|' + ua).digest('base64').slice(0, 12);
  if (!st.uniq.has(k)) { st.uniq.add(k); o.unique++; }
  st.dirty = true;
}
export function recordClick(id: string) {
  const o = day(today());
  o.clicks[id] = (o.clicks[id] || 0) + 1;
  st.dirty = true;
}
export function getStats() { return { today: today(), days: st.days }; }
export function resetStats() { st.days = {}; st.uniq = new Set(); st.dirty = true; flushStats(); }
export function flushStats() {
  if (!st.dirty) return;
  const keys = Object.keys(st.days).sort();
  while (keys.length > KEEP_DAYS) delete st.days[keys.shift()!];
  try { atomicWrite(FILE, JSON.stringify({ days: st.days })); st.dirty = false; } catch (e) { console.error('stats save failed', (e as Error).message); }
}
