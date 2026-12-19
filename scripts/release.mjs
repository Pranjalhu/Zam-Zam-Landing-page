// Swap the fresh build into place: .next-build → .next-live (the running app is never left without files)
import fs from 'node:fs';
if (!fs.existsSync('.next-build/standalone/server.js')) { console.error('No build found — run npm run build first'); process.exit(1); }
fs.rmSync('.next-old', { recursive: true, force: true });
if (fs.existsSync('.next-live')) fs.renameSync('.next-live', '.next-old');
fs.renameSync('.next-build', '.next-live');
fs.rmSync('.next-old', { recursive: true, force: true });
console.log('release: new build is live (restart the app now)');
