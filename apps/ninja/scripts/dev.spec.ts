import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
// @ts-expect-error the script is plain JavaScript
import { databaseUp, serverEnvironment } from './dev.mjs';

// R-NINJASKELETON-05
describe('dev', () => {
  it('databaseUp is true only when db:up exits 0', () => {
    expect(databaseUp(() => ({ status: 0 }))).toBe(true);
    expect(databaseUp(() => ({ status: 1 }))).toBe(false);
    expect(databaseUp(() => ({ status: null }))).toBe(false);
  });

  it('does not start the server when db:up fails: names Postgres, exits 1', () => {
    const fakeBin = fileURLToPath(new URL('./fake-yarn/', import.meta.url));
    const run = spawnSync('node', ['scripts/dev.mjs'], {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      env: { ...process.env, PATH: `${fakeBin}:${process.env.PATH}` },
      encoding: 'utf8',
    });
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('Postgres could not start: docker compose up failed');
  });
});

// R-NINJADEPLOY-65
describe('serverEnvironment', () => {
  it('disables the auth of the dev server', () => {
    expect(serverEnvironment({}).AUTH_DISABLED).toBe('true');
  });

  it('keeps an AUTH_DISABLED the environment already sets', () => {
    expect(serverEnvironment({ AUTH_DISABLED: 'false' }).AUTH_DISABLED).toBe('false');
  });

  it('keeps the port of the dev server and a given database', () => {
    expect(serverEnvironment({ DATABASE_URL: 'postgres://x' })).toMatchObject({
      PORT: '8081',
      DATABASE_URL: 'postgres://x',
    });
  });
});
