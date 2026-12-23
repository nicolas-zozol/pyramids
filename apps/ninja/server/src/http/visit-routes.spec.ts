import { Writable } from 'node:stream';
import type { FastifyInstance } from 'fastify';
import type { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createActionLoop, createPostgresActionStore } from '../actions/index.ts';
import { freshPool, resetDatabase } from '../test-support/database.ts';
import { wiring } from '../test-support/wiring.ts';
import { buildServer } from './index.ts';

let pool: Pool;
let today = '2026-12-03';
const sink = new Writable({ write: (_c, _e, done) => done() });
const apps: FastifyInstance[] = [];

beforeAll(async () => {
  pool = await freshPool();
});
beforeEach(async () => {
  today = '2026-12-03';
  await resetDatabase(pool);
  await pool.query(
    `INSERT INTO site (id, name, profile, sitemap_url, utm_campaign) VALUES ('robusta', 'Robusta', 'p', 'http://127.0.0.1:1/s.xml', 'ninja')`,
  );
});
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});
afterAll(async () => {
  await pool.end();
});

function setup() {
  const app = buildServer({
    ...wiring(pool),
    clock: { today: () => today },
    loop: createActionLoop(createPostgresActionStore(pool)),
    longPollTimeoutMs: 50,
    pool,
    logStream: sink,
  });
  apps.push(app);
  return app;
}

const PLACE = 'forum.example/forum';
const T = (id: number) => `https://forum.example/forum/viewtopic.php?t=${id}`;
const thread = (id: number, over: object = {}) => ({
  url: T(id),
  title: `Fil ${id}`,
  replies: 0,
  lastPostAt: '2026-12-02T18:04:00Z',
  ...over,
});

async function addSource(cadence = 7, lastVisit: string | null = null) {
  const { rows } = await pool.query<{ id: number }>(
    `WITH p AS (INSERT INTO place (key) VALUES ($1) ON CONFLICT (key) DO UPDATE SET key = $1 RETURNING id)
     INSERT INTO source (place_id, site_id, sections, cadence_days, last_visit_on)
     SELECT id, 'robusta', '["Bricolage"]', $2, $3 FROM p RETURNING id`,
    [PLACE, cadence, lastVisit],
  );
  return rows[0].id;
}

const queue = async (app: FastifyInstance) => (await app.inject({ url: '/api/tasks' })).json().tasks;
const act = (app: FastifyInstance, payload: object) => app.inject({ method: 'POST', url: '/api/actions', payload });
const post = (app: FastifyInstance, taskId: number, body: object) =>
  app.inject({ method: 'POST', url: `/api/tasks/${taskId}/results`, payload: body });
const actions = async (app: FastifyInstance) => (await app.inject({ url: '/api/actions?after=0' })).json().actions;

async function visitWithThreads(app: FastifyInstance, ids: number[] = [1, 2]) {
  await addSource();
  const [visit] = await queue(app);
  const open = (await act(app, { type: 'task-open', taskId: visit.id })).json();
  const res = await post(app, visit.id, {
    actionId: open.id,
    kind: 'spotted',
    threads: ids.map((id) => thread(id)),
  });
  return { visitId: visit.id as number, actionId: open.id as number, deposit: res };
}
const viewOf = async (app: FastifyInstance, id: number) => (await app.inject({ url: `/api/tasks/${id}` })).json();

// R-SOURCEVISIT-01, 02, 03
describe('the queue and the view of a visit', () => {
  it('GET /api/tasks opens a visit for a due source once, and rends it with the queue', async () => {
    const app = setup();
    await addSource();
    const first = await queue(app);
    const second = await queue(app);
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({ type: 'visit', state: 'open' });
    expect(first[0].threadUrl).toBeUndefined();
    expect(second.map((t: { id: number }) => t.id)).toEqual([first[0].id]);
  });

  it('opens nothing for a source that is not due', async () => {
    const app = setup();
    await addSource(7, '2026-12-01');
    expect(await queue(app)).toEqual([]);
  });

  it('the view of a visit carries visit and no reply; a hand-made reply carries origin null', async () => {
    const app = setup();
    const { visitId } = await visitWithThreads(app);
    const view = await viewOf(app, visitId);
    expect(view.reply).toBeUndefined();
    expect(view.visit.source).toMatchObject({ cadenceDays: 7, sections: ['Bricolage'], lastVisitOn: null });
    expect(view.visit.dueOn).toBe('2026-12-03');
    expect(view.visit.threads).toHaveLength(2);
    expect(view.place.place.key).toBe(PLACE);
    const made = await app.inject({
      method: 'POST',
      url: '/api/tasks',
      payload: { threadUrl: T(50), siteId: 'robusta', placeKey: PLACE },
    });
    const reply = await viewOf(app, made.json().task.id);
    expect(reply.origin).toBeNull();
    expect(reply.visit).toBeUndefined();
  });
});

