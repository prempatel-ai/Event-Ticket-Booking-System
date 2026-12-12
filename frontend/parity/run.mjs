import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
let only = '';
const forwarded = [];
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--only' && args[i + 1]) {
    only = args[i + 1];
    i += 1;
  } else {
    forwarded.push(args[i]);
  }
}

const cleanEnv = { ...process.env, PARITY_ONLY: only, NO_PROXY: '127.0.0.1,localhost' };
delete cleanEnv.http_proxy;
delete cleanEnv.https_proxy;
delete cleanEnv.HTTP_PROXY;
delete cleanEnv.HTTPS_PROXY;

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cliPath = path.join(frontendDir, 'node_modules', '@playwright', 'test', 'cli.js');
const result = spawnSync(
  process.execPath,
  [cliPath, 'test', '-c', 'parity/playwright.config.js', ...forwarded],
  {
    cwd: frontendDir,
    stdio: 'inherit',
    env: cleanEnv,
  }
);
process.exit(result.status ?? 1);
