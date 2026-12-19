// Admin password + signed login cookie.
// Password: .env ADMIN_PASSWORD until changed from the panel; then a scrypt hash in data/auth.json.
// The signing key depends on the current password, so changing it logs out every other device.
import crypto from 'node:crypto';
import path from 'node:path';
import { DATA_DIR, atomicWrite, readJson } from './paths';
import { single } from './single';

const FILE = path.join(DATA_DIR, 'auth.json');
export const COOKIE = 'zz_admin';
export const TTL = 30 * 24 * 3600 * 1000;

interface Stored { salt: string; hash: string }
const st = single<{ stored: Stored | null; secret: string }>('auth', () => ({
  stored: readJson<Stored | null>(FILE, null),
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
}));

const scrypt = (pw: string, salt: Buffer) => crypto.scryptSync(pw, salt, 32);
const sha = (s: string) => crypto.createHash('sha256').update(s).digest();
const envPw = () => process.env.ADMIN_PASSWORD || '';

export function configured() { return !!st.stored || envPw().length >= 8; }
export function verifyPassword(pw: string): boolean {
  if (st.stored) return crypto.timingSafeEqual(scrypt(pw, Buffer.from(st.stored.salt, 'hex')), Buffer.from(st.stored.hash, 'hex'));
  if (envPw().length < 8) return false;
  return crypto.timingSafeEqual(sha(pw), sha(envPw()));
}
export function setPassword(pw: string) {
  const salt = crypto.randomBytes(16);
  st.stored = { salt: salt.toString('hex'), hash: scrypt(pw, salt).toString('hex') };
  atomicWrite(FILE, JSON.stringify(st.stored), 0o600);
}
const key = () => crypto.createHmac('sha256', st.secret).update(st.stored ? st.stored.hash : 'env:' + envPw()).digest();
const sign = (v: string) => crypto.createHmac('sha256', key()).update(v).digest('base64url');
export function makeToken() { const exp = String(Date.now() + TTL); return `${exp}.${sign(exp)}`; }
export function checkToken(t: string | undefined): boolean {
  const [exp, sig] = String(t || '').split('.');
  if (!exp || !sig || !(Number(exp) > Date.now())) return false;
  const good = sign(exp);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}
