import { NextResponse, type NextRequest } from 'next/server';
import { getSettings } from '@/lib/settings';
import { safeUrl } from '@/lib/safe';
import { ipOf, isBot, limiter } from '@/lib/http';
import { recordClick } from '@/lib/stats';
import { liveClick } from '@/lib/live';

export const dynamic = 'force-dynamic';
const limited = limiter('click', 60, 60_000);
const H = { 'Cache-Control': 'no-store, max-age=0', 'X-Robots-Tag': 'noindex' };

// Button click → count → redirect to the latest link set in admin
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = getSettings().buttons.find((x) => x.id === id && x.enabled);
  const url = b ? safeUrl(b.url) : '#';
  if (!b || url === '#') return NextResponse.redirect(new URL('/', req.url), { status: 302, headers: H });
  if (!isBot(req) && !limited(ipOf(req))) { recordClick(b.id); liveClick(b.id); }
  return new NextResponse(null, { status: 302, headers: { ...H, Location: url.startsWith('/') ? new URL(url, req.url).toString() : url } });
}
