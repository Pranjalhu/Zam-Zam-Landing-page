'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { Settings, Btn as Button } from '@/lib/types';
import {
  api, Btn, Card, Color, Hint, IconPick, ImageField, LoginError, MoveDel, Select, Text, Toggle, UrlField, GOOD_LINK, move,
} from './ui';
import { LiveTab, StatsTab } from './Dashboards';

type Tab = 'live' | 'stats' | 'buttons' | 'top' | 'albums' | 'text' | 'services' | 'footer' | 'theme' | 'password';
const TABS: [Tab, string][] = [
  ['live', '● Live'], ['stats', '📊 Stats'], ['buttons', '👆 Buttons'], ['top', '🖼 Logo & Photos'], ['albums', '📁 Albums'],
  ['text', '✏️ Text'], ['services', '💼 Services'], ['footer', '📄 Footer'], ['theme', '🎨 Rang'], ['password', '🔒 Password'],
];
const NO_SAVE: Tab[] = ['live', 'stats', 'password'];
const rid = () => Math.random().toString(36).slice(2, 8);

export default function AdminApp() {
  const [phase, setPhase] = useState<'loading' | 'login' | 'app'>('loading');
  const [s, setS] = useState<Settings | null>(null);
  const [tab, setTab] = useState<Tab>('live');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [liveAt, setLiveAt] = useState('');
  const [msg, setMsg] = useState<{ t: string; err?: boolean } | null>(null);
  const msgTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const toast = useCallback((t: string, err?: boolean) => {
    setMsg({ t, err }); clearTimeout(msgTimer.current); msgTimer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  const toLogin = useCallback(() => setPhase('login'), []);
  const fail = useCallback((e: unknown) => { if (e instanceof LoginError) setPhase('login'); else toast((e as Error).message, true); }, [toast]);

  const loadSettings = useCallback(async () => { setS(await api<Settings>('/settings')); setDirty(false); setPhase('app'); }, []);
  useEffect(() => {
    api<{ loggedIn: boolean }>('/me').then((r) => (r.loggedIn ? loadSettings() : setPhase('login'))).catch(() => setPhase('login'));
  }, [loadSettings]);
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  // Immutable update helper: up(d => { d.brand.name = 'x' })
  const up = useCallback((fn: (d: Settings) => void) => {
    setS((prev) => { if (!prev) return prev; const n = structuredClone(prev); fn(n); return n; });
    setDirty(true);
  }, []);

  async function save() {
    if (!s) return;
    setSaving(true);
    try {
      const saved = await api<Settings>('/settings', { method: 'PUT', body: JSON.stringify(s) });
      setS(saved); setDirty(false); setLiveAt(new Date().toLocaleTimeString()); toast('Save ho gaya ✓ Site par live');
    } catch (e) { fail(e); } finally { setSaving(false); }
  }

  if (phase === 'loading') return <div className="p-10 text-center text-[#999]">Loading…</div>;
  if (phase === 'login') return <Login onDone={loadSettings} toast={toast} msg={msg} />;
  if (!s) return null;

  const img = { onError: (m: string) => toast(m, true), onInfo: (m: string) => toast(m) };

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-20 bg-black border-b border-[#2a2a2a] px-3.5 py-3 flex items-center justify-between">
        <b className="text-gold text-base">📷 Admin Panel</b>
        <div className="flex items-center gap-4 text-[13px] text-[#999]">
          <a href="/" target="_blank" rel="noopener">👁 Site dekhein</a>
          <button onClick={async () => { await api('/logout', { method: 'POST' }).catch(() => {}); setPhase('login'); }}>Logout</button>
        </div>
      </header>
      <nav className="sticky top-[49px] z-10 bg-[#0b0b0b] border-b border-[#2a2a2a] flex gap-1.5 overflow-x-auto px-3 py-2.5 [scrollbar-width:none]">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => { setTab(k); window.scrollTo(0, 0); }}
            className={`flex-none rounded-full px-3.5 py-1.5 text-[13px] border ${k === tab ? 'bg-gold text-black border-gold font-semibold' : 'bg-[#151515] border-[#2a2a2a]'}`}>
            {k === 'live' ? <><span className="adm-live-dot mr-1" /> Live</> : l}
          </button>
        ))}
      </nav>

      <main className="max-w-[760px] mx-auto p-3.5">
        {tab === 'live' && <LiveTab s={s} onLogin={toLogin} />}
        {tab === 'stats' && <StatsTab s={s} onLogin={toLogin} toast={toast} />}

        {tab === 'buttons' && (
          <>
            <Hint>Link badal kar <b>Save</b> dabayein — 1 second ke andar live. Buttons upar aur neeche dono jagah dikhte hain.</Hint>
            <div className="h-3" />
            <Card title="⚡ Jaldi link badlo">
              {s.buttons.map((b, i) => (
                <div key={b.id} className="flex gap-2 items-start mt-2">
                  <b className="w-24 flex-none text-[13px] pt-3 truncate">{b.label}</b>
                  <div className="flex-1 min-w-0"><UrlField value={b.url} onChange={(v) => up((d) => { d.buttons[i].url = v; })} /></div>
                </div>
              ))}
            </Card>
            {s.buttons.map((b, i) => (
              <Card key={b.id} title={`Button ${i + 1}: ${b.label}`} right={<MoveDel onUp={() => up((d) => move(d.buttons, i, -1))} onDown={() => up((d) => move(d.buttons, i, 1))} onDel={() => up((d) => { d.buttons.splice(i, 1); })} confirmText="Ye button hatayein?" />}>
                <Toggle label="Page par dikhao" value={b.enabled} onChange={(v) => up((d) => { d.buttons[i].enabled = v; })} />
                <Text label="Button ka naam" value={b.label} onChange={(v) => up((d) => { d.buttons[i].label = v; })} />
                <UrlField label="Link (kahan khulega)" value={b.url} test onChange={(v) => up((d) => { d.buttons[i].url = v; })} />
                <Hint>WhatsApp: https://wa.me/91NUMBER • Telegram: https://t.me/username • Instagram: https://instagram.com/username</Hint>
                <IconPick label="Icon" value={b.icon} allowNone onChange={(v) => up((d) => { d.buttons[i].icon = v; })} />
                <Select<Button['style']> label="Button ka look" value={b.style} onChange={(v) => up((d) => { d.buttons[i].style = v; })}
                  options={[['gold', 'Golden (bhara hua — sabse zyada dhyan khinchta hai)'], ['glass', 'Glass (kaanch jaisa, golden border)']]} />
              </Card>
            ))}
            <Btn onClick={() => up((d) => { d.buttons.push({ id: 'btn' + rid(), enabled: true, label: 'New button', url: 'https://', icon: 'fas fa-link', style: 'glass' }); })}>＋ Naya button jodo</Btn>
          </>
        )}

        {tab === 'top' && (
          <>
            <Card title="Studio ka naam & logo">
              <Text label="Studio ka poora naam (logo, footer, title me)" value={s.brand.name} onChange={(v) => up((d) => { d.brand.name = v; })} />
              <Text label="Bada naam (logo ke neeche, jaise ZAMZAM)" value={s.brand.headline} onChange={(v) => up((d) => { d.brand.headline = v; })} />
              <Text label="Chhoti line (jaise PHOTO STUDIO • CAPTURE YOUR MOMENTS)" value={s.brand.tagline} onChange={(v) => up((d) => { d.brand.tagline = v; })} />
              <ImageField label='Logo (gol — khali chhodo to golden "Zamzam" logo banega)' value={s.brand.logo} max={600} onChange={(v) => up((d) => { d.brand.logo = v; })} {...img} />
            </Card>
            <Card title="Chhote badges (logo ke neeche)">
              <Hint>Jaise: ⭐ 4.9 Rating, 📸 5000+ Shoots. Max 4.</Hint>
              {s.brand.chips.map((c, i) => (
                <div key={i} className="flex gap-2 items-end">
                  <div className="flex-1"><Text label={`Badge ${i + 1}`} value={c} onChange={(v) => up((d) => { d.brand.chips[i] = v; })} /></div>
                  <Btn small kind="red" onClick={() => up((d) => { d.brand.chips.splice(i, 1); })}>🗑</Btn>
                </div>
              ))}
              {s.brand.chips.length < 4 && <div className="mt-3"><Btn small kind="sec" onClick={() => up((d) => { d.brand.chips.push(''); })}>＋ Badge jodo</Btn></div>}
            </Card>
            <Card title="Upar wali photos">
              <Toggle label="Upar wala section (logo + photos + buttons) dikhao" value={s.top.enabled} onChange={(v) => up((d) => { d.top.enabled = v; })} />
              <Toggle label="Peeche dhundhli photo ka background" value={s.top.background} onChange={(v) => up((d) => { d.top.background = v; })} />
              <Hint>3 photo best lagti hain — beech wali badi dikhti hai.</Hint>
              {s.top.photos.map((p, i) => (
                <div key={i}>
                  <ImageField label={`Photo ${i + 1}`} value={p} max={900} onChange={(v) => up((d) => { d.top.photos[i] = v; })} {...img} />
                  <div className="flex gap-1.5 mt-1.5"><MoveDel onUp={() => up((d) => move(d.top.photos, i, -1))} onDown={() => up((d) => move(d.top.photos, i, 1))} onDel={() => up((d) => { d.top.photos.splice(i, 1); })} /></div>
                </div>
              ))}
              {s.top.photos.length < 5 && <div className="mt-3"><Btn small kind="sec" onClick={() => up((d) => { d.top.photos.push(''); })}>＋ Photo jodo</Btn></div>}
            </Card>
            <Card title="Google / WhatsApp share preview">
              <Text label="Page title" value={s.brand.pageTitle} onChange={(v) => up((d) => { d.brand.pageTitle = v; })} />
              <Text label="Description" area value={s.brand.metaDescription} onChange={(v) => up((d) => { d.brand.metaDescription = v; })} />
            </Card>
          </>
        )}

        {tab === 'albums' && (
          <>
            <Card title="Album section">
              <Toggle label="Dikhao" value={s.collages.enabled} onChange={(v) => up((d) => { d.collages.enabled = v; })} />
              <Text label="Upar ki chhoti line (pill) — khali chhodo to nahi dikhegi" value={s.collages.badge} onChange={(v) => up((d) => { d.collages.badge = v; })} />
              <Text label="Heading" value={s.collages.title} onChange={(v) => up((d) => { d.collages.title = v; })} />
              <Text label="Button ka text (jaise View Demo)" value={s.collages.linkLabel} onChange={(v) => up((d) => { d.collages.linkLabel = v; })} />
            </Card>
            {s.collages.items.map((c, i) => (
              <Card key={c.id} title={`Album ${i + 1}: ${c.title}`} right={<MoveDel onUp={() => up((d) => move(d.collages.items, i, -1))} onDown={() => up((d) => move(d.collages.items, i, 1))} onDel={() => up((d) => { d.collages.items.splice(i, 1); })} confirmText="Ye album hatayein?" />}>
                <Text label="Naam" value={c.title} onChange={(v) => up((d) => { d.collages.items[i].title = v; })} />
                <Text label="Badge (optional, jaise: Only ₹99 / Trending)" value={c.badge} onChange={(v) => up((d) => { d.collages.items[i].badge = v; })} />
                <Text label="Description (optional)" area value={c.text} onChange={(v) => up((d) => { d.collages.items[i].text = v; })} />
                <UrlField label="Link — card par kahin bhi click karne par yahi khulega" value={c.url} test onChange={(v) => up((d) => { d.collages.items[i].url = v; })} />
                {[0, 1, 2].map((k) => (
                  <ImageField key={k} label={`Photo ${k + 1}${k === 0 ? ' (badi)' : ''}`} value={c.images[k] || ''} max={1200}
                    onChange={(v) => up((d) => { const im = d.collages.items[i].images; while (im.length <= k) im.push(''); im[k] = v; })} {...img} />
                ))}
              </Card>
            ))}
            <Btn onClick={() => up((d) => { d.collages.items.push({ id: rid(), title: 'New Album', badge: '', text: '', url: '', images: ['', '', ''] }); })}>＋ Album jodo</Btn>
          </>
        )}

        {tab === 'text' && (
          <>
            <Card title="Intro text (albums ke neeche)">
              <Toggle label="Dikhao" value={s.hero.enabled} onChange={(v) => up((d) => { d.hero.enabled = v; })} />
              <Text label="Badge" value={s.hero.badge} onChange={(v) => up((d) => { d.hero.badge = v; })} />
              <Text label="Heading" value={s.hero.title} onChange={(v) => up((d) => { d.hero.title = v; })} />
              <Text label="Heading ka golden hissa" value={s.hero.highlight} onChange={(v) => up((d) => { d.hero.highlight = v; })} />
              <Text label="Paragraph" area value={s.hero.text} onChange={(v) => up((d) => { d.hero.text = v; })} />
            </Card>
            <Card title="Neeche wala box (buttons ke saath)">
              <Toggle label="Dikhao" value={s.bottomCta.enabled} onChange={(v) => up((d) => { d.bottomCta.enabled = v; })} />
              <Text label="Heading" value={s.bottomCta.title} onChange={(v) => up((d) => { d.bottomCta.title = v; })} />
              <Text label="Text" area value={s.bottomCta.text} onChange={(v) => up((d) => { d.bottomCta.text = v; })} />
            </Card>
          </>
        )}

        {tab === 'services' && (
          <>
            <Card title="Services section">
              <Toggle label="Dikhao" value={s.services.enabled} onChange={(v) => up((d) => { d.services.enabled = v; })} />
              <Text label="Heading" value={s.services.title} onChange={(v) => up((d) => { d.services.title = v; })} />
              <Text label="Sub-heading" value={s.services.subtitle} onChange={(v) => up((d) => { d.services.subtitle = v; })} />
            </Card>
            {s.services.items.map((x, i) => (
              <Card key={i} title={`Service ${i + 1}`} right={<MoveDel onUp={() => up((d) => move(d.services.items, i, -1))} onDown={() => up((d) => move(d.services.items, i, 1))} onDel={() => up((d) => { d.services.items.splice(i, 1); })} />}>
                <IconPick label="Icon" value={x.icon} onChange={(v) => up((d) => { d.services.items[i].icon = v; })} />
                <Text label="Naam" value={x.title} onChange={(v) => up((d) => { d.services.items[i].title = v; })} />
                <Text label="Description" area value={x.text} onChange={(v) => up((d) => { d.services.items[i].text = v; })} />
              </Card>
            ))}
            <Btn onClick={() => up((d) => { d.services.items.push({ icon: 'fas fa-star', title: 'New Service', text: '' }); })}>＋ Service jodo</Btn>
          </>
        )}

        {tab === 'footer' && (
          <Card title="Footer">
            <Text label="Address" value={s.footer.address} onChange={(v) => up((d) => { d.footer.address = v; })} />
            <Text label="Phone" value={s.footer.phone} onChange={(v) => up((d) => { d.footer.phone = v; })} />
            <UrlField label="Contact Support link" value={s.footer.supportUrl} onChange={(v) => up((d) => { d.footer.supportUrl = v; })} />
            <Text label="Privacy Policy" area value={s.footer.privacy} onChange={(v) => up((d) => { d.footer.privacy = v; })} />
            <Text label="Terms of Service" area value={s.footer.terms} onChange={(v) => up((d) => { d.footer.terms = v; })} />
            <Text label="Disclaimer (Meta ads ke liye)" area value={s.footer.disclaimer} onChange={(v) => up((d) => { d.footer.disclaimer = v; })} />
          </Card>
        )}

        {tab === 'theme' && (
          <>
            <Card title="Website ke rang">
              <div className="flex flex-wrap gap-4">
                {([['gold', 'Golden (main)'], ['goldLight', 'Golden light'], ['goldDark', 'Golden dark'], ['background', 'Background'], ['card', 'Cards'], ['text', 'Text'], ['muted', 'Halka text']] as const).map(([k, l]) => (
                  <Color key={k} label={l} value={s.theme[k]} onChange={(v) => up((d) => { d.theme[k] = v; })} />
                ))}
              </div>
            </Card>
            <Card title="Factory reset">
              <Hint>Saari settings shuru wali ho jayengi (stats nahi hatenge).</Hint>
              <div className="mt-2.5"><Btn small kind="red" onClick={async () => {
                if (!confirm('Pakka? Saare links/text/photos default ho jayenge.')) return;
                try { setS(await api<Settings>('/reset-settings', { method: 'POST' })); setDirty(false); toast('Reset ho gaya'); } catch (e) { fail(e); }
              }}>Reset all settings</Btn></div>
            </Card>
          </>
        )}

        {tab === 'password' && <Password toast={toast} fail={fail} />}
      </main>

      {!NO_SAVE.includes(tab) && (
        <div className="fixed inset-x-0 bottom-0 z-30 bg-black border-t border-[#2a2a2a] p-3 flex items-center justify-center gap-3">
          <span className="text-xs">{dirty ? <span className="text-gold">● Unsaved changes</span> : liveAt && <span className="text-[#7ddc7d]">✓ Live {liveAt}</span>}</span>
          <Btn onClick={save} disabled={saving}>💾 {saving ? 'Save ho raha…' : 'Save karein'}</Btn>
        </div>
      )}
      {msg && <div className={`fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-lg text-sm shadow-lg ${msg.err ? 'bg-[#3a1d1d] text-[#f99]' : 'bg-[#1d3a1d] text-[#9f9]'}`}>{msg.t}</div>}
      {dirty && <BadLinkWarn s={s} />}
    </div>
  );
}

