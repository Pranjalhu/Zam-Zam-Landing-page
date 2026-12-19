// PM2 config — runs the Next.js standalone server. Single process on purpose
// (live visitor counters are kept in memory).
const fs = require('fs');
const path = require('path');

const env = {};
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
} catch {}

module.exports = {
  apps: [{
    name: 'zamzam-landing',
    script: '.next-live/standalone/server.js',
    cwd: __dirname,
    instances: 1,
    exec_mode: 'fork',
    max_memory_restart: '500M',
    kill_timeout: 5000,
    env: {
      ...env,
      NODE_ENV: 'production',
      PORT: env.PORT || '3011',
      HOSTNAME: '127.0.0.1',
      DATA_DIR: path.join(__dirname, 'data'),
    },
  }],
};
