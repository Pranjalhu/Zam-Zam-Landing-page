'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Bucket, DayStats, LiveSnapshot, Settings } from '@/lib/types';
import { api, Btn, Card, Hint, LoginError } from './ui';

type Stats = { today: string; days: Record<string, DayStats> };
const SLOT = 300000;
const sumC = (b: { c?: Record<string, number>; clicks?: Record<string, number> }) => Object.values(b.c || b.clicks || {}).reduce((a, x) => a + x, 0);
const hhmm = (t: number) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const ago = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? `${s}s pehle` : s < 3600 ? `${Math.floor(s / 60)} min pehle` : `${Math.floor(s / 3600)} ghante pehle`; };

export function clickName(s: Settings, id: string) {
  if (id.startsWith('album:')) { const a = s.collages.items.find((x) => 'album:' + x.id === id); return '📁 ' + (a ? a.title : 'Album (hata diya)'); }
  const b = s.buttons.find((x) => x.id === id);
  return b ? '🔘 ' + b.label : `${id} (hata diya)`;
}
const allIds = (s: Settings, extra: string[]) => [...new Set([...s.buttons.filter((b) => b.enabled).map((b) => b.id), ...s.collages.items.map((a) => 'album:' + a.id), ...extra])];

function usePoll<T>(fn: () => Promise<T>, ms: number, onLogin: () => void) {
  const [data, setData] = useState<T | null>(null);
  const load = useCallback(() => fn().then(setData).catch((e) => { if (e instanceof LoginError) onLogin(); }), [fn, onLogin]);
  useEffect(() => {
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, ms);
    return () => clearInterval(t);
  }, [load, ms]);
  return { data, reload: load };
}

const th = 'text-left text-[#999] font-medium py-2 px-1.5 border-b border-[#2a2a2a]';
const td = 'py-2 px-1.5 border-b border-[#222]';

