// Live visitors: each open page pings every 25 s while visible.
// live = seen in last 60 s, active5 = last 5 min, buckets = 5-minute slots for 24 h.
import path from 'node:path';
import { DATA_DIR, atomicWrite, readJson } from './paths';
import type { Bucket, LiveSnapshot } from './types';
import { single } from './single';

const FILE = path.join(DATA_DIR, 'live.json');
const SLOT = 5 * 60 * 1000, KEEP = 288, MAX_SESSIONS = 100000;

interface State { seen: Map<string, number>; buckets: Map<number, Bucket>; recent: { id: string; t: number }[] }
const st = single<State>('live', () => {
  const j = readJson<{ buckets?: Bucket[]; recent?: { id: string; t: number }[] }>(FILE, {});
  const s: State = { seen: new Map(), buckets: new Map((j.buckets || []).map((b) => [b.t / SLOT, b])), recent: j.recent || [] };
  setInterval(() => { const { live } = counts(); const b = bucket(); if (live > b.p) b.p = live; }, 10000).unref();
  setInterval(saveLive, 60000).unref();
  process.once('SIGTERM', saveLive); process.once('SIGINT', saveLive);
  return s;
});

function bucket(now = Date.now()): Bucket {
  const k = Math.floor(now / SLOT);
  let b = st.buckets.get(k);
  if (!b) {
    b = { t: k * SLOT, v: 0, c: {}, p: 0 };
    st.buckets.set(k, b);
    for (const old of st.buckets.keys()) if (old <= k - KEEP) st.buckets.delete(old);
  }
  return b;
}
const SID = /^[a-z0-9]{6,16}$/;
export function ping(sid: string) {
  if (!SID.test(sid)) return;
  if (!st.seen.has(sid) && st.seen.size >= MAX_SESSIONS) return;
  st.seen.set(sid, Date.now());
}
export function liveVisit(sid: string) { ping(sid); bucket().v++; }
export function liveClick(id: string) {
  const b = bucket();
  b.c[id] = (b.c[id] || 0) + 1;
  st.recent.push({ id, t: Date.now() });
  if (st.recent.length > 40) st.recent = st.recent.slice(-40);
}
function counts() {
  const now = Date.now();
  let live = 0, active5 = 0;
  for (const [sid, t] of st.seen) {
    const age = now - t;
    if (age > SLOT) { st.seen.delete(sid); continue; }
    active5++;
    if (age <= 60000) live++;
  }
  return { live, active5 };
}
export function snapshot(): LiveSnapshot {
  const { live, active5 } = counts();
  const b = bucket();
  if (live > b.p) b.p = live;
  return { now: Date.now(), live, active5, buckets: [...st.buckets.values()].sort((a, x) => a.t - x.t), recent: st.recent.slice(-25).reverse() };
}
export function saveLive() {
  try { atomicWrite(FILE, JSON.stringify({ buckets: [...st.buckets.values()], recent: st.recent })); } catch (e) { console.error('live save failed', (e as Error).message); }
}
