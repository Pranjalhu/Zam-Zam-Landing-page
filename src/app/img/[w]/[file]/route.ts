import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { UPLOAD_DIR, CACHE_DIR, atomicWrite } from '@/lib/paths';
import { IMG_WIDTHS } from '@/lib/safe';
import { single } from '@/lib/single';

export const dynamic = 'force-dynamic';
const inflight = single('img_inflight', () => new Map<string, Promise<void>>());
const H = { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' };

// Small resized copy of an uploaded photo — made once, then served from disk
export async function GET(_: Request, { params }: { params: Promise<{ w: string; file: string }> }) {
  const { w: ws, file } = await params;
  const w = Number(ws);
  const src = path.join(UPLOAD_DIR, file);
  if (!(IMG_WIDTHS as readonly number[]).includes(w) || !/^[a-z0-9]+\.(webp|jpg|png)$/.test(file) || !fs.existsSync(src)) {
    return new NextResponse('Not found', { status: 404 });
  }
  const out = path.join(CACHE_DIR, `${w}-${file.replace(/\.\w+$/, '.webp')}`);
  if (!fs.existsSync(out)) {
    if (!inflight.has(out)) {
      inflight.set(out, sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer()
        .then((buf) => atomicWrite(out, buf)).finally(() => inflight.delete(out)));
    }
    try { await inflight.get(out); } catch { return new NextResponse(fs.readFileSync(src), { headers: { 'Cache-Control': 'public, max-age=3600' } }); }
  }
  return new NextResponse(fs.readFileSync(out), { headers: H });
}
