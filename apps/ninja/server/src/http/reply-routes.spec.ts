import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Writable } from 'node:stream';
import type { FastifyInstance } from 'fastify';
import type { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createActionLoop, createPostgresActionStore } from '../actions/index.ts';
import { freshPool, resetDatabase } from '../test-support/database.ts';
import { buildServer } from './index.ts';
import { wiring } from '../test-support/wiring.ts';

let pool: Pool;
let sitemapServer: Server;
let sitemapBase: string;
let sitemapUp = true;
const sink = new Writable({ write: (_c, _e, done) => done() });
const apps: FastifyInstance[] = [];

beforeAll(async () => {
  pool = await freshPool();
  sitemapServer = createServer((req, res) => {
    if (!sitemapUp || req.url !== '/sitemap.xml') {
      res.statusCode = 500;
      res.end();
      return;
    }
    res.end(
      '<urlset><url><loc>https://robusta.example/a</loc></url><url><loc>https://robusta.example/b?x=1&amp;y=2</loc></url></urlset>',
    );
  });
  await new Promise<void>((r) => sitemapServer.listen(0, '127.0.0.1', r));
  sitemapBase = `http://127.0.0.1:${(sitemapServer.address() as AddressInfo).port}`;
});
beforeEach(async () => {
  sitemapUp = true;
  await resetDatabase(pool);
  await pool.query(
    `INSERT INTO site (id, name, profile, sitemap_url, utm_campaign) VALUES ('robusta', 'Robusta', 'p', $1, 'ninja')`,
    [`${sitemapBase}/sitemap.xml`],
  );
});
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});
afterAll(async () => {
  await pool.end();
  await new Promise((r) => sitemapServer.close(r));
});

function setup() {
  const app = buildServer({
    ...wiring(pool),
    loop: createActionLoop(createPostgresActionStore(pool)),
    longPollTimeoutMs: 50,
    pool,
    logStream: sink,
  });
  apps.push(app);
  return app;
}

const THREAD = 'https://forum.example/forum/t/1';
const create = (app: FastifyInstance, over: object = {}) =>
  app.inject({
    method: 'POST',
    url: '/api/tasks',
    payload: { threadUrl: THREAD, siteId: 'robusta', placeKey: 'forum.example/forum', ...over },
  });
const act = (app: FastifyInstance, payload: object) =>
  app.inject({ method: 'POST', url: '/api/actions', payload });
const result = (app: FastifyInstance, taskId: number, body: object) =>
  app.inject({ method: 'POST', url: `/api/tasks/${taskId}/results`, payload: body });
const actions = async (app: FastifyInstance) => (await app.inject({ url: '/api/actions?after=0' })).json().actions;

async function openTask(app: FastifyInstance, over: object = {}) {
  const task = (await create(app, over)).json().task;
  const action = (await act(app, { type: 'task-open', taskId: task.id })).json();
  return { taskId: task.id as number, actionId: action.id as number, placeId: task.placeId as number };
}

async function allowLinks(placeId: number, messages = 5) {
  await pool.query("UPDATE place SET rules = '{\"linkAfterMessages\": 2}', messages = $2 WHERE id = $1", [placeId, messages]);
}

// R-FORUMREPLY-01, 02, 03
describe('POST /api/tasks', () => {
  it('201 with the TaskView of an open task', async () => {
    const res = await create(setup());
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({
      task: { state: 'open', threadUrl: THREAD, type: 'reply' },
      site: { id: 'robusta' },
      place: { place: { key: 'forum.example/forum' }, verdict: { allowed: false, reason: 'unknown-rule' } },
      reply: {},
    });
  });

  it.each([
    [{ threadUrl: 'nope' }, 400, 'invalid-url'],
    [{ threadUrl: 12 }, 400, 'invalid-url'],
    [{ placeKey: 'http://' }, 400, 'invalid-place-key'],
    [{ siteId: 'nope' }, 404, 'site-not-found'],
    [{ threadUrl: 'https://forum.example/forum2/t/1' }, 422, 'thread-outside-place'],
  ])('%j answers %i %s', async (over, status, code) => {
    const res = await create(setup(), over);
    expect(res.statusCode).toBe(status);
    expect(res.json()).toEqual({ error: code });
  });

  it('409 task-exists with the id of the task, for the same thread however it is written', async () => {
    const app = setup();
    const first = (await create(app)).json();
    const again = await create(app, { threadUrl: 'https://www.forum.example/forum/t/1/?utm_source=x#top' });
    expect(again.statusCode).toBe(409);
    expect(again.json()).toEqual({ error: 'task-exists', taskId: first.task.id });
  });

  it('two simultaneous creations: one 201, one 409 with the id', async () => {
    const app = setup();
    const [a, b] = await Promise.all([create(app), create(app)]);
    expect([a.statusCode, b.statusCode].sort()).toEqual([201, 409]);
    const loser = a.statusCode === 409 ? a : b;
    const winner = a.statusCode === 201 ? a : b;
    expect(loser.json()).toEqual({ error: 'task-exists', taskId: winner.json().task.id });
  });
});

