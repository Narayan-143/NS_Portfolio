import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const wranglerCli = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));
const wrangler = spawn(process.execPath, [wranglerCli, 'dev', '--local', ...process.argv.slice(2)], {
  env: {
    ...process.env,
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
    CLOUDFLARE_INCLUDE_PROCESS_ENV: 'false',
  },
  stdio: 'inherit',
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => wrangler.kill(signal));
}

wrangler.on('error', (error) => {
  process.stderr.write(`Unable to start local Wrangler: ${error.message}\n`);
  process.exitCode = 1;
});
wrangler.on('close', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