// R-SOURCEVISIT-21
describe('POST /api/tasks/{id}/results, spotted', () => {
  it('201 with the TaskView and the deposit outcome', async () => {
    const { deposit } = await visitWithThreads(setup(), [1, 2]);
    expect(deposit.statusCode).toBe(201);
    expect(deposit.json().deposit).toEqual({ attached: 2, skipped: [] });
    expect(deposit.json().visit.threads).toHaveLength(2);
  });

  it('400 invalid-result for a bad URL, replies, date, kind or forum', async () => {
    const app = setup();
    await addSource();
    const [visit] = await queue(app);
    const { id } = (await act(app, { type: 'task-open', taskId: visit.id })).json();
    const bad = [
      { threads: [thread(1, { url: 'ftp://forum.example/forum/t' })] },
      { threads: [thread(1, { url: '/relative' })] },
      { threads: [thread(1, { replies: -1 })] },
      { threads: [thread(1, { replies: 1.5 })] },
      { threads: [thread(1, { lastPostAt: 'yesterday' })] },
      { threads: [thread(1, { title: 3 })] },
      { threads: 'x' },
      { threads: [], forum: { lastMessageAt: 'now', messagesLast30Days: 1 } },
      { threads: [], forum: { lastMessageAt: '2026-12-03T09:40:00Z', messagesLast30Days: -2 } },
    ];
    for (const body of bad) {
      const res = await post(app, visit.id, { actionId: id, kind: 'spotted', ...body });
      expect(res.statusCode, JSON.stringify(body)).toBe(400);
      expect(res.json()).toEqual({ error: 'invalid-result' });
    }
    expect((await app.inject({ url: `/api/tasks/${visit.id}/results` })).json().results).toEqual([]);
  });

  it('404, 422 and 409 refusals store nothing', async () => {
    const app = setup();
    const { visitId, actionId } = await visitWithThreads(app, []);
    const made = (
      await app.inject({ method: 'POST', url: '/api/tasks', payload: { threadUrl: T(9), siteId: 'robusta', placeKey: PLACE } })
    ).json().task.id;
    const madeAction = (await act(app, { type: 'task-open', taskId: made })).json().id;
    const body = (id: number) => ({ actionId: id, kind: 'spotted', threads: [thread(3)] });
    expect((await post(app, 999, body(actionId))).statusCode).toBe(404);
    expect((await post(app, 999, body(actionId))).json()).toEqual({ error: 'task-not-found' });
    const wrong = await post(app, visitId, body(madeAction));
    expect(wrong.statusCode).toBe(422);
    expect(wrong.json()).toEqual({ error: 'action-not-of-task' });
    const reply = await post(app, made, body(madeAction));
    expect(reply.statusCode).toBe(409);
    expect(reply.json()).toEqual({ error: 'not-a-visit' });
    expect((await viewOf(app, visitId)).visit.threads).toEqual([]);
    await act(app, { type: 'visit-done', taskId: visitId });
    const closed = await post(app, visitId, body(actionId));
    expect(closed.statusCode).toBe(409);
    expect(closed.json()).toEqual({ error: 'task-not-open' });
  });
});