// R-FORUMREPLY-04, 05
describe('queue and views', () => {
  it('lists the open tasks, then the other states on demand', async () => {
    const app = setup();
    const a = (await create(app)).json().task.id;
    const b = (await create(app, { threadUrl: `${THREAD}2` })).json().task.id;
    await act(app, { type: 'task-skip', taskId: b, reason: 'off-topic' });
    expect((await app.inject({ url: '/api/tasks' })).json().tasks.map((t: { id: number }) => t.id)).toEqual([a]);
    expect((await app.inject({ url: '/api/tasks?state=skipped' })).json().tasks.map((t: { id: number }) => t.id)).toEqual([b]);
    expect((await app.inject({ url: '/api/tasks?state=published' })).json()).toEqual({ tasks: [] });
    expect((await app.inject({ url: '/api/tasks?state=weird' })).statusCode).toBe(400);
  });

  it('GET /api/tasks/{id}: the view, 404 task-not-found for an unknown or malformed id', async () => {
    const app = setup();
    const id = (await create(app)).json().task.id;
    expect((await app.inject({ url: `/api/tasks/${id}` })).json().task.id).toBe(id);
    for (const bad of ['99', 'abc', '99999999999999']) {
      const res = await app.inject({ url: `/api/tasks/${bad}` });
      expect([res.statusCode, res.json()]).toEqual([404, { error: 'task-not-found' }]);
    }
  });
});

// R-FORUMREPLY-05, 06
describe('POST /api/actions, reply actions', () => {
  it('publishes task-open, draft-request and published with their taskId', async () => {
    const app = setup();
    const { taskId } = await openTask(app);
    await result(app, taskId, { actionId: 1, kind: 'draft', text: 'hi' });
    expect((await act(app, { type: 'draft-request', taskId })).statusCode).toBe(201);
    expect((await act(app, { type: 'published', taskId })).statusCode).toBe(201);
    expect((await actions(app)).map((a: { type: string; taskId: number }) => [a.type, a.taskId])).toEqual([
      ['task-open', taskId],
      ['draft-request', taskId],
      ['published', taskId],
    ]);
  });

  it('404 task-not-found for an unknown task, and nothing is published', async () => {
    const app = setup();
    const res = await act(app, { type: 'task-open', taskId: 77 });
    expect([res.statusCode, res.json()]).toEqual([404, { error: 'task-not-found' }]);
    expect(await actions(app)).toEqual([]);
  });

  it('400 bad-request without taskId or with an unknown reason', async () => {
    const app = setup();
    expect((await act(app, { type: 'task-open' })).json()).toEqual({ error: 'bad-request' });
    expect((await act(app, { type: 'task-skip', taskId: 1, reason: 'x' })).statusCode).toBe(400);
  });

  it('task-skip passes the task, then publishes; a second skip is 409 and publishes nothing', async () => {
    const app = setup();
    const { taskId } = await openTask(app);
    const skipped = await act(app, { type: 'task-skip', taskId, reason: 'too-old' });
    expect(skipped.statusCode).toBe(201);
    expect((await app.inject({ url: `/api/tasks/${taskId}` })).json().task).toMatchObject({
      state: 'skipped',
      skipReason: 'too-old',
    });
    const again = await act(app, { type: 'task-skip', taskId, reason: 'answered' });
    expect([again.statusCode, again.json()]).toEqual([409, { error: 'task-not-open' }]);
    expect(await actions(app)).toHaveLength(2);
  });

  it('task-skip tomorrow keeps the task open and out of the queue', async () => {
    const app = setup();
    const { taskId } = await openTask(app);
    await act(app, { type: 'task-skip', taskId, reason: 'tomorrow' });
    expect((await app.inject({ url: '/api/tasks' })).json()).toEqual({ tasks: [] });
    expect((await app.inject({ url: `/api/tasks/${taskId}` })).json().task.state).toBe('open');
  });

  it('published on a task without draft is 409 no-draft and publishes nothing', async () => {
    const app = setup();
    const { taskId } = await openTask(app);
    const res = await act(app, { type: 'published', taskId });
    expect([res.statusCode, res.json()]).toEqual([409, { error: 'no-draft' }]);
    expect(await actions(app)).toHaveLength(1);
  });

  it('open-url still works and gets no result', async () => {
    const app = setup();
    const res = await act(app, { type: 'open-url', url: 'https://example.com' });
    expect(res.statusCode).toBe(201);
    const { taskId } = await openTask(app);
    const out = await result(app, taskId, { actionId: res.json().id, kind: 'draft', text: 'x' });
    expect([out.statusCode, out.json()]).toEqual([422, { error: 'action-not-of-task' }]);
  });
});

