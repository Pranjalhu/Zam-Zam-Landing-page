import type { NextRequest } from 'next/server';
import { ipOf, isBot, limiter, noContent } from '@/lib/http';
import { recordView } from '@/lib/stats';
import { liveVisit } from '@/lib/live';

export const dynamic = 'force-dynamic';
const limited = limiter('hit', 30, 60_000);

// Visit counter (sent by the page's tiny script — bots without JS aren't counted)
export async function POST(req: NextRequest) {
  if (!isBot(req) && !limited(ipOf(req))) {
    recordView(ipOf(req), req.headers.get('user-agent') || '');
    liveVisit(req.nextUrl.searchParams.get('s') || '');
  }
  return noContent();
}
