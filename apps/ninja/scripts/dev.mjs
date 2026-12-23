/**
 * Dev of the Ninja app: Postgres up, then the server and Vite side by side; one stops, the other follows.
 *
 * Design: features/ninja-epic/ninja-skeleton/ninja-skeleton.design.md
 * Requirements: R-NINJASKELETON-05
 *
 * Design: features/ninja-epic/ninja-deploy/ninja-deploy.design.md
 * Requirements: R-NINJADEPLOY-65
 */
import { spawn, spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDirectory = join(dirname(fileURLToPath(import.meta.url)), '..');
const LOCAL_DATABASE_URL = 'postgres://ninja:ninja@127.0.0.1:5443/ninja';

/** The environment of the dev server: the auth is disabled unless the caller's environment already says otherwise. */
export function serverEnvironment(env = process.env) {
  return {
    ...env,
    PORT: '8081',
    DATABASE_URL: env.DATABASE_URL ?? LOCAL_DATABASE_URL,
    AUTH_DISABLED: env.AUTH_DISABLED ?? 'true',
  };
}

/** Runs `db:up`; false when Docker could not bring Postgres up. */
export function databaseUp(run = spawnSync) {
  const { status } = run('yarn', ['run', 'db:up'], {
    cwd: appDirectory,
    stdio: 'inherit',
  });
  return status === 0;
}

/** Runs the server and Vite; resolves with the exit code of the first to stop, after stopping the other. */
export function runBoth() {
  const server = spawn('node', ['--watch', 'server/src/main.ts'], {
    cwd: appDirectory,
    stdio: 'inherit',
    env: serverEnvironment(),
  });
  const vite = spawn('yarn', ['exec', 'vite', 'ui'], {
    cwd: appDirectory,
    stdio: 'inherit',
  });
  return new Promise((resolve) => {
    let settled = false;
    const children = [server, vite];
    const finish = (code, signal) => {
      if (settled) {
        return;
      }
      settled = true;
      for (const child of children) {
        child.kill('SIGTERM');
      }
      resolve(code ?? (signal === null ? 1 : 0));
    };
    for (const child of children) {
      child.on('exit', finish);
    }
    for (const signal of ['SIGINT', 'SIGTERM']) {
      process.once(signal, () => finish(0, signal));
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!databaseUp()) {
    process.stderr.write('Postgres could not start: docker compose up failed\n');
    process.exit(1);
  }
  process.exit(await runBoth());
}