// R-SOURCEVISIT-41, 42, 43, 44
describe('thread actions', () => {
  it('thread-add: 201 with the Action, a reply task with origin, then 409 not-spotted', async () => {
    const app = setup();
    const { visitId } = await visitWithThreads(app);
    const [first] = (await viewOf(app, visitId)).visit.threads;
    const res = await act(app, { type: 'thread-add', taskId: visitId, threadId: first.id });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ type: 'thread-add', taskId: visitId, threadId: first.id });
    expect(await actions(app)).toContainEqual(expect.objectContaining({ type: 'thread-add', threadId: first.id }));
    const after = await viewOf(app, visitId);
    expect(after.visit.threads.find((t: { id: number }) => t.id === first.id).state).toBe('added');
    const replies = (await queue(app)).filter((t: { type: string }) => t.type === 'reply');
    expect(replies).toHaveLength(1);
    expect((await viewOf(app, replies[0].id)).origin).toMatchObject({ visitTaskId: visitId });
    const again = await act(app, { type: 'thread-add', taskId: visitId, threadId: first.id });
    expect(again.statusCode).toBe(409);
    expect(again.json()).toEqual({ error: 'not-spotted' });
    expect((await queue(app)).filter((t: { type: string }) => t.type === 'reply')).toHaveLength(1);
  });

  it('thread-add: 409 task-exists with the taskId when a task is open for the thread', async () => {
    const app = setup();
    const { visitId } = await visitWithThreads(app, [1]);
    const made = (
      await app.inject({ method: 'POST', url: '/api/tasks', payload: { threadUrl: T(1), siteId: 'robusta', placeKey: PLACE } })
    ).json().task.id;
    const [first] = (await viewOf(app, visitId)).visit.threads;
    const before = (await actions(app)).length;
    const res = await act(app, { type: 'thread-add', taskId: visitId, threadId: first.id });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toEqual({ error: 'task-exists', taskId: made });
    expect(await actions(app)).toHaveLength(before);
  });

  it('thread-ignore: 201 then not reproposed; 409 not-spotted twice', async () => {
    const app = setup();
    const { visitId } = await visitWithThreads(app, [1]);
    const [first] = (await viewOf(app, visitId)).visit.threads;
    expect((await act(app, { type: 'thread-ignore', taskId: visitId, threadId: first.id })).statusCode).toBe(201);
    expect((await viewOf(app, visitId)).visit.threads[0].state).toBe('ignored');
    const again = await act(app, { type: 'thread-ignore', taskId: visitId, threadId: first.id });
    expect(again.json()).toEqual({ error: 'not-spotted' });
    expect((await queue(app)).filter((t: { type: string }) => t.type === 'reply')).toHaveLength(0);
  });

  it('404 task-not-found and thread-not-found; 400 for a missing threadId; 409 task-not-open', async () => {
    const app = setup();
    const { visitId } = await visitWithThreads(app, [1]);
    expect((await act(app, { type: 'thread-add', taskId: 999, threadId: 1 })).json()).toEqual({ error: 'task-not-found' });
    const unknown = await act(app, { type: 'thread-ignore', taskId: visitId, threadId: 999 });
    expect(unknown.statusCode).toBe(404);
    expect(unknown.json()).toEqual({ error: 'thread-not-found' });
    expect((await act(app, { type: 'thread-add', taskId: visitId })).statusCode).toBe(400);
    const [first] = (await viewOf(app, visitId)).visit.threads;
    await act(app, { type: 'visit-done', taskId: visitId });
    const closed = await act(app, { type: 'thread-add', taskId: visitId, threadId: first.id });
    expect(closed.statusCode).toBe(409);
    expect(closed.json()).toEqual({ error: 'task-not-open' });
  });
});

