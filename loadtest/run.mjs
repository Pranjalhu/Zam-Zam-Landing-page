// Load test: node loadtest/run.mjs [baseUrl]
// "autocannon" in the user-agent keeps test traffic out of the real stats.
import autocannon from 'autocannon';
const base = process.argv[2] || 'http://127.0.0.1:3011';
const UA = 'Mozilla/5.0 (Linux; Android 13; Mobile) Chrome/120 Safari/537.36 autocannon-loadtest';
const run = (title, path, method = 'GET') => new Promise((resolve, reject) => {
  autocannon({ timeout: 20, url: base, connections: 200, duration: 20, headers: { 'user-agent': UA, 'accept-encoding': 'br, gzip', ...(process.env.HOST_HEADER ? { host: process.env.HOST_HEADER } : {}) }, requests: [{ method, path }] }, (err, r) => {
    if (err) return reject(err);
    console.log(`${title.padEnd(22)} req/sec avg ${Math.round(r.requests.average)} | latency avg ${r.latency.average}ms p99 ${r.latency.p99}ms | errors ${r.errors} timeouts ${r.timeouts} non-2xx/3xx ${r.non2xx}`);
    resolve(r);
  });
});
console.log('Target:', base, '— 200 parallel users, 20s each\n');
await run('Landing page (/)', '/');
if (!process.env.ONLY_PAGE) await run('Visit counter', '/api/hit?s=loadtest01', 'POST');
if (!process.env.ONLY_PAGE) await run('Live ping', '/api/ping?s=loadtest01', 'POST');
if (!process.env.ONLY_PAGE) await run('Button click /go/dm', '/go/dm');
if (process.env.IMG) await run('Resized photo', '/img/360/' + process.env.IMG);
console.log('\n1 lakh visitors/day ≈ 1.2 visitors/sec average (peak hours maybe 20–50/sec).');
