import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const rawArgs = process.argv.slice(2);
const forwardedArgs = [];
let uiOnlyEnabled = false;

for (const arg of rawArgs) {
  if (arg === '--ui-only' || arg === 'ui-only') {
    uiOnlyEnabled = true;
    continue;
  }

  forwardedArgs.push(arg);
}

const env = {
  ...process.env,
  ...(uiOnlyEnabled ? { UI_ONLY: process.env.UI_ONLY || '1' } : {}),
};

const nuxtBinPath = fileURLToPath(new URL('../node_modules/nuxt/bin/nuxt.mjs', import.meta.url));
const child = spawn(process.execPath, [nuxtBinPath, 'dev', ...forwardedArgs], {
  stdio: 'inherit',
  env,
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    child.kill(signal);
  });
}

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 0);
});

child.on('error', (error) => {
  console.error('[dev] Failed to start Nuxt:', error);
  process.exit(1);
});
