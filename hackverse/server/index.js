// Start the API:  node server/index.js   (or npm run server)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Minimal .env loader (so no extra package is needed). Real environment variables win.
const envFile = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i.exec(line);
    if (m && !line.trim().startsWith('#') && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const { createApp } = await import('./app.js');
const app = await createApp();
const port = await app.listen();
console.log(`\n  Hackverse API running on http://localhost:${port}`);
if (app.cfg.demo) console.log('  Demo mode is ON: participant@hackverse.com / password123, admin@hackverse.com / admin123, judge@hackverse.com / judge123');
if (app.cfg.staffCode) console.log(`  Staff signup code: ${app.cfg.staffCode}`);
console.log('');

const stop = () => { app.close().then(() => process.exit(0)); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
