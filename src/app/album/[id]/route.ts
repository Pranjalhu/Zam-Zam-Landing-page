import { NextResponse, type NextRequest } from 'next/server';
import { getSettings } from '@/lib/settings';
import { safeUrl } from '@/lib/safe';
import { ipOf, isBot, limiter } from '@/lib/http';
import { recordClick } from '@/lib/stats';
import { liveClick } from '@/lib/live';

export const dynamic = 'force-dynamic';
const limited = limiter('album', 60, 60_000);
const H = { 'Cache-Control': 'no-store, max-age=0', 'X-Robots-Tag': 'noindex' };

// Album card click → count (as album:<id>) → redirect
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = getSettings().collages.items.find((x) => x.id === id);
  const url = a ? safeUrl(a.url) : '#';
  if (!a || url === '#') return NextResponse.redirect(new URL('/', req.url), { status: 302, headers: H });
  if (!isBot(req) && !limited(ipOf(req))) { recordClick('album:' + a.id); liveClick('album:' + a.id); }
  return new NextResponse(null, { status: 302, headers: { ...H, Location: url.startsWith('/') ? new URL(url, req.url).toString() : url } });
}
