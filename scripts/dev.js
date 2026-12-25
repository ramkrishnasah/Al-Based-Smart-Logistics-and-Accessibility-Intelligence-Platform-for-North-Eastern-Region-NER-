const { spawn } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const procs = [
  spawn(npmCmd, ['--prefix', 'backend', 'start'], { cwd: root, stdio: 'inherit', shell: isWin }),
  spawn(npmCmd, ['--prefix', 'frontend', 'run', 'dev'], { cwd: root, stdio: 'inherit', shell: isWin }),
];

function shutdown() {
  for (const p of procs) {
    try { p.kill('SIGTERM'); } catch {}
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
procs.forEach((p) => p.on('exit', (code) => { if (code && code !== 0) shutdown(); }));