// R-FORUMREPLY-07
describe('task results', () => {
  it('deposits a thread read, then rereads it with the rules and the results', async () => {
    const app = setup();
    const { taskId, actionId } = await openTask(app);
    const res = await result(app, taskId, {
      actionId,
      kind: 'thread',
      found: true,
      text: 'the thread',
      ask: 'asks X',
      rules: { linkAfterMessages: 20 },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().reply.thread).toMatchObject({ ask: 'asks X' });
    expect(res.json().place.place.rules).toEqual({ linkAfterMessages: 20 });
    const listed = (await app.inject({ url: `/api/tasks/${taskId}/results` })).json().results;
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({ actionId, body: { kind: 'thread', ask: 'asks X' } });
  });

  it('400 invalid-result, including a NUL, 415 on another content type, 404 for an unknown task', async () => {
    const app = setup();
    const { taskId, actionId } = await openTask(app);
    for (const body of [{}, { actionId, kind: 'draft' }, { actionId, kind: 'draft', text: 'a\u0000b' }]) {
      const res = await result(app, taskId, body);
      expect([res.statusCode, res.json()]).toEqual([400, { error: 'invalid-result' }]);
    }
    const text = await app.inject({
      method: 'POST',
      url: `/api/tasks/${taskId}/results`,
      headers: { 'content-type': 'text/plain' },
      payload: 'x',
    });
    expect(text.statusCode).toBe(415);
    const unknown = await result(app, 99, { actionId, kind: 'draft', text: 'x' });
    expect([unknown.statusCode, unknown.json()]).toEqual([404, { error: 'task-not-found' }]);
    expect((await app.inject({ url: '/api/tasks/99/results' })).statusCode).toBe(404);
  });

  it('422 action-not-of-task for an action of another task', async () => {
    const app = setup();
    const a = await openTask(app);
    const b = await openTask(app, { threadUrl: `${THREAD}2` });
    const res = await result(app, a.taskId, { actionId: b.actionId, kind: 'draft', text: 'x' });
    expect([res.statusCode, res.json()]).toEqual([422, { error: 'action-not-of-task' }]);
  });
});

// R-FORUMREPLY-61, 62, 63, 64, 66
describe('target pages and drafts', () => {
  it('target-pages: 409 under a forbidden verdict, the pages with their final links under a permitted one', async () => {
    const app = setup();
    const { taskId, placeId } = await openTask(app);
    const forbidden = await app.inject({ url: `/api/tasks/${taskId}/target-pages` });
    expect([forbidden.statusCode, forbidden.json()]).toEqual([409, { error: 'link-forbidden' }]);
    await allowLinks(placeId);
    const ok = await app.inject({ url: `/api/tasks/${taskId}/target-pages` });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().pages.map((p: { url: string }) => p.url)).toEqual([
      'https://robusta.example/a',
      'https://robusta.example/b?x=1&y=2',
    ]);
    expect(ok.json().pages[0].finalUrl).toContain('utm_campaign=ninja');
    expect((await app.inject({ url: '/api/tasks/99/target-pages' })).statusCode).toBe(404);
  });

  it('target-pages: 502 sitemap-unreachable', async () => {
    const app = setup();
    const { taskId, placeId } = await openTask(app);
    await allowLinks(placeId);
    sitemapUp = false;
    const res = await app.inject({ url: `/api/tasks/${taskId}/target-pages` });
    expect([res.statusCode, res.json()]).toEqual([502, { error: 'sitemap-unreachable' }]);
  });

  it('a draft with a target of the sitemap is stored with its final link', async () => {
    const app = setup();
    const { taskId, actionId, placeId } = await openTask(app);
    await allowLinks(placeId);
    const res = await result(app, taskId, { actionId, kind: 'draft', text: 'hi', targetUrl: 'https://robusta.example/a' });
    expect(res.statusCode).toBe(201);
    expect(res.json().reply.draft.targetUrl).toBe('https://robusta.example/a');
    expect(new URL(res.json().reply.draft.finalUrl).searchParams.get('utm_source')).toBe('forum.example/forum');
  });

  it('a draft with a target outside the sitemap: 422, nothing stored', async () => {
    const app = setup();
    const { taskId, actionId, placeId } = await openTask(app);
    await allowLinks(placeId);
    const res = await result(app, taskId, { actionId, kind: 'draft', text: 'hi', targetUrl: 'https://robusta.example/zzz' });
    expect([res.statusCode, res.json()]).toEqual([422, { error: 'target-not-in-sitemap' }]);
    expect((await app.inject({ url: `/api/tasks/${taskId}/results` })).json()).toEqual({ results: [] });
  });

  it('a draft with a target under a forbidden verdict: 422 link-forbidden', async () => {
    const app = setup();
    const { taskId, actionId } = await openTask(app);
    const res = await result(app, taskId, { actionId, kind: 'draft', text: 'hi', targetUrl: 'https://robusta.example/a' });
    expect([res.statusCode, res.json()]).toEqual([422, { error: 'link-forbidden' }]);
  });

  it('a draft with a target while the sitemap is down: 503, nothing stored', async () => {
    const app = setup();
    const { taskId, actionId, placeId } = await openTask(app);
    await allowLinks(placeId);
    sitemapUp = false;
    const res = await result(app, taskId, { actionId, kind: 'draft', text: 'hi', targetUrl: 'https://robusta.example/a' });
    expect([res.statusCode, res.json()]).toEqual([503, { error: 'sitemap-unreachable' }]);
    expect((await app.inject({ url: `/api/tasks/${taskId}/results` })).json()).toEqual({ results: [] });
  });

  it('a draft with noTarget keeps it, with targetUrl and noTarget together it is 400', async () => {
    const app = setup();
    const { taskId, actionId } = await openTask(app);
    const ok = await result(app, taskId, { actionId, kind: 'draft', text: 'hi', noTarget: 'sitemap-unreachable' });
    expect(ok.json().reply.draft.noTarget).toBe('sitemap-unreachable');
    const both = await result(app, taskId, {
      actionId,
      kind: 'draft',
      text: 'hi',
      targetUrl: 'https://robusta.example/a',
      noTarget: 'sitemap-unreachable',
    });
    expect(both.statusCode).toBe(400);
  });

  it('draft/copied: 204 and dated, 409 no-draft, 404', async () => {
    const app = setup();
    const { taskId, actionId } = await openTask(app);
    const none = await app.inject({ method: 'POST', url: `/api/tasks/${taskId}/draft/copied` });
    expect([none.statusCode, none.json()]).toEqual([409, { error: 'no-draft' }]);
    await result(app, taskId, { actionId, kind: 'draft', text: 'hi' });
    const copied = await app.inject({ method: 'POST', url: `/api/tasks/${taskId}/draft/copied` });
    expect(copied.statusCode).toBe(204);
    expect((await app.inject({ url: `/api/tasks/${taskId}` })).json().reply.draft.copiedAt).toBeDefined();
    expect((await app.inject({ method: 'POST', url: '/api/tasks/99/draft/copied' })).statusCode).toBe(404);
  });
});

