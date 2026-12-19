import type { NextRequest } from 'next/server';
import { adminGuard, json } from '@/lib/http';
import { snapshot } from '@/lib/live';

export const dynamic = 'force-dynamic';
export async function GET(req: NextRequest) {
  const deny = await adminGuard(req, false); if (deny) return deny;
  return json(snapshot());
}
