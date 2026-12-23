import { Writable } from 'node:stream';
import type { FastifyInstance } from 'fastify';
import type { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createActionLoop, createPostgresActionStore } from '../actions/index.ts';
import { freshPool, insertPublication, resetDatabase } from '../test-support/database.ts';
import { wiring } from '../test-support/wiring.ts';
import { buildServer } from './index.ts';

let pool: Pool;
let day = '2026-12-04';
const sink = new Writable({ write: (_c, _e, done) => done() });
const apps: FastifyInstance[] = [];

beforeAll(async () => {
  pool = await freshPool();
});
beforeEach(async () => {
  day = '2026-12-04';
  await resetDatabase(pool);
  await pool.query(
    `INSERT INTO site (id, name, profile, sitemap_url, utm_campaign) VALUES ('robusta', 'Robusta', 'p', 'http://127.0.0.1:1/sitemap.xml', 'ninja')`,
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
    ...wiring(pool, { today: () => day }),
    loop: createActionLoop(createPostgresActionStore(pool)),
    longPollTimeoutMs: 50,
    pool,
    logStream: sink,
  });
  apps.push(app);
  return app;
}

const KEY = 'reddit.com/r/saas';
const THREAD = 'https://www.reddit.com/r/saas/comments/abc/title';
const createTask = (app: FastifyInstance, over: object = {}) =>
  app.inject({
    method: 'POST',
    url: '/api/tasks',
    payload: { threadUrl: THREAD, siteId: 'robusta', placeKey: 'https://www.reddit.com/r/saas/', ...over },
  });
const act = (app: FastifyInstance, payload: object) => app.inject({ method: 'POST', url: '/api/actions', payload });
const result = (app: FastifyInstance, taskId: number, body: object) =>
  app.inject({ method: 'POST', url: `/api/tasks/${taskId}/results`, payload: body });
const removal = (placeId: number, over: object = {}) => ({
  type: 'moderation-removal',
  placeId,
  removedOn: '2026-12-04',
  reason: 'autopromotion',
  ...over,
});
const placeId = async () => (await pool.query<{ id: number }>('SELECT id FROM place WHERE key = $1', [KEY])).rows[0].id;
const queueIds = async (app: FastifyInstance) =>
  (await app.inject({ url: '/api/tasks' })).json().tasks.map((t: { id: number }) => t.id);

// R-REDDITRATIO-61, 62
describe('/api/reddit/account', () => {
  const body = { username: 'nicolas', ageDays: 400, karma: { posts: 5, comments: 100 } };

  it('404 reddit-account-unknown before the first deposit, then 200 after it', async () => {
    const app = setup();
    const before = await app.inject({ url: '/api/reddit/account' });
    expect(before.statusCode).toBe(404);
    expect(before.json()).toEqual({ error: 'reddit-account-unknown' });
    const posted = await app.inject({ method: 'POST', url: '/api/reddit/account', payload: body });
    expect(posted.statusCode).toBe(200);
    expect(posted.json()).toMatchObject({ ...body, shadowban: null });
    const read = await app.inject({ url: '/api/reddit/account' });
    expect(read.json()).toEqual(posted.json());
  });

  it('keeps the previous shadowban check when the deposit has none', async () => {
    const app = setup();
    const shadowban = { checkedAt: '2026-12-01T10:00:00.000Z', visibleLoggedOut: false };
    await app.inject({ method: 'POST', url: '/api/reddit/account', payload: { ...body, shadowban } });
    const again = await app.inject({ method: 'POST', url: '/api/reddit/account', payload: { ...body, ageDays: 401 } });
    expect(again.json()).toMatchObject({ ageDays: 401, shadowban });
  });

  it.each([
    {},
    { ...body, username: '' },
    { ...body, ageDays: -1 },
    { ...body, ageDays: 1.5 },
    { ...body, karma: { posts: 'x', comments: 1 } },
    { ...body, karma: { posts: 1.5, comments: 1 } },
    { ...body, shadowban: { checkedAt: 'nope', visibleLoggedOut: true } },
    { ...body, shadowban: { checkedAt: '2026-12-01T10:00:00.000Z', visibleLoggedOut: 'yes' } },
  ])('400 invalid-reddit-account for %j', async (payload) => {
    const res = await setup().inject({ method: 'POST', url: '/api/reddit/account', payload });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'invalid-reddit-account' });
  });

  it('accepts negative karma', async () => {
    const res = await setup().inject({
      method: 'POST',
      url: '/api/reddit/account',
      payload: { ...body, karma: { posts: -2, comments: -9 } },
    });
    expect(res.statusCode).toBe(200);
  });
});

