import type { NextRequest } from 'next/server';
import { adminGuard, json } from '@/lib/http';
import { getStats } from '@/lib/stats';

export const dynamic = 'force-dynamic';
export async function GET(req: NextRequest) {
  const deny = await adminGuard(req, false); if (deny) return deny;
  return json(getStats());
}
