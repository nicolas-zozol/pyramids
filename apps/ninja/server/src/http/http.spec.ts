import { request as httpRequest } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Writable } from 'node:stream';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createActionLoop, createPostgresActionStore } from '../actions/index.ts';
import { freshPool } from '../test-support/database.ts';
import { buildServer } from './index.ts';

let pool: Pool;

beforeAll(async () => {
  pool = await freshPool();
});

beforeEach(async () => {
  await pool.query('TRUNCATE action_result, action RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await pool.end();
});

const sink = new Writable({ write: (_c, _e, done) => done() });
const apps: ReturnType<typeof buildServer>[] = [];

function setup(longPollTimeoutMs = 50, options: { pool?: Pool; uiDirectory?: string } = {}) {
  const loop = createActionLoop(createPostgresActionStore(pool));
  const app = buildServer({
    loop,
    longPollTimeoutMs,
    pool: options.pool ?? pool,
    uiDirectory: options.uiDirectory,
    logStream: sink,
  });
  apps.push(app);
  return { loop, app };
}

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

const post = (app: ReturnType<typeof buildServer>, payload: unknown) =>
  app.inject({
    method: 'POST',
    url: '/api/actions',
    payload: payload as object,
  });
const valid = { type: 'open-url', url: 'https://example.com' };

// R-ACTIONLOOP-01, 02
describe('POST /api/actions', () => {
  it('201 with the Action, ids increasing, extra fields ignored', async () => {
    const { app } = setup();
    const a = await post(app, { ...valid, extra: 1 });
    const b = await post(app, valid);
    expect(a.statusCode).toBe(201);
    expect(a.json()).toMatchObject({ id: 1, type: 'open-url', url: valid.url });
    expect(a.json()).not.toHaveProperty('extra');
    expect(b.json().id).toBe(2);
  });

  it.each([
    [{ type: 'nope', url: 'https://a.com' }],
    [{ type: 'open-url', url: 'javascript:alert(1)' }],
    [{ type: 'open-url', url: 'file:///x' }],
    [{ type: 'open-url' }],
    [[1]],
  ])('400 and nothing stored for %j', async (body) => {
    const { app } = setup();
    const res = await post(app, body);
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'bad-request' });
    const list = await app.inject({ url: '/api/actions?after=0' });
    expect(list.body).toBe('{"actions":[]}');
  });

  it('400 on unreadable JSON, 415 on another content type', async () => {
    const { app } = setup();
    const bad = await app.inject({
      method: 'POST',
      url: '/api/actions',
      headers: { 'content-type': 'application/json' },
      payload: '{nope',
    });
    expect(bad.statusCode).toBe(400);
    const text = await app.inject({
      method: 'POST',
      url: '/api/actions',
      headers: { 'content-type': 'text/plain' },
      payload: 'hello',
    });
    expect(text.statusCode).toBe(415);
    expect(text.json()).toEqual({ error: 'media-type' });
  });
});

