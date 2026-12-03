import { request as httpRequest } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Writable } from 'node:stream';
import { afterEach, describe, expect, it } from 'vitest';
import { createActionLoop, createMemoryActionStore } from '../actions/index.ts';
import { buildServer } from './index.ts';

const sink = new Writable({ write: (_c, _e, done) => done() });
const apps: ReturnType<typeof buildServer>[] = [];

function setup(longPollTimeoutMs = 50) {
  const loop = createActionLoop(createMemoryActionStore());
  const app = buildServer({ loop, longPollTimeoutMs, logStream: sink });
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
