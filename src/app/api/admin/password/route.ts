import type { NextRequest } from 'next/server';
import { adminGuard, ipOf, json, limiter, setLoginCookie } from '@/lib/http';
import { verifyPassword, setPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const limited = limiter('pw', 10, 15 * 60_000);

export async function POST(req: NextRequest) {
  const deny = await adminGuard(req); if (deny) return deny;
  if (limited(ipOf(req))) return json({ error: 'Bahut try ho gaye, 15 minute baad.' }, 429);
  const { current, next } = (await req.json().catch(() => ({}))) as { current?: unknown; next?: unknown };
  if (!verifyPassword(String(current ?? '').slice(0, 200))) return json({ error: 'Purana password galat hai' }, 400);
  const pw = String(next ?? '');
  if (pw.length < 8 || pw.length > 200) return json({ error: 'Naya password 8 se 200 characters ka ho' }, 400);
  setPassword(pw);
  // Other devices are logged out (key changed); this device gets a fresh login
  return setLoginCookie(json({ ok: true }), req);
}
