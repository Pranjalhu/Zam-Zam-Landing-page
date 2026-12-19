'use client';
import { useRef, useState, type ReactNode } from 'react';
import { ICONS } from '@/lib/icon-data';
import { Icon } from '@/components/Icon';

// ---------- API ----------
export class LoginError extends Error {}
export async function api<T = unknown>(path: string, opt: RequestInit = {}): Promise<T> {
  const isForm = opt.body instanceof FormData;
  const r = await fetch('/api/admin' + path, {
    ...opt,
    credentials: 'same-origin',
    headers: { 'X-Admin': '1', ...(opt.body && !isForm ? { 'Content-Type': 'application/json' } : {}), ...(opt.headers || {}) },
  });
  const j = (await r.json().catch(() => ({}))) as { error?: string };
  if (r.status === 401 && path !== '/login') throw new LoginError('login');
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
  return j as T;
}

export const GOOD_LINK = /^(https?:\/\/\S+|tel:|mailto:|sms:|whatsapp:|tg:)/i;

// ---------- Layout ----------
export function Card({ title, right, children }: { title: ReactNode; right?: ReactNode; children?: ReactNode }) {
  return (
    <div className="bg-[#151515] border border-[#2a2a2a] rounded-2xl p-4 mb-4">
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <h3 className="text-[15px] font-semibold text-gold">{title}</h3>
        {right && <div className="flex gap-1.5">{right}</div>}
      </div>
      {children}
    </div>
  );
}
export function Hint({ children }: { children: ReactNode }) {
  return <p className="text-xs text-[#999] mt-1.5 leading-relaxed">{children}</p>;
}
export function Btn({ children, onClick, kind = 'gold', small, type = 'button', disabled }: {
  children: ReactNode; onClick?: () => void; kind?: 'gold' | 'sec' | 'red'; small?: boolean; type?: 'button' | 'submit'; disabled?: boolean;
}) {
  const k = { gold: 'bg-gold text-black', sec: 'bg-[#222] text-[#eee] border border-[#333]', red: 'bg-[#3a1212] text-[#ff8a8a] border border-[#5a2020]' }[kind];
  return (
    <button type={type} disabled={disabled} onClick={onClick}
      className={`${k} ${small ? 'px-2.5 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'} rounded-lg font-semibold inline-flex items-center gap-1.5 active:scale-[.97] transition disabled:opacity-50`}>
      {children}
    </button>
  );
}
const inputCls = 'w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg px-3 py-2.5 text-base text-[#eee] outline-none focus:border-gold';
function Label({ children }: { children: ReactNode }) { return <label className="block text-xs text-[#999] mt-3 mb-1">{children}</label>; }

// ---------- Fields ----------
export function Text({ label, value, onChange, area, placeholder, hint }: {
  label?: string; value: string; onChange: (v: string) => void; area?: boolean; placeholder?: string; hint?: ReactNode;
}) {
  return (
    <div>
      {label && <Label>{label}</Label>}
      {area
        ? <textarea className={inputCls + ' min-h-[72px]'} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        : <input className={inputCls} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}
      {hint && <Hint>{hint}</Hint>}
    </div>
  );
}
export function UrlField({ label, value, onChange, test }: { label?: string; value: string; onChange: (v: string) => void; test?: boolean }) {
  const bad = value.trim() !== '' && !GOOD_LINK.test(value.trim());
  return (
    <div>
      {label && <Label>{label}</Label>}
      <input className={inputCls + (bad ? ' !border-[#a33]' : '')} value={value} inputMode="url" autoCapitalize="off" spellCheck={false}
        placeholder="https://wa.me/91XXXXXXXXXX  ya  https://t.me/..." onChange={(e) => onChange(e.target.value)} />
      {bad && <p className="text-xs text-[#ff8a8a] mt-1">Link https:// se shuru hona chahiye (ya tel: / mailto:)</p>}
      {test && !bad && value && (
        <div className="mt-2"><Btn small kind="sec" onClick={() => window.open(value.trim(), '_blank', 'noopener')}>↗ Link test karo</Btn></div>
      )}
    </div>
  );
}
export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2.5 text-sm cursor-pointer select-none py-1">
      <input type="checkbox" className="w-[18px] h-[18px] accent-[#f5b921]" checked={value} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}
