import type { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { adminGuard, json } from '@/lib/http';
import { getSettings, saveSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const deny = await adminGuard(req, false); if (deny) return deny;
  return json(getSettings());
}
export async function PUT(req: NextRequest) {
  const deny = await adminGuard(req); if (deny) return deny;
  const text = await req.text();
  if (text.length > 1_000_000) return json({ error: 'Bahut bada data' }, 413);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return json({ error: 'invalid' }, 400); }
  if (!body || typeof body !== 'object' || !Array.isArray((body as { buttons?: unknown }).buttons)) return json({ error: 'invalid' }, 400);
  const saved = saveSettings(body);
  revalidatePath('/'); // public page rebuilt with new content
  return json(saved);
}
