// Next "standalone" output needs the static files copied next to its server.js
import fs from 'node:fs';
const D = '.next-build';
const cp = (a, b) => fs.existsSync(a) && fs.cpSync(a, b, { recursive: true });
fs.rmSync(`${D}/standalone/${D}/static`, { recursive: true, force: true });
cp(`${D}/static`, `${D}/standalone/${D}/static`);
cp('public', `${D}/standalone/public`);
console.log('postbuild: static files copied');
