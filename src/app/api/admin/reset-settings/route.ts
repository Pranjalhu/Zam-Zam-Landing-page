import type { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { adminGuard, json } from '@/lib/http';
import { resetSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export async function POST(req: NextRequest) {
  const deny = await adminGuard(req); if (deny) return deny;
  const s = resetSettings();
  revalidatePath('/');
  return json(s);
}
