import path from 'node:path';
import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import sharp from 'sharp';
import { adminGuard, json } from '@/lib/http';
import { UPLOAD_DIR, atomicWrite } from '@/lib/paths';

export const dynamic = 'force-dynamic';
const MAX = 15 * 1024 * 1024;

// Photo upload: re-encoded to WebP (so only real images are stored) and resized for fast pages
export async function POST(req: NextRequest) {
  const deny = await adminGuard(req); if (deny) return deny;
  if (Number(req.headers.get('content-length') || 0) > MAX + 100_000) return json({ error: 'Photo 15 MB se badi hai' }, 413);
  let file: File | null = null;
  try { const f = (await req.formData()).get('file'); file = f instanceof File ? f : null; } catch { return json({ error: 'Upload fail' }, 400); }
  if (!file) return json({ error: 'File nahi mili' }, 400);
  if (file.size > MAX) return json({ error: 'Photo 15 MB se badi hai' }, 413);
  const max = Math.min(Math.max(Number(req.nextUrl.searchParams.get('max')) || 1400, 200), 2000);
  try {
    const buf = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 80e6 }).rotate()
      .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    const name = Date.now().toString(36) + crypto.randomBytes(4).toString('hex') + '.webp';
    atomicWrite(path.join(UPLOAD_DIR, name), buf);
    return json({ url: '/uploads/' + name });
  } catch {
    return json({ error: 'Ye file image nahi lag rahi' }, 400);
  }
}
