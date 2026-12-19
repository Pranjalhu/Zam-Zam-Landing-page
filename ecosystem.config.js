// PM2 config — single process on purpose (visitor counters live in memory).
// One process handled ~13,000 requests/sec in the load test, far above 1 lakh/day.
module.exports = {
  apps: [{
    name: 'zamzam-landing',
    script: 'server.js',
    cwd: __dirname,
    instances: 1,
    exec_mode: 'fork',
    max_memory_restart: '400M',
    env: { NODE_ENV: 'production' },
  }],
};
