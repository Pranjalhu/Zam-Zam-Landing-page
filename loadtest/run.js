// Load test: node loadtest/run.js [baseUrl]
// Simulates real visitors: page load + visit beacon + button click.
const autocannon = require('autocannon');
const base = process.argv[2] || 'http://127.0.0.1:3000';
// "autocannon" in the user-agent keeps test traffic out of the real visitor/click stats
const UA = 'Mozilla/5.0 (Linux; Android 13; Mobile) Chrome/120 Safari/537.36 autocannon-loadtest';

function run(title, opts) {
  return new Promise((resolve, reject) => {
    autocannon({ url: base, connections: 200, duration: 20, headers: { 'user-agent': UA, 'accept-encoding': 'br, gzip' }, ...opts }, (err, r) => {
      if (err) return reject(err);
      const line = `${title.padEnd(22)} req/sec avg ${Math.round(r.requests.average)} | latency avg ${r.latency.average}ms p99 ${r.latency.p99}ms | errors ${r.errors} timeouts ${r.timeouts} non-2xx/3xx ${r.non2xx - (r['3xx'] || 0)}`;
      console.log(line);
      resolve(r);
    });
  });
}

(async () => {
  console.log('Target:', base, '— 200 parallel users, 20s each\n');
  await run('Landing page (/)', { requests: [{ method: 'GET', path: '/' }] });
  await run('Visit counter', { requests: [{ method: 'POST', path: '/api/hit' }] });
  await run('Button click /go/dm', { requests: [{ method: 'GET', path: '/go/dm' }] });
  await run('Live ping', { requests: [{ method: 'POST', path: '/api/ping?s=loadtest01' }] });
  await run('Resized photo', { requests: [{ method: 'GET', path: '/img/360/' + (process.env.IMG || 'x.webp') }] });
  await run('Mixed visitor flow', { requests: [{ method: 'GET', path: '/' }, { method: 'POST', path: '/api/hit' }, { method: 'GET', path: '/go/join' }] });
  console.log('\n1 lakh visitors/day ≈ 1.2 visitors/sec average (peak hours maybe 20–50/sec).');
})();