function BadLinkWarn({ s }: { s: Settings }) {
  const bad = s.buttons.filter((b) => b.enabled && !GOOD_LINK.test(b.url.trim())).length + s.collages.items.filter((c) => c.url && !GOOD_LINK.test(c.url.trim())).length;
  if (!bad) return null;
  return <div className="fixed bottom-[68px] inset-x-0 text-center text-xs text-[#ff8a8a] z-30">⚠ {bad} link sahi nahi hai — wo button/album home page par hi rahega</div>;
}

function Login({ onDone, toast, msg }: { onDone: () => Promise<void>; toast: (m: string, e?: boolean) => void; msg: { t: string; err?: boolean } | null }) {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await api('/login', { method: 'POST', body: JSON.stringify({ password: pw }) }); setPw(''); await onDone(); }
    catch (err) { toast((err as Error).message, true); } finally { setBusy(false); }
  }
  return (
    <div className="max-w-[360px] mx-auto pt-[15vh] px-5">
      <form onSubmit={submit} className="bg-[#151515] border border-[#2a2a2a] rounded-2xl p-5">
        <h1 className="text-gold font-semibold text-lg mb-3">📷 Admin Login</h1>
        <input type="password" autoComplete="current-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password"
          className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg px-3 py-2.5 text-base outline-none focus:border-gold" />
        <button disabled={busy} className="w-full mt-3.5 bg-gold text-black font-semibold rounded-lg py-2.5 disabled:opacity-50">{busy ? 'Ruko…' : 'Login'}</button>
      </form>
      {msg && <p className={`text-center text-sm mt-3 ${msg.err ? 'text-[#f99]' : 'text-[#9f9]'}`}>{msg.t}</p>}
    </div>
  );
}

