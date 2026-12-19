import type { NextRequest } from 'next/server';
import { ipOf, isBot, limiter, noContent } from '@/lib/http';
import { ping } from '@/lib/live';

export const dynamic = 'force-dynamic';
const limited = limiter('ping', 20, 60_000);

// "This visitor still has the page open"
export async function POST(req: NextRequest) {
  if (!isBot(req) && !limited(ipOf(req))) ping(req.nextUrl.searchParams.get('s') || '');
  return noContent();
}