// R-REDDITRATIO-26, 24
describe('reddit places and tasks', () => {
  it('creates one reddit place for the pasted key and the plain key', async () => {
    const app = setup();
    const first = await createTask(app);
    expect(first.statusCode).toBe(201);
    const again = await createTask(app, { threadUrl: `${THREAD}2`, placeKey: KEY });
    expect(again.statusCode).toBe(201);
    expect(first.json().place.place).toMatchObject({ key: KEY, platform: 'reddit' });
    expect(again.json().place.place.id).toBe(first.json().place.place.id);
    expect(first.json().place.verdict).toEqual({
      allowed: false,
      reason: 'ratio-below-required',
      ratio: { count: 0, required: 15 },
      blocks: ['ratio-below-required', 'rules-unread'],
    });
  });

  it('serves the same verdict on GET /api/places/{id} and /api/reddit/subreddits', async () => {
    const app = setup();
    await createTask(app);
    const id = await placeId();
    const single = (await app.inject({ url: `/api/places/${id}` })).json();
    const list = (await app.inject({ url: '/api/reddit/subreddits' })).json();
    expect(list.subreddits).toEqual([{ ...single, pause: null }]);
  });

  it('lists the subreddits by key, and accepts platform=reddit on places and style examples', async () => {
    const app = setup();
    await createTask(app, { threadUrl: 'https://reddit.com/r/zeta/comments/1', placeKey: 'reddit.com/r/zeta' });
    await createTask(app, { threadUrl: 'https://reddit.com/r/alpha/comments/1', placeKey: 'reddit.com/r/alpha' });
    const keys = (await app.inject({ url: '/api/reddit/subreddits' })).json().subreddits.map((s: { place: { key: string } }) => s.place.key);
    expect(keys).toEqual(['reddit.com/r/alpha', 'reddit.com/r/zeta']);
    expect((await app.inject({ url: '/api/places?platform=reddit' })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/style-examples?platform=reddit' })).json()).toEqual({ examples: [] });
    expect((await app.inject({ url: '/api/places?platform=x' })).statusCode).toBe(400);
  });

  it('refuses reddit rules without selfPromotion, accepts them with it', async () => {
    const app = setup();
    const task = (await createTask(app)).json().task;
    const action = (await act(app, { type: 'task-open', taskId: task.id })).json();
    const base = { actionId: action.id, kind: 'thread', found: true, text: 't', ask: 'q' };
    const bad = await result(app, task.id, { ...base, rules: { charter: 'flair' } });
    expect(bad.statusCode).toBe(400);
    expect(bad.json()).toEqual({ error: 'invalid-result' });
    const ok = await result(app, task.id, {
      ...base,
      rules: { selfPromotion: 'conditional', minCommentKarma: 20, charter: 'flair' },
    });
    expect(ok.statusCode).toBe(201);
    expect(ok.json().place.place.rules).toEqual({ selfPromotion: 'conditional', minCommentKarma: 20, charter: 'flair' });
    expect(ok.json().place.verdict.blocks).toEqual(['ratio-below-required', 'karma-unknown']);
  });

  it('rejects an invalid selfPromotion or minCommentKarma', async () => {
    const app = setup();
    const task = (await createTask(app)).json().task;
    const action = (await act(app, { type: 'task-open', taskId: task.id })).json();
    const base = { actionId: action.id, kind: 'thread', found: true, text: 't', ask: 'q' };
    for (const rules of [{ selfPromotion: 'maybe' }, { selfPromotion: 'allowed', minCommentKarma: -1 }, { selfPromotion: 'allowed', minCommentKarma: 'x' }]) {
      expect((await result(app, task.id, { ...base, rules })).statusCode).toBe(400);
    }
  });

  // R-REDDITRATIO-25, AC-REDDITRATIO-3
  it('counts a message with link published under 15 on 15 as breaking the verdict and resets the ratio', async () => {
    const app = setup();
    const task = (await createTask(app)).json().task;
    const id = await placeId();
    for (let i = 0; i < 6; i++) {
      await insertPublication(pool, KEY, 'plain');
    }
    const action = (await act(app, { type: 'task-open', taskId: task.id })).json();
    await result(app, task.id, { actionId: action.id, kind: 'draft', text: 'draft' });
    const found = await result(app, task.id, { actionId: action.id, kind: 'published', found: true, text: 'draft https://x.example' });
    const view = found.json();
    expect(view.reply.publication).toMatchObject({ hasLink: true, brokeVerdict: true });
    expect(view.place.counters.messagesWithLink).toBe(1);
    expect((await app.inject({ url: `/api/places/${id}` })).json().verdict.ratio.count).toBe(0);
  });

  // AC-REDDITRATIO-1
  it('moves the ratio from 9 to 10 on a confirmed message without link', async () => {
    const app = setup();
    const task = (await createTask(app)).json().task;
    const id = await placeId();
    for (let i = 0; i < 9; i++) {
      await insertPublication(pool, KEY, 'plain');
    }
    expect((await app.inject({ url: `/api/places/${id}` })).json().verdict.ratio.count).toBe(9);
    const action = (await act(app, { type: 'task-open', taskId: task.id })).json();
    await result(app, task.id, { actionId: action.id, kind: 'draft', text: 'draft' });
    const found = await result(app, task.id, { actionId: action.id, kind: 'published', found: true, text: 'draft' });
    expect(found.statusCode).toBe(201);
    expect((await app.inject({ url: `/api/places/${id}` })).json().verdict.ratio.count).toBe(10);
  });
});

// R-REDDITRATIO-41..45
describe('moderation-removal', () => {
  it('201 with the action, pauses the subreddit, shows it in the subreddit list', async () => {
    const app = setup();
    await createTask(app);
    const id = await placeId();
    const res = await act(app, removal(id));
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ type: 'moderation-removal', placeId: id, removedOn: '2026-12-04', reason: 'autopromotion' });
    const list = (await app.inject({ url: '/api/reddit/subreddits' })).json().subreddits;
    expect(list[0].pause).toEqual({ until: '2026-12-18', reason: 'autopromotion', removedOn: '2026-12-04' });
    const actions = (await app.inject({ url: '/api/actions?after=0' })).json().actions;
    expect(actions.some((a: { type: string }) => a.type === 'moderation-removal')).toBe(true);
  });

  it('refuses without storing the action nor the removal', async () => {
    const app = setup();
    await createTask(app);
    const id = await placeId();
    const forum = (await pool.query<{ id: number }>("INSERT INTO place (key) VALUES ('f.example') RETURNING id")).rows[0].id;
    const cases: [object, number, string][] = [
      [removal(9999), 404, 'place-not-found'],
      [removal(forum), 400, 'not-a-subreddit'],
      [removal(id, { until: '2026-12-01' }), 400, 'resume-date-in-past'],
      [removal(id, { removedOn: '2026-12-05' }), 400, 'removal-date-in-future'],
      [removal(id, { removedOn: '2026-11-01' }), 400, 'resume-date-in-past'],
      [removal(id, { reason: '' }), 400, 'invalid-action'],
      [removal(id, { removedOn: 'yesterday' }), 400, 'invalid-action'],
      [removal(id, { until: '2026-02-31' }), 400, 'invalid-action'],
      [{ type: 'moderation-removal', placeId: id }, 400, 'invalid-action'],
    ];
    for (const [payload, status, code] of cases) {
      const res = await act(app, payload);
      expect([res.statusCode, res.json().error]).toEqual([status, code]);
    }
    expect((await pool.query('SELECT 1 FROM reddit_removal')).rowCount).toBe(0);
    expect((await pool.query("SELECT 1 FROM action WHERE type = 'moderation-removal'")).rowCount).toBe(0);
  });

  // AC-REDDITRATIO-5, 7
  it('takes the open tasks out of the queue until the resume day, a skipped task does not come back', async () => {
    const app = setup();
    const a = (await createTask(app)).json().task.id;
    const b = (await createTask(app, { threadUrl: `${THREAD}2` })).json().task.id;
    const other = (await createTask(app, { threadUrl: 'https://forum.example/f/t/1', placeKey: 'forum.example/f' })).json().task.id;
    const id = await placeId();
    await act(app, removal(id, { until: '2026-12-10' }));
    expect(await queueIds(app)).toEqual([other]);
    expect((await act(app, { type: 'task-skip', taskId: b, reason: 'off-topic' })).statusCode).toBe(201);
    day = '2026-12-09';
    expect(await queueIds(app)).toEqual([other]);
    day = '2026-12-10';
    expect(await queueIds(app)).toEqual([a, other]);
  });

  it('409 place-paused with the resume date on a new task, a task can be created again on the resume day', async () => {
    const app = setup();
    await createTask(app);
    await act(app, removal(await placeId(), { until: '2026-12-10' }));
    const res = await createTask(app, { threadUrl: `${THREAD}2` });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toEqual({ error: 'place-paused', until: '2026-12-10' });
    day = '2026-12-10';
    expect((await createTask(app, { threadUrl: `${THREAD}2` })).statusCode).toBe(201);
  });

  it('keeps counting a publication during a pause without lifting it', async () => {
    const app = setup();
    const task = (await createTask(app)).json().task;
    const id = await placeId();
    const action = (await act(app, { type: 'task-open', taskId: task.id })).json();
    await result(app, task.id, { actionId: action.id, kind: 'draft', text: 'draft' });
    await act(app, removal(id));
    await result(app, task.id, { actionId: action.id, kind: 'published', found: true, text: 'draft' });
    expect((await app.inject({ url: `/api/places/${id}` })).json().verdict.ratio.count).toBe(1);
    const list = (await app.inject({ url: '/api/reddit/subreddits' })).json().subreddits;
    expect(list[0].pause.until).toBe('2026-12-18');
  });
});