function Password({ toast, fail }: { toast: (m: string, e?: boolean) => void; fail: (e: unknown) => void }) {
  const [o, setO] = useState({ current: '', next: '', again: '' });
  const f = (k: keyof typeof o, label: string) => (
    <div><label className="block text-xs text-[#999] mt-3 mb-1">{label}</label>
      <input type="password" autoComplete={k === 'current' ? 'current-password' : 'new-password'} value={o[k]} onChange={(e) => setO({ ...o, [k]: e.target.value })}
        className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg px-3 py-2.5 text-base outline-none focus:border-gold" /></div>
  );
  return (
    <Card title="Admin password badlo">
      {f('current', 'Purana password')}{f('next', 'Naya password (kam se kam 8)')}{f('again', 'Naya password dobara')}
      <Hint>Badalte hi baaki sab phone/laptop se logout ho jayega.</Hint>
      <div className="mt-3"><Btn onClick={async () => {
        if (o.next !== o.again) return toast('Dono naye password same nahi hain', true);
        if (o.next.length < 8) return toast('Kam se kam 8 characters', true);
        try { await api('/password', { method: 'POST', body: JSON.stringify({ current: o.current, next: o.next }) }); setO({ current: '', next: '', again: '' }); toast('Password badal gaya ✓'); }
        catch (e) { fail(e); }
      }}>🔑 Password badlo</Btn></div>
    </Card>
  );
}