// ---------------- LIVE ----------------
const fetchLive = () => Promise.all([api<LiveSnapshot>('/live'), api<Stats>('/stats')]);
export function LiveTab({ s, onLogin }: { s: Settings; onLogin: () => void }) {
  const [range, setRange] = useState(24);
  const { data } = usePoll(fetchLive, 5000, onLogin);
  if (!data) return <Card title="Loading…" />;
  const [L, st] = data;
  const today = st.days[st.today] || { views: 0, unique: 0, clicks: {} };
  const nowSlot = Math.floor(L.now / SLOT) * SLOT;
  const byT = new Map(L.buckets.map((b) => [b.t, b]));
  const bars: Bucket[] = Array.from({ length: range }, (_, i) => { const t = nowSlot - (range - 1 - i) * SLOT; return byT.get(t) || { t, v: 0, c: {}, p: 0 }; });
  const maxV = Math.max(1, ...bars.map((b) => Math.max(b.v, b.p)));
  const cur = bars[bars.length - 1];
  const sumIds = (n: number) => { const o: Record<string, number> = {}; bars.slice(-n).forEach((b) => Object.entries(b.c).forEach(([k, x]) => (o[k] = (o[k] || 0) + x))); return o; };
  const c5 = sumIds(1), c60 = sumIds(Math.min(12, range));
  const ids = allIds(s, Object.keys(today.clicks));
  const box = (n: number | string, l: string) => (
    <div className="bg-black/35 border border-[#2a2a2a] rounded-xl py-2.5 px-1"><b className="block text-[19px] text-gold tabular-nums">{n}</b><span className="text-[10.5px] text-[#999]">{l}</span></div>
  );
  return (
    <>
      <div className="rounded-2xl p-4 mb-4 text-center border border-[#1f5a33]" style={{ background: 'radial-gradient(ellipse at 50% 0%,rgba(46,230,107,.16),transparent 60%),linear-gradient(160deg,#12160f,#0b0b0b)' }}>
        <div className="flex items-center justify-center gap-2 text-xs font-bold tracking-[2px] text-[#2ee66b]">
          <span className="adm-live-dot" /> LIVE <span className="text-[#999] font-normal tracking-normal ml-1">{new Date(L.now).toLocaleTimeString()}</span>
        </div>
        <div className="text-[64px] font-extrabold leading-tight tabular-nums">{L.live}</div>
        <div className="text-[13px] text-[#999] mb-3.5">log abhi website par hain</div>
        <div className="grid grid-cols-3 gap-2">
          {box(L.active5, 'Pichhle 5 min')}{box(cur.v, 'Is 5 min visits')}{box(sumC(cur), 'Is 5 min clicks')}
          {box(today.views, 'Aaj visits')}{box(today.unique, 'Aaj unique')}{box(sumC(today), 'Aaj clicks')}
        </div>
      </div>
      <Card title="Har 5 minute ka live" right={[[12, '1 ghanta'], [24, '2 ghante'], [72, '6 ghante'], [288, '24 ghante']].map(([n, l]) => (
        <Btn key={n} small kind={n === range ? 'gold' : 'sec'} onClick={() => setRange(n as number)}>{l}</Btn>))}>
        <div className="flex items-end gap-[2px] h-[140px] border-b border-[#2a2a2a] mt-2">
          {bars.map((b) => (
            <div key={b.t} className="flex-1 h-full relative flex items-end" title={`${hhmm(b.t)} • ${b.v} visits • ${b.p} live peak • ${sumC(b)} clicks`}>
              <i className="block w-full rounded-t-sm min-h-px" style={{ height: `${(b.v / maxV) * 100}%`, background: 'linear-gradient(180deg,#f5b921,#a87a0c)' }} />
              {b.p > 0 && <s className="absolute left-1/2 w-1.5 h-1.5 -ml-[3px] -mb-[3px] rounded-full bg-[#2ee66b]" style={{ bottom: `${(b.p / maxV) * 100}%` }} />}
            </div>
          ))}
        </div>
        <div className="flex justify-between text-[10px] text-[#999] mt-1"><span>{hhmm(bars[0].t)}</span><span>{hhmm(bars[Math.floor(bars.length / 2)].t)}</span><span>abhi</span></div>
        <div className="flex gap-4 text-[11px] text-[#999] mt-2">
          <span><i className="inline-block w-2.5 h-2.5 bg-gold rounded-sm align-[-1px]" /> Visits</span>
          <span><i className="inline-block w-2 h-2 bg-[#2ee66b] rounded-full" /> Live (sabse zyada)</span>
        </div>
      </Card>
      <Card title="Clicks — kis par kitne">
        <table className="w-full text-[13px]"><thead><tr><th className={th}>Button / Album</th><th className={th}>5 min</th><th className={th}>1 ghanta</th><th className={th}>Aaj</th></tr></thead>
          <tbody>{ids.map((id) => <tr key={id}><td className={td}>{clickName(s, id)}</td><td className={td}>{c5[id] || 0}</td><td className={td}>{c60[id] || 0}</td><td className={td + ' font-bold'}>{today.clicks[id] || 0}</td></tr>)}</tbody></table>
      </Card>
      <Card title="Har 5 minute ki report">
        <table className="w-full text-[13px]"><thead><tr><th className={th}>Samay</th><th className={th}>Visits</th><th className={th}>Live peak</th><th className={th}>Clicks</th></tr></thead>
          <tbody>{bars.slice(-12).reverse().map((b) => <tr key={b.t}><td className={td}>{hhmm(b.t)}</td><td className={td}>{b.v}</td><td className={td}>{b.p}</td><td className={td}>{sumC(b)}</td></tr>)}</tbody></table>
      </Card>
      <Card title="Abhi ke clicks">
        {L.recent.length === 0 ? <Hint>Abhi koi click nahi.</Hint> : L.recent.map((r, i) => (
          <div key={i} className="flex justify-between gap-2.5 py-2 border-b border-[#222] text-[13px]"><span>{clickName(s, r.id)}</span><small className="text-[#999] flex-none">{ago(L.now - r.t)}</small></div>
        ))}
      </Card>
      <p className="text-center text-xs text-[#999]">Har 5 second me apne aap update hota hai.</p>
    </>
  );
}