// R-ACTIONLOOP-21..24, 26
describe('GET /api/actions', () => {
  it.each([
    '',
    '?after=',
    '?after=-1',
    '?after=1.5',
    '?after=abc',
    '?after=1&after=2',
    '?after=99999999999999999999',
  ])('400 for %j', async (query) => {
    const { app } = setup();
    const res = await app.inject({ url: `/api/actions${query}` });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'bad-request' });
  });

  it('answers at once with every action past after, in order', async () => {
    const { app } = setup();
    await post(app, valid);
    await post(app, valid);
    const all = await app.inject({ url: '/api/actions?after=0' });
    expect(all.json().actions.map((a: { id: number }) => a.id)).toEqual([1, 2]);
    const some = await app.inject({ url: '/api/actions?after=1' });
    expect(some.json().actions.map((a: { id: number }) => a.id)).toEqual([2]);
  });

  it('waits, then answers when an action is posted', async () => {
    const { app } = setup(2000);
    const waiting = app.inject({ url: '/api/actions?after=0' });
    await new Promise((r) => setTimeout(r, 20));
    await post(app, valid);
    expect((await waiting).json().actions).toHaveLength(1);
  });

  it('times out with the exact empty body', async () => {
    const { app } = setup(20);
    const res = await app.inject({ url: '/api/actions?after=0' });
    expect(res.statusCode).toBe(200);
    expect(res.body).toBe('{"actions":[]}');
  });

  it('a close answers the open long-poll without waiting for the deadline', async () => {
    const { app } = setup(20000);
    const waiting = app.inject({ url: '/api/actions?after=0' });
    await new Promise((r) => setTimeout(r, 20));
    await app.close();
    expect((await waiting).body).toBe('{"actions":[]}');
  });

  it('releases the wait when the client disconnects', async () => {
    const { app, loop } = setup(20000);
    await app.listen({ host: '127.0.0.1', port: 0 });
    const port = (app.server.address() as AddressInfo).port;
    const req = httpRequest({
      host: '127.0.0.1',
      port,
      path: '/api/actions?after=0',
    });
    req.on('error', () => {});
    req.end();
    await until(() => loop.pendingWaits() === 1);
    req.destroy();
    await until(() => loop.pendingWaits() === 0);
    await post(app, valid);
    const next = await app.inject({ url: '/api/actions?after=0' });
    expect(next.json().actions).toHaveLength(1);
  });
});

async function until(check: () => boolean) {
  for (let i = 0; i < 100 && !check(); i++) {
    await new Promise((r) => setTimeout(r, 10));
  }
  expect(check()).toBe(true);
}

// R-ACTIONLOOP-41, 42, 63
describe('results', () => {
  it('stores and rereads results in order, [] when none', async () => {
    const { app } = setup();
    await post(app, valid);
    const empty = await app.inject({ url: '/api/tasks/1/results' });
    expect(empty.json()).toEqual({ results: [] });
    const r1 = await app.inject({
      method: 'POST',
      url: '/api/tasks/1/results',
      payload: { ok: true },
    });
    expect(r1.statusCode).toBe(201);
    expect(r1.json()).toMatchObject({ actionId: 1, body: { ok: true } });
    await app.inject({
      method: 'POST',
      url: '/api/tasks/1/results',
      payload: JSON.stringify('two'),
      headers: { 'content-type': 'application/json' },
    });
    const all = await app.inject({ url: '/api/tasks/1/results' });
    expect(all.json().results.map((r: { body: unknown }) => r.body)).toEqual([
      { ok: true },
      'two',
    ]);
  });

  it('404 for an unknown or non-integer id', async () => {
    const { app } = setup();
    for (const id of ['7', 'abc']) {
      const get = await app.inject({ url: `/api/tasks/${id}/results` });
      expect(get.statusCode).toBe(404);
      expect(get.json()).toEqual({ error: 'not-found' });
      const p = await app.inject({
        method: 'POST',
        url: `/api/tasks/${id}/results`,
        payload: { a: 1 },
      });
      expect(p.statusCode).toBe(404);
    }
  });

  it('400 on empty body, 415 on another content type', async () => {
    const { app } = setup();
    await post(app, valid);
    const empty = await app.inject({
      method: 'POST',
      url: '/api/tasks/1/results',
      headers: { 'content-type': 'application/json' },
      payload: '',
    });
    expect(empty.statusCode).toBe(400);
    const text = await app.inject({
      method: 'POST',
      url: '/api/tasks/1/results',
      headers: { 'content-type': 'text/plain' },
      payload: 'x',
    });
    expect(text.statusCode).toBe(415);
  });

  it('404 on an unknown /api route', async () => {
    const { app } = setup();
    const res = await app.inject({ url: '/api/nothing' });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: 'not-found' });
  });
});

