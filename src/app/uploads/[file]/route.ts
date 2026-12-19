import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { UPLOAD_DIR } from '@/lib/paths';

export const dynamic = 'force-dynamic';
const TYPES: Record<string, string> = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };

// Original uploaded photo (nginx serves /uploads directly in production; this is the fallback)
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const m = file.match(/^[a-z0-9]+\.(webp|jpg|png)$/);
  const p = m && path.join(UPLOAD_DIR, file);
  if (!m || !p || !fs.existsSync(p)) return new NextResponse('Not found', { status: 404 });
  return new NextResponse(fs.readFileSync(p), { headers: { 'Content-Type': TYPES[m[1]], 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
