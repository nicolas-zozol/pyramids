import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { freshPool, MIGRATIONS_DIR, TEST_DATABASE_URL } from './test-support/database.ts';
import { start, startupMessage, type Running } from './start.ts';

const running: Running[] = [];
afterEach(async () => {
  for (const { app, pool } of running.splice(0)) {
    await app.close();
    await pool.end();
  }
});

async function uiDirectory(withIndex: boolean) {
  const dir = await mkdtemp(join(tmpdir(), 'ui-'));
  if (withIndex) {
    await writeFile(join(dir, 'index.html'), '<html></html>');
  }
  return dir;
}

const env = { DATABASE_URL: TEST_DATABASE_URL, PORT: '0', AUTH_DISABLED: 'true' };
const PASSWORD = 'a-long-password-123';
const TOKEN = 'a-long-api-token-456';
const production = { DATABASE_URL: TEST_DATABASE_URL, PORT: '0', NODE_ENV: 'production', AUTH_PASSWORD: PASSWORD, AUTH_TOKEN: TOKEN };

async function seedFile(content: unknown = { sites: [], places: [] }) {
  const dir = await mkdtemp(join(tmpdir(), 'seed-'));
  const path = join(dir, 'seed.json');
  await writeFile(path, JSON.stringify(content));
  return path;
}

// R-NINJASKELETON-44, 46
describe('start', () => {
  it('migrates then listens', async () => {
    await (await freshPool()).end();
    const up = await start(env, { migrations: MIGRATIONS_DIR, ui: await uiDirectory(false), seed: await seedFile() });
    running.push(up);
    const res = await up.app.inject({ url: '/api/health' });
    expect(res.statusCode).toBe(200);
  });

  it('names DATABASE_URL when it is absent, and when the database is down, never its value', async () => {
    const directories = { migrations: MIGRATIONS_DIR, ui: await uiDirectory(false), seed: await seedFile() };
    const absent = await start({}, directories).catch((e: unknown) => e);
    expect(startupMessage(absent)).toContain('DATABASE_URL');
    const url = 'postgres://ninja:secret@127.0.0.1:1/ninja';
    const down = await start({ DATABASE_URL: url, AUTH_DISABLED: 'true' }, directories).catch((e: unknown) => e);
    expect(startupMessage(down)).toBe('cannot reach the database of DATABASE_URL');
    expect(startupMessage(down)).not.toContain('secret');
  });

  it('refuses to listen when a migration fails, and names it', async () => {
    const migrations = await mkdtemp(join(tmpdir(), 'migrations-'));
    await writeFile(join(migrations, '9100_broken.sql'), 'NOT SQL;');
    const error = await start(env, { migrations, ui: await uiDirectory(false), seed: await seedFile() }).catch((e: unknown) => e);
    expect(startupMessage(error)).toBe('migration 9100_broken failed');
  });

  it('in production, refuses to start without ui/dist/index.html and names the path', async () => {
    const ui = await uiDirectory(false);
    const error = await start(
      production,
      { migrations: MIGRATIONS_DIR, ui, seed: await seedFile() },
    ).catch((e: unknown) => e);
    expect(startupMessage(error)).toBe(
      `UI build missing: ${join(ui, 'index.html')}, run yarn build:ninja`,
    );
  });

  it('in production with a built UI, serves it', async () => {
    const ui = await uiDirectory(true);
    const up = await start(production, { migrations: MIGRATIONS_DIR, ui, seed: await seedFile() });
    running.push(up);
    expect((await up.app.inject({ url: '/reddit' })).statusCode).toBe(401);
    const login = await up.app.inject({ method: 'POST', url: '/api/login', payload: { password: PASSWORD } });
    const cookie = String(login.headers['set-cookie']).split(';')[0]!;
    expect((await up.app.inject({ url: '/reddit', headers: { cookie } })).body).toBe('<html></html>');
  });

  // R-NINJADEPLOY-64
  it('refuses a production without its secrets, or with the auth disabled, before any connection', async () => {
    const directories = { migrations: MIGRATIONS_DIR, ui: await uiDirectory(true), seed: await seedFile() };
    const unreachable = 'postgres://ninja:secret@127.0.0.1:1/ninja';
    const without = await start({ DATABASE_URL: unreachable, NODE_ENV: 'production' }, directories).catch((e: unknown) => e);
    expect(startupMessage(without)).toContain('AUTH_PASSWORD');
    expect(startupMessage(without)).toContain('AUTH_TOKEN');
    expect(startupMessage(without)).not.toContain('reach the database');
    const disabled = await start({ ...production, DATABASE_URL: unreachable, AUTH_DISABLED: 'true' }, directories).catch(
      (e: unknown) => e,
    );
    expect(startupMessage(disabled)).toContain('AUTH_DISABLED');
    expect(startupMessage(disabled)).not.toContain(PASSWORD);
  });

  // R-FORUMREPLY-21
  it('loads the seed before listening: the sites and the places are there', async () => {
    const seed = await seedFile({
      sites: [{ id: 's', name: 'S', profile: 'p', sitemapUrl: 'https://s.example/sitemap.xml', utmCampaign: 'c' }],
      places: ['forum.example/forum'],
    });
    const up = await start(env, { migrations: MIGRATIONS_DIR, ui: await uiDirectory(false), seed });
    running.push(up);
    expect((await up.app.inject({ url: '/api/sites' })).json().sites).toHaveLength(1);
    expect((await up.app.inject({ url: '/api/places?platform=forum' })).json().places).toHaveLength(1);
  });

  // R-SOURCEVISIT-81
  it('loads the sources of the seed, and refuses to start on a source whose place is missing', async () => {
    const sites = [{ id: 's', name: 'S', profile: 'p', sitemapUrl: 'https://s.example/sitemap.xml', utmCampaign: 'c' }];
    const source = { placeKey: 'forum.example/forum', siteId: 's', sections: ['Bricolage'], cadenceDays: 7 };
    const up = await start(env, {
      migrations: MIGRATIONS_DIR,
      ui: await uiDirectory(false),
      seed: await seedFile({ sites, places: ['forum.example/forum'], sources: [source] }),
    });
    running.push(up);
    expect((await up.app.inject({ url: '/api/tasks' })).json().tasks).toMatchObject([{ type: 'visit' }]);
    const error = await start(env, {
      migrations: MIGRATIONS_DIR,
      ui: await uiDirectory(false),
      seed: await seedFile({ sites, places: [], sources: [{ ...source, placeKey: 'ghost.example/x' }] }),
    }).catch((e: unknown) => e);
    expect(startupMessage(error)).toContain('ghost.example/x');
  });

  it('refuses to start on an invalid seed, and names the entry', async () => {
    const seed = await seedFile({ sites: [], places: ['https://forum.example/forum'] });
    const error = await start(env, {
      migrations: MIGRATIONS_DIR,
      ui: await uiDirectory(false),
      seed,
    }).catch((e: unknown) => e);
    expect(startupMessage(error)).toContain('https://forum.example/forum');
    expect(startupMessage(error)).not.toBe('start failed');
  });
});
