import type { Metadata, Viewport } from 'next';
import type { CSSProperties } from 'react';
import { getSettings } from '@/lib/settings';
import { safeUrl, safeColor } from '@/lib/safe';
import type { Btn, Settings } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { Photo, smallUrl } from '@/components/Photo';

// Static page, rebuilt instantly whenever the admin saves (revalidatePath('/'))
export const dynamic = 'force-static';

const SITE = process.env.SITE_URL || '';
const abs = (u: string) => (u.startsWith('/') && SITE ? SITE.replace(/\/$/, '') + u : u);

export async function generateMetadata(): Promise<Metadata> {
  const s = getSettings();
  const og = s.brand.logo || s.top.photos[1] || s.top.photos[0];
  return {
    title: s.brand.pageTitle,
    description: s.brand.metaDescription,
    ...(SITE ? { metadataBase: new URL(SITE) } : {}),
    openGraph: { type: 'website', title: s.brand.pageTitle, description: s.brand.metaDescription, ...(og ? { images: [abs(safeUrl(og))] } : {}) },
    icons: { icon: "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#070707" stroke="#f5b921" stroke-width="4"/><text x="32" y="43" text-anchor="middle" font-family="Georgia,serif" font-size="30" font-style="italic" fill="#f5b921">Z</text></svg>') },
  };
}
export async function generateViewport(): Promise<Viewport> {
  return { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: safeColor(getSettings().theme.background, '#070707') };
}

// Visit counter + live ping (every 25 s while visible, stops after ~17 min)
const BEACON = "(function(){var s;try{s=sessionStorage.getItem('zz_sid');if(!s){s=Math.random().toString(36).slice(2,12);sessionStorage.setItem('zz_sid',s)}}catch(e){s=Math.random().toString(36).slice(2,12)}function p(u){try{navigator.sendBeacon?navigator.sendBeacon(u):fetch(u,{method:'POST',keepalive:true})}catch(e){}}p('/api/hit?s='+s);var n=0,t=setInterval(function(){if(document.visibilityState==='visible'){p('/api/ping?s='+s);if(++n>40)clearInterval(t)}},25000);document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&n<=40)p('/api/ping?s='+s)})})();";

const d = (n: number) => ({ '--d': `${n}s` }) as CSSProperties;

function Buttons({ list, still }: { list: Btn[]; still?: boolean }) {
  return (
    <div className="btns">
      {list.filter((b) => b.enabled).map((b, i) => (
        <a key={b.id} className={`zb ${b.style}${still ? ' nofu' : ''}`} href={`/go/${encodeURIComponent(b.id)}`} rel="nofollow noopener" style={d(0.35 + i * 0.08)}>
          <span>{b.label}</span>
          {b.icon && <i className="zi"><Icon name={b.icon} /></i>}
        </a>
      ))}
    </div>
  );
}

function Logo({ s }: { s: Settings }) {
  if (s.brand.logo) return <div className="logo"><Photo src={s.brand.logo} alt={s.brand.name} sizes="120px" w={360} priority /></div>;
  const [first, ...rest] = s.brand.name.trim().split(/\s+/);
  return (
    <div className="logo" role="img" aria-label={s.brand.name}>
      <div className="logo-in"><Icon name="fas fa-camera" className="lc" /><b>{first}</b><small>{rest.join(' ').toUpperCase()}</small></div>
    </div>
  );
}

export default function Page() {
  const s = getSettings();
  const t = s.theme;
  const photos = s.top.photos.filter(Boolean).slice(0, 5);
  const bgPhoto = s.top.background ? (photos.length === 3 ? photos[1] : photos[0]) : '';
  const chips = s.brand.chips.filter(Boolean);
  const vars = {
    '--bg': safeColor(t.background, '#070707'), '--card': safeColor(t.card, '#111111'), '--g': safeColor(t.gold, '#f5b921'),
    '--gl': safeColor(t.goldLight, '#fce38a'), '--gd': safeColor(t.goldDark, '#c88a04'), '--tx': safeColor(t.text, '#ffffff'), '--mu': safeColor(t.muted, '#b3b3b3'),
  } as CSSProperties;
  const f = s.footer;

  return (
    <div className="zz" style={vars}>
      {s.top.enabled && (
        <header className="top">
          {bgPhoto && <div className="bg" style={{ backgroundImage: `url(${JSON.stringify(smallUrl(bgPhoto))})` }} aria-hidden="true" />}
          <div className="glow" aria-hidden="true" />
          <div className="wrap">
            <div className="fu"><Logo s={s} /></div>
            {s.brand.headline && <h1 className="hl fu" style={d(0.05)}>{s.brand.headline}</h1>}
            {s.brand.tagline && <p className="tag fu" style={d(0.08)}>{s.brand.tagline}</p>}
            {chips.length > 0 && <div className="chips fu" style={d(0.1)}>{chips.map((c, i) => <span key={i}>{c}</span>)}</div>}
            {photos.length > 0 && (
              <div className={`strip fu ${photos.length === 3 ? 'three' : 'n' + photos.length}`} style={d(0.15)}>
                {photos.map((p, i) => (
                  <div className="ph" key={i}>
                    <Photo src={p} alt={`${s.brand.name} photo ${i + 1}`} sizes={photos.length === 3 && i === 1 ? '(max-width:520px) 40vw, 200px' : '(max-width:520px) 32vw, 160px'} priority={i < 3} />
                  </div>
                ))}
              </div>
            )}
            <nav aria-label="Contact"><Buttons list={s.buttons} /></nav>
          </div>
        </header>
      )}
      <main>
        {s.collages.enabled && s.collages.items.length > 0 && (
          <section className="sec albums">
            <div className="sh">{s.collages.badge && <span className="pill">{s.collages.badge}</span>}<h2>{s.collages.title}</h2></div>
            <div className="agrid">
              {s.collages.items.map((c, n) => {
                const pics = c.images.filter(Boolean).slice(0, 3);
                const href = safeUrl(c.url) !== '#' ? `/album/${encodeURIComponent(c.id)}` : '';
                const inner = (
                  <div className="ain">
                    <div className={`ag n${pics.length}`}>
                      {pics.map((im, k) => <div className="cf" key={k}><Photo src={im} alt={c.title} sizes={k === 0 ? '(max-width:640px) 60vw, 280px' : '(max-width:640px) 38vw, 180px'} /></div>)}
                      {c.badge && <span className="abadge"><Icon name="fas fa-fire" /> {c.badge}</span>}
                    </div>
                    <div className="afoot">
                      <div className="at"><b>{c.title}</b>{c.text && <small>{c.text}</small>}</div>
                      {href && <span className="go">{s.collages.linkLabel} <Icon name="fas fa-arrow-right" /></span>}
                    </div>
                  </div>
                );
                return href
                  ? <a key={c.id} className="acard" href={href} rel="nofollow noopener" aria-label={`${c.title} — ${s.collages.linkLabel}`} style={d(n * 0.1)}>{inner}</a>
                  : <div key={c.id} className="acard" style={d(n * 0.1)}>{inner}</div>;
              })}
            </div>
          </section>
        )}
        {s.hero.enabled && (
          <section className="sec">
            <div className="glass intro">
              {s.hero.badge && <span className="pill">{s.hero.badge}</span>}
              <h2>{s.hero.title} <em>{s.hero.highlight}</em></h2>
              {s.hero.text && <p>{s.hero.text}</p>}
            </div>
          </section>
        )}
        {s.services.enabled && s.services.items.length > 0 && (
          <section className="sec">
            <div className="sh"><h2>{s.services.title}</h2>{s.services.subtitle && <p>{s.services.subtitle}</p>}</div>
            <div className="sgrid">
              {s.services.items.map((x, i) => <div className="glass svc" key={i}><i className="si"><Icon name={x.icon} /></i><h3>{x.title}</h3><p>{x.text}</p></div>)}
            </div>
          </section>
        )}
        {s.bottomCta.enabled && (
          <section className="sec">
            <div className="glass cta"><h2>{s.bottomCta.title}</h2>{s.bottomCta.text && <p>{s.bottomCta.text}</p>}<Buttons list={s.buttons} still /></div>
          </section>
        )}
      </main>
      <footer id="contact">
        <p className="fname">{s.brand.name}</p>
        <p>{f.address}{f.phone && <> | <a href={`tel:${f.phone.replace(/[^+\d]/g, '')}`}>{f.phone}</a></>}</p>
        <div className="fl">
          {f.privacy && <details><summary>Privacy Policy</summary><p>{f.privacy}</p></details>}
          {f.terms && <details><summary>Terms of Service</summary><p>{f.terms}</p></details>}
          {safeUrl(f.supportUrl) !== '#' && <a href={safeUrl(f.supportUrl)} rel="nofollow noopener">Contact Support</a>}
        </div>
        <p>&copy; {new Date().getFullYear()} {s.brand.name}. All Rights Reserved.</p>
        {f.disclaimer && <p className="disc">{f.disclaimer}</p>}
      </footer>
      <script dangerouslySetInnerHTML={{ __html: BEACON }} />
    </div>
  );
}
