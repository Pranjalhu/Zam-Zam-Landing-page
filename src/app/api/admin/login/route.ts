import type { NextRequest } from 'next/server';
import { ipOf, json, limiter, setLoginCookie } from '@/lib/http';
import { verifyPassword, configured } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const limited = limiter('login', 10, 15 * 60_000);

export async function POST(req: NextRequest) {
  if (limited(ipOf(req))) return json({ error: 'Bahut galat try. 15 minute baad try karein.' }, 429);
  if (!configured()) return json({ error: 'Server par ADMIN_PASSWORD set nahi hai (.env)' }, 500);
  const body = (await req.json().catch(() => ({}))) as { password?: unknown };
  if (!verifyPassword(String(body.password ?? '').slice(0, 200))) return json({ error: 'Galat password' }, 401);
  return setLoginCookie(json({ ok: true }), req);
}