// R-SOURCEVISIT-61, 62, 63
describe('closing or passing a visit', () => {
  it('visit-done: 201, the visit leaves the queue, the source is dated and due again after the cadence', async () => {
    const app = setup();
    const { visitId } = await visitWithThreads(app);
    expect((await act(app, { type: 'visit-done', taskId: visitId })).statusCode).toBe(201);
    expect(await queue(app)).toEqual([]);
    expect((await viewOf(app, visitId)).visit.source.lastVisitOn).toBe('2026-12-03');
    today = '2026-12-10';
    expect(await queue(app)).toHaveLength(1);
  });

  it('visit-done on a reply task is 409 not-a-visit and twice 409 task-not-open', async () => {
    const app = setup();
    const { visitId } = await visitWithThreads(app, []);
    const made = (
      await app.inject({ method: 'POST', url: '/api/tasks', payload: { threadUrl: T(9), siteId: 'robusta', placeKey: PLACE } })
    ).json().task.id;
    expect((await act(app, { type: 'visit-done', taskId: made })).json()).toEqual({ error: 'not-a-visit' });
    await act(app, { type: 'visit-done', taskId: visitId });
    expect((await act(app, { type: 'visit-done', taskId: visitId })).json()).toEqual({ error: 'task-not-open' });
    expect((await act(app, { type: 'visit-done', taskId: 999 })).statusCode).toBe(404);
  });

  it.each(['forum-asleep', 'visited-this-week'])('task-skip %s passes the visit and dates the source', async (reason) => {
    const app = setup();
    const { visitId } = await visitWithThreads(app, []);
    const res = await act(app, { type: 'task-skip', taskId: visitId, reason });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ type: 'task-skip', reason });
    expect(await queue(app)).toEqual([]);
    expect((await viewOf(app, visitId)).task).toMatchObject({ state: 'skipped', skipReason: reason });
    today = '2026-12-09';
    expect(await queue(app)).toEqual([]);
    today = '2026-12-10';
    expect(await queue(app)).toHaveLength(1);
  });

  it('task-skip tomorrow keeps the visit, its threads and no second visit', async () => {
    const app = setup();
    const { visitId } = await visitWithThreads(app, [1]);
    expect((await act(app, { type: 'task-skip', taskId: visitId, reason: 'tomorrow' })).statusCode).toBe(201);
    expect(await queue(app)).toEqual([]);
    today = '2026-12-04';
    expect(await queue(app)).toEqual([]);
    await pool.query("UPDATE task SET snoozed_until = now() - interval '1 minute'");
    const [back] = await queue(app);
    expect(back.id).toBe(visitId);
    expect((await viewOf(app, visitId)).visit.threads).toHaveLength(1);
  });

  it('task-skip keeps its contract on a reply task', async () => {
    const app = setup();
    const made = (
      await app.inject({ method: 'POST', url: '/api/tasks', payload: { threadUrl: T(9), siteId: 'robusta', placeKey: PLACE } })
    ).json().task.id;
    expect((await act(app, { type: 'task-skip', taskId: made, reason: 'too-old' })).statusCode).toBe(201);
    expect((await act(app, { type: 'task-skip', taskId: 999, reason: 'too-old' })).statusCode).toBe(404);
    expect((await act(app, { type: 'task-skip', taskId: made, reason: 'nope' })).statusCode).toBe(400);
  });
});

// R-SOURCEVISIT-05
describe('PATCH /api/sources/{id}', () => {
  it('200 with the source; the due day moves at once', async () => {
    const app = setup();
    const sourceId = await addSource(7, '2026-11-29');
    expect(await queue(app)).toEqual([]);
    const res = await app.inject({ method: 'PATCH', url: `/api/sources/${sourceId}`, payload: { cadenceDays: 3 } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: sourceId, cadenceDays: 3, lastVisitOn: '2026-11-29' });
    expect(await queue(app)).toHaveLength(1);
  });

  it('400 invalid-cadence, 404 source-not-found', async () => {
    const app = setup();
    const sourceId = await addSource();
    for (const cadenceDays of [0, -1, 1.5, '3', null]) {
      const res = await app.inject({ method: 'PATCH', url: `/api/sources/${sourceId}`, payload: { cadenceDays } });
      expect(res.statusCode).toBe(400);
      expect(res.json()).toEqual({ error: 'invalid-cadence' });
    }
    const missing = await app.inject({ method: 'PATCH', url: '/api/sources/999', payload: { cadenceDays: 3 } });
    expect(missing.statusCode).toBe(404);
    expect(missing.json()).toEqual({ error: 'source-not-found' });
  });
});

// The fake Claude Code of the story: wakes on task-open, reads the view, deposits over REST.
describe('a whole visit with a fake Claude Code', () => {
  it('open, deposit, add one, ignore one, done', async () => {
    const app = setup();
    await addSource();
    const [visit] = await queue(app);
    await act(app, { type: 'task-open', taskId: visit.id });
    const [woken] = await actions(app);
    const seen = await viewOf(app, woken.taskId);
    expect(seen.visit.source.sections).toEqual(['Bricolage']);
    const res = await post(app, woken.taskId, {
      actionId: woken.id,
      kind: 'spotted',
      threads: [thread(1), thread(2), thread(3, { url: 'https://other.example/x/1' })],
      forum: { lastMessageAt: '2026-12-03T09:40:00Z', messagesLast30Days: 186 },
    });
    expect(res.json().deposit.skipped).toEqual([{ url: 'https://other.example/x/1', reason: 'out-of-scope' }]);
    const [one, two] = res.json().visit.threads;
    await act(app, { type: 'thread-add', taskId: visit.id, threadId: one.id });
    await act(app, { type: 'thread-ignore', taskId: visit.id, threadId: two.id });
    await act(app, { type: 'visit-done', taskId: visit.id });
    const open = await queue(app);
    expect(open.map((t: { type: string }) => t.type)).toEqual(['reply']);
    expect((await viewOf(app, visit.id)).visit.source.forum).toMatchObject({ messagesLast30Days: 186 });
  });
});