export function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <Label>{label}</Label>
      <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => onChange(e.target.value)}
        className="w-12 h-10 rounded-lg border border-[#2a2a2a] bg-[#0a0a0a] p-0.5" />
    </div>
  );
}
export function Select<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div>
      <Label>{label}</Label>
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}
export function IconPick({ label, value, onChange, allowNone }: { label: string; value: string; onChange: (v: string) => void; allowNone?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Label>{label}</Label>
      <button type="button" onClick={() => setOpen(!open)} className={inputCls + ' flex items-center gap-3 text-left'}>
        <span className="w-8 h-8 rounded-lg bg-[#1d1d1d] text-gold flex items-center justify-center text-base">{value ? <Icon name={value} /> : '—'}</span>
        <span className="flex-1">{ICONS[value]?.label || '(Koi icon nahi)'}</span>
        <span className="text-[#777]">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="grid grid-cols-6 gap-1.5 mt-2 p-2 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg">
          {allowNone && <button type="button" onClick={() => { onChange(''); setOpen(false); }} className="h-11 rounded-lg bg-[#1a1a1a] text-xs text-[#999]">None</button>}
          {Object.entries(ICONS).map(([k, i]) => (
            <button key={k} type="button" title={i.label} onClick={() => { onChange(k); setOpen(false); }}
              className={`h-11 rounded-lg flex items-center justify-center text-lg ${k === value ? 'bg-gold text-black' : 'bg-[#1a1a1a] text-gold'}`}>
              <Icon name={k} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function ImageField({ label, value, onChange, max, onError, onInfo }: {
  label: string; value: string; onChange: (v: string) => void; max?: number; onError: (m: string) => void; onInfo: (m: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function upload(f: File) {
    const fd = new FormData(); fd.append('file', f);
    setBusy(true); onInfo('Upload ho raha hai…');
    try { const r = await api<{ url: string }>('/upload' + (max ? `?max=${max}` : ''), { method: 'POST', body: fd }); onChange(r.url); onInfo('Upload ho gaya — Save dabayein'); }
    catch (e) { onError((e as Error).message); } finally { setBusy(false); }
  }
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex gap-3 items-center">
        <div className="w-16 h-16 rounded-lg bg-black bg-cover bg-center border border-[#2a2a2a] flex-none"
          style={{ backgroundImage: value ? `url(${JSON.stringify(value)})` : 'none' }} />
        <div className="flex-1 min-w-0">
          <input className={inputCls} value={value} placeholder="Upload karein ya image link" onChange={(e) => onChange(e.target.value.trim())} />
          <div className="flex gap-1.5 mt-1.5">
            <Btn small kind="sec" disabled={busy} onClick={() => ref.current?.click()}>⬆ {busy ? 'Ruko…' : 'Upload'}</Btn>
            {value && <Btn small kind="sec" onClick={() => onChange('')}>Hatao</Btn>}
          </div>
        </div>
      </div>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} />
    </div>
  );
}
export function MoveDel({ onUp, onDown, onDel, confirmText }: { onUp?: () => void; onDown?: () => void; onDel?: () => void; confirmText?: string }) {
  return (
    <>
      {onUp && <Btn small kind="sec" onClick={onUp}>↑</Btn>}
      {onDown && <Btn small kind="sec" onClick={onDown}>↓</Btn>}
      {onDel && <Btn small kind="red" onClick={() => { if (!confirmText || confirm(confirmText)) onDel(); }}>🗑</Btn>}
    </>
  );
}
export function move<T>(arr: T[], i: number, dir: number) {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j], arr[i]];
}