// R-FORUMREPLY-81..86, 42
describe('published versions', () => {
  it('counts the version found, exposes the diff and the counters, then the verdict follows', async () => {
    const app = setup();
    const { taskId, actionId, placeId } = await openTask(app);
    await result(app, taskId, { actionId, kind: 'draft', text: 'one two three four' });
    const lost = await result(app, taskId, { actionId, kind: 'published', found: false, text: '' });
    expect(lost.json().task.state).toBe('open');
    const found = await result(app, taskId, {
      actionId,
      kind: 'published',
      found: true,
      text: 'one two http://x.example four',
    });
    const view = found.json();
    expect(view.task.state).toBe('published');
    expect(view.place.counters).toMatchObject({ messages: 1, messagesWithLink: 1 });
    expect(view.reply.publication).toMatchObject({ hasLink: true, brokeVerdict: true });
    expect(view.reply.publication.diff.retouchedPct).toBe(40);
    const place = (await app.inject({ url: `/api/places/${placeId}` })).json();
    expect(place.verdict).toEqual(view.place.verdict);
  });
});

// R-FORUMREPLY-21, 23, 42
describe('sites and places', () => {
  it('lists the sites and the forum places', async () => {
    const app = setup();
    await create(app);
    expect((await app.inject({ url: '/api/sites' })).json().sites.map((s: { id: string }) => s.id)).toEqual(['robusta']);
    expect((await app.inject({ url: '/api/places?platform=forum' })).json().places).toHaveLength(1);
    const bad = await app.inject({ url: '/api/places?platform=mars' });
    expect([bad.statusCode, bad.json()]).toEqual([400, { error: 'invalid-platform' }]);
  });

  it('PATCH counters replaces them and recomputes the verdict; 400 invalid-counters; 404', async () => {
    const app = setup();
    const { placeId } = await openTask(app);
    await allowLinks(placeId, 0);
    const ok = await app.inject({
      method: 'PATCH',
      url: `/api/places/${placeId}/counters`,
      payload: { messages: 3, messagesWithLink: 1, lastMessageAt: '2026-12-01T09:00:00.000Z' },
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toMatchObject({ counters: { messages: 3, messagesWithLink: 1 }, verdict: { allowed: true } });
    for (const payload of [{ messages: -1, messagesWithLink: 0 }, { messages: 1, messagesWithLink: 2 }, { messages: 'x' }]) {
      const bad = await app.inject({ method: 'PATCH', url: `/api/places/${placeId}/counters`, payload });
      expect([bad.statusCode, bad.json()]).toEqual([400, { error: 'invalid-counters' }]);
    }
    const missing = await app.inject({ method: 'PATCH', url: '/api/places/99/counters', payload: { messages: 1, messagesWithLink: 0 } });
    expect([missing.statusCode, missing.json()]).toEqual([404, { error: 'place-not-found' }]);
    expect((await app.inject({ url: '/api/places/99' })).json()).toEqual({ error: 'place-not-found' });
  });
});

// R-FORUMREPLY-101, 102
describe('style examples', () => {
  async function publishedTask(app: FastifyInstance, n: number) {
    const { taskId, actionId } = await openTask(app, { threadUrl: `${THREAD}${n}` });
    await result(app, taskId, { actionId, kind: 'draft', text: `text ${n}` });
    await result(app, taskId, { actionId, kind: 'published', found: true, text: `text ${n}` });
    return taskId;
  }

  it('keeps a publication once (201 then 200), 409 without publication', async () => {
    const app = setup();
    const taskId = await publishedTask(app, 1);
    const post = () => app.inject({ method: 'POST', url: '/api/style-examples', payload: { taskId } });
    const first = await post();
    expect(first.statusCode).toBe(201);
    expect(first.json()).toMatchObject({ platform: 'forum', text: 'text 1', taskId });
    const second = await post();
    expect(second.statusCode).toBe(200);
    expect(second.json().id).toBe(first.json().id);
    const { taskId: bare } = await openTask(app, { threadUrl: `${THREAD}9` });
    const none = await app.inject({ method: 'POST', url: '/api/style-examples', payload: { taskId: bare } });
    expect([none.statusCode, none.json()]).toEqual([409, { error: 'no-publication' }]);
    expect((await app.inject({ method: 'POST', url: '/api/style-examples', payload: { taskId: 99 } })).statusCode).toBe(404);
    expect((await app.inject({ method: 'POST', url: '/api/style-examples', payload: {} })).statusCode).toBe(400);
  });

  it('GET gives the three latest of the platform, 400 invalid-platform otherwise', async () => {
    const app = setup();
    for (let n = 1; n <= 4; n++) {
      const taskId = await publishedTask(app, n);
      await app.inject({ method: 'POST', url: '/api/style-examples', payload: { taskId } });
    }
    const res = await app.inject({ url: '/api/style-examples?platform=forum' });
    expect(res.json().examples.map((e: { text: string }) => e.text)).toEqual(['text 4', 'text 3', 'text 2']);
    expect((await app.inject({ url: '/api/style-examples?platform=x' })).json()).toEqual({ error: 'invalid-platform' });
    expect((await app.inject({ url: '/api/style-examples' })).statusCode).toBe(400);
  });
});
