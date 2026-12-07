// `npm run dev` starts the API (port 5000) and the Vite dev server (port 5173) together.
import { spawn } from 'node:child_process';

const run = (name, cmd) => {
  const p = spawn(cmd, { shell: true, stdio: 'inherit' });
  p.on('exit', (code) => { console.log(`[${name}] stopped (${code})`); stop(); });
  return p;
};
const procs = [run('api', 'npm run dev:server'), run('web', 'npm run dev:client')];
let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  procs.forEach((p) => { try { p.kill(); } catch { /* already stopped */ } });
  setTimeout(() => process.exit(0), 300);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
