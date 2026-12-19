import path from 'node:path';
import fs from 'node:fs';

// Everything the admin saves lives here (settings, photos, stats). Survives updates.
export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const CACHE_DIR = path.join(DATA_DIR, 'cache');
for (const d of [DATA_DIR, UPLOAD_DIR, CACHE_DIR]) fs.mkdirSync(d, { recursive: true });

export function atomicWrite(file: string, data: string | Uint8Array, mode?: number) {
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, data, mode ? { mode } : undefined);
  fs.renameSync(tmp, file);
}
export function readJson<T>(file: string, fallback: T): T {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) as T; } catch { return fallback; }
}