// ---------------- STATS ----------------
const fetchStats = () => api<Stats>('/stats');
export function StatsTab({ s, onLogin, toast }: { s: Settings; onLogin: () => void; toast: (m: string, err?: boolean) => void }) {
  const { data: st, reload } = usePoll(fetchStats, 30000, onLogin);
  if (!st) return <Card title="Loading…" />;
  const get = (k: string): DayStats => st.days[k] || { views: 0, unique: 0, clicks: {} };
  const keys = Array.from({ length: 14 }, (_, i) => { const d = new Date(st.today + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - (13 - i)); return d.toISOString().slice(0, 10); });
  const t = get(st.today);
  const max = Math.max(1, ...keys.map((k) => get(k).views));
  const all = Object.values(st.days);
  const ids = allIds(s, all.flatMap((o) => Object.keys(o.clicks)));
  const sumBtn = (id: string, ks: string[]) => ks.reduce((a, k) => a + (get(k).clicks[id] || 0), 0);
  const box = (n: number, l: string) => <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl p-3 text-center"><b className="block text-[22px] text-gold">{n}</b><span className="text-[11px] text-[#999]">{l}</span></div>;
  return (
    <>
      <Card title={`Aaj (${st.today})`}><div className="grid grid-cols-3 gap-2.5">{box(t.views, 'Visits')}{box(t.unique, 'Unique visitors')}{box(sumC(t), 'Clicks')}</div></Card>
      <Card title="Pichhle 14 din — visits">
        <div className="flex items-end gap-1 h-[120px] mt-2 mb-5">
          {keys.map((k) => <div key={k} className="flex-1 bg-gold rounded-t-sm min-h-[2px] relative" style={{ height: `${(get(k).views / max) * 100}%` }} title={`${k}: ${get(k).views}`}>
            <span className="absolute -bottom-[18px] left-1/2 -translate-x-1/2 text-[9px] text-[#999]">{k.slice(8)}</span></div>)}
        </div>
      </Card>
      <Card title="Button / Album clicks">
        <table className="w-full text-[13px]"><thead><tr><th className={th}>Naam</th><th className={th}>Aaj</th><th className={th}>7 din</th><th className={th}>Total</th></tr></thead>
          <tbody>{ids.map((id) => <tr key={id}><td className={td}>{clickName(s, id)}</td><td className={td}>{sumBtn(id, [st.today])}</td><td className={td}>{sumBtn(id, keys.slice(-7))}</td><td className={td}>{sumBtn(id, Object.keys(st.days))}</td></tr>)}</tbody></table>
      </Card>
      <Card title="Din-wise">
        <table className="w-full text-[13px]"><thead><tr><th className={th}>Date</th><th className={th}>Visits</th><th className={th}>Unique</th><th className={th}>Clicks</th></tr></thead>
          <tbody>{keys.slice().reverse().map((k) => <tr key={k}><td className={td}>{k}</td><td className={td}>{get(k).views}</td><td className={td}>{get(k).unique}</td><td className={td}>{sumC(get(k))}</td></tr>)}</tbody></table>
        <Hint>Total (sab din): {all.reduce((a, o) => a + o.views, 0)} visits, {all.reduce((a, o) => a + sumC(o), 0)} clicks</Hint>
      </Card>
      <Card title="Stats reset">
        <Hint>Saari ginti zero ho jayegi.</Hint>
        <div className="mt-2.5"><Btn kind="red" small onClick={async () => { if (confirm('Saare stats delete karein?')) { await api('/reset-stats', { method: 'POST' }); toast('Stats reset ho gaye'); reload(); } }}>Reset stats</Btn></div>
      </Card>
    </>
  );
}
