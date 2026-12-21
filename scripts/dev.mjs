import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const commands = [
  ['Backend', ['backend/server.js']],
  ['Frontend', ['node_modules/vite/bin/vite.js', '--strictPort']]
];
const children = [];
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = code;
}
for (const [name, args] of commands) {
  const child = spawn(process.execPath, args.map((arg, i) => i === 0 ? path.join(root, arg) : arg), { cwd: root, stdio: 'inherit', env: { ...process.env, NODE_ENV: 'development' } });
  children.push(child);
  child.on('error', error => { console.error(`${name} failed: ${error.message}`); stop(1); });
  child.on('exit', (code, signal) => {
    if (!stopping) {
      console.error(`${name} stopped (${code ?? signal}). Stopping Tutorly.`);
      stop(code || 1);
    }
  });
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