// R-NINJASKELETON-41
describe('GET /api/health', () => {
  it('200 ok when the database answers', async () => {
    const { app } = setup();
    const res = await app.inject({ url: '/api/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });

  it('goes 503 when the database stops answering, then 200 when it answers again', async () => {
    let failing = false;
    const switchable = {
      query: (...args: Parameters<Pool['query']>) =>
        failing ? Promise.reject(new Error('down')) : pool.query(...args),
    } as unknown as Pool;
    const { app } = setup(50, { pool: switchable });
    expect((await app.inject({ url: '/api/health' })).statusCode).toBe(200);
    failing = true;
    const down = await app.inject({ url: '/api/health' });
    expect(down.statusCode).toBe(503);
    expect(down.json()).toEqual({ status: 'unavailable' });
    failing = false;
    expect((await app.inject({ url: '/api/health' })).statusCode).toBe(200);
  });
});

// R-NINJASKELETON-26, 23
describe('database errors and jsonb', () => {
  it('500 unavailable when the database fails on an action route', async () => {
    const broken = createActionLoop({
      add: async () => {
        throw new Error('db');
      },
      listAfter: async () => [],
      addResult: async () => undefined,
      resultsOf: async () => undefined,
    });
    const app = buildServer({ loop: broken, longPollTimeoutMs: 50, pool, logStream: sink });
    apps.push(app);
    const res = await post(app, valid);
    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({ error: 'unavailable' });
  });

  it('400 on a result body with a NUL in a string', async () => {
    const { app } = setup();
    await post(app, valid);
    const res = await app.inject({
      method: 'POST',
      url: '/api/tasks/1/results',
      headers: { 'content-type': 'application/json' },
      payload: '{"text":"a\\u0000b"}',
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'bad-request' });
  });

  it('all methods on an unknown /api route answer 404 JSON', async () => {
    const { app } = setup();
    for (const method of ['GET', 'POST', 'DELETE', 'PUT'] as const) {
      const res = await app.inject({ method, url: '/api/inconnue' });
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: 'not-found' });
    }
  });
});

// R-NINJASKELETON-42, 43
describe('serving the UI', () => {
  async function uiDirectory() {
    const dir = await mkdtemp(join(tmpdir(), 'ui-'));
    await mkdir(join(dir, 'assets'));
    await writeFile(join(dir, 'index.html'), '<html>shell</html>');
    await writeFile(join(dir, 'assets', 'app.js'), 'console.log(1)');
    return dir;
  }

  it('serves assets immutable and 404 when one is missing', async () => {
    const { app } = setup(50, { uiDirectory: await uiDirectory() });
    const ok = await app.inject({ url: '/assets/app.js' });
    expect(ok.statusCode).toBe(200);
    expect(ok.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    const missing = await app.inject({ url: '/assets/inconnu.js' });
    expect(missing.statusCode).toBe(404);
    expect(missing.body).not.toContain('shell');
    expect(missing.headers['cache-control']).toBeUndefined();
  });

  it.each(['/', '/forums', '/reddit', '/x', '/n/importe/quoi'])(
    'GET %s renders index.html, no-cache',
    async (url) => {
      const { app } = setup(50, { uiDirectory: await uiDirectory() });
      const res = await app.inject({ url });
      expect(res.statusCode).toBe(200);
      expect(res.body).toBe('<html>shell</html>');
      expect(res.headers['cache-control']).toBe('no-cache');
    },
  );

  it('answers 404 to another method outside /api, and 404 JSON on /api/*', async () => {
    const { app } = setup(50, { uiDirectory: await uiDirectory() });
    expect((await app.inject({ method: 'POST', url: '/forums' })).statusCode).toBe(404);
    const unknown = await app.inject({ url: '/api/inconnue' });
    expect(unknown.statusCode).toBe(404);
    expect(unknown.json()).toEqual({ error: 'not-found' });
  });

  it('serves no interface without uiDirectory', async () => {
    const { app } = setup();
    expect((await app.inject({ url: '/' })).statusCode).toBe(404);
    expect((await app.inject({ url: '/reddit' })).statusCode).toBe(404);
  });
});
