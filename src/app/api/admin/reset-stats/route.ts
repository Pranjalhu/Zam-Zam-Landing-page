import type { NextRequest } from 'next/server';
import { adminGuard, json } from '@/lib/http';
import { resetStats } from '@/lib/stats';

export const dynamic = 'force-dynamic';
export async function POST(req: NextRequest) {
  const deny = await adminGuard(req); if (deny) return deny;
  resetStats();
  return json({ ok: true });
}
