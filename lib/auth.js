// Admin password + login token.
// Password comes from .env (ADMIN_PASSWORD) until it is changed from the admin panel;
// after that a scrypt hash is kept in data/auth.json (.env is then ignored for login).
// Login tokens are signed with a key tied to the current password, so changing the
// password logs out every other device.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { DATA_DIR } = require('./store');

const FILE = path.join(DATA_DIR, 'auth.json');
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TTL = 30 * 24 * 3600 * 1000;

function load() { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return null; } }
let stored = load(); // { salt, hash }

if (!stored && String(process.env.ADMIN_PASSWORD || '').length < 8) {
  console.error('ADMIN_PASSWORD (8+ chars) must be set in .env'); process.exit(1);
}

const scrypt = (pw, salt) => crypto.scryptSync(pw, salt, 32);
const sha = (s) => crypto.createHash('sha256').update(s).digest();

function verifyPassword(pw) {
  if (stored) return crypto.timingSafeEqual(scrypt(pw, Buffer.from(stored.salt, 'hex')), Buffer.from(stored.hash, 'hex'));
  return crypto.timingSafeEqual(sha(pw), sha(process.env.ADMIN_PASSWORD));
}
function setPassword(pw) {
  const salt = crypto.randomBytes(16);
  stored = { salt: salt.toString('hex'), hash: scrypt(pw, salt).toString('hex') };
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(stored), { mode: 0o600 });
  fs.renameSync(tmp, FILE);
}
function key() { return crypto.createHmac('sha256', SECRET).update(stored ? stored.hash : 'env:' + process.env.ADMIN_PASSWORD).digest(); }
const sign = (v) => crypto.createHmac('sha256', key()).update(v).digest('base64url');

function makeToken() { const exp = String(Date.now() + TTL); return exp + '.' + sign(exp); }
function checkToken(t) {
  const [exp, sig] = String(t || '').split('.');
  if (!exp || !sig || !(Number(exp) > Date.now())) return false;
  const good = sign(exp);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}

module.exports = { verifyPassword, setPassword, makeToken, checkToken };
