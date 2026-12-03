import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { freshPool, insertTask, resetDatabase } from '../test-support/database.ts';
import {
  createActionLoop,
  createPostgresActionStore,
  parseNewAction,
} from './index.ts';

let pool: Pool;

beforeAll(async () => {
  pool = await freshPool();
});

beforeEach(async () => {
  await resetDatabase(pool);
});

afterAll(async () => {
  await pool.end();
});

function newLoop() {
  return createActionLoop(createPostgresActionStore(pool));
}
const open = (url: string) => ({ type: 'open-url' as const, url, origin: 'session' as const });

// R-ACTIONLOOP-01
describe('parseNewAction', () => {
  it('accepts http and https urls and ignores extra fields', () => {
    expect(
      parseNewAction({ type: 'open-url', url: 'https://example.com/a', x: 1 }),
    ).toEqual({ type: 'open-url', url: 'https://example.com/a' });
    expect(parseNewAction(open('http://example.com'))).toBeDefined();
  });

  it.each([
    null,
    'text',
    [],
    {},
    { type: 'nope', url: 'https://a.com' },
    { type: 'open-url' },
    { type: 'open-url', url: 12 },
    { type: 'open-url', url: '/relative' },
    { type: 'open-url', url: 'javascript:alert(1)' },
    { type: 'open-url', url: 'file:///etc/passwd' },
  ])('refuses %j', (body) => {
    expect(parseNewAction(body)).toBeUndefined();
  });
});

// R-FORUMREPLY-06
describe('parseNewAction, reply actions', () => {
  it.each(['task-open', 'draft-request', 'published'] as const)('accepts %s with a taskId', (type) => {
    expect(parseNewAction({ type, taskId: 7, extra: 1 })).toEqual({ type, taskId: 7 });
  });

  it('accepts task-skip with a known reason only', () => {
    expect(parseNewAction({ type: 'task-skip', taskId: 7, reason: 'tomorrow' })).toEqual({
      type: 'task-skip',
      taskId: 7,
      reason: 'tomorrow',
    });
    expect(parseNewAction({ type: 'task-skip', taskId: 7, reason: 'boring' })).toBeUndefined();
    expect(parseNewAction({ type: 'task-skip', taskId: 7 })).toBeUndefined();
  });

  it.each([{}, { taskId: 'x' }, { taskId: 0 }, { taskId: 1.5 }, { taskId: 99999999999 }])(
    'refuses a reply action with taskId %j',
    (extra) => {
      expect(parseNewAction({ type: 'task-open', ...extra })).toBeUndefined();
    },
  );
});

// R-ACTIONLOOP-02, R-NINJASKELETON-23, 24, 26
describe('postgres store', () => {
  it('numbers from 1, strictly increasing, with an ISO UTC createdAt', async () => {
    const store = createPostgresActionStore(pool);
    const a = await store.add(open('https://a.com'));
    const b = await store.add(open('https://b.com'));
    expect([a.id, b.id]).toEqual([1, 2]);
    expect(a.createdAt).toBe(new Date(a.createdAt).toISOString());
  });

  it('lists after an id, in order', async () => {
    const store = createPostgresActionStore(pool);
    await store.add(open('https://a.com'));
    await store.add(open('https://b.com'));
    await store.add(open('https://c.com'));
    expect((await store.listAfter(1)).map((a) => a.id)).toEqual([2, 3]);
    expect(await store.listAfter(3)).toEqual([]);
  });

  it('stores a reply action with its task, and a task-skip with its reason', async () => {
    const store = createPostgresActionStore(pool);
    const taskId = await insertTask(pool);
    const opened = await store.add({ type: 'task-open', taskId, origin: 'session' });
    const skipped = await store.add({ type: 'task-skip', taskId, reason: 'too-old', origin: 'api-token' });
    expect(opened).toMatchObject({ type: 'task-open', taskId });
    expect(opened).not.toHaveProperty('url');
    expect((await store.listAfter(0)).map((a) => a)).toEqual([opened, skipped]);
    expect(skipped).toMatchObject({ type: 'task-skip', taskId, reason: 'too-old' });
  });

  it('serializes simultaneous adds: distinct ids, one long-poll gets every action, none skipped', async () => {
    const loop = newLoop();
    const wait = loop.waitAfter(0, 2000, new AbortController().signal);
    const stored = await Promise.all(
      Array.from({ length: 8 }, (_, i) => loop.publish(open(`https://a.com/${i}`))),
    );
    const ids = stored.map((a) => a.id).sort((x, y) => x - y);
    expect(ids).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    let seen = (await wait).map((a) => a.id);
    while (seen.length < 8) {
      const more = await loop.waitAfter(Math.max(...seen), 1000, new AbortController().signal);
      seen = [...seen, ...more.map((a) => a.id)];
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('keeps actions across a new store on the same database', async () => {
    const first = createPostgresActionStore(pool);
    const a = await first.add(open('https://a.com'));
    const restarted = createPostgresActionStore(pool);
    expect((await restarted.listAfter(0)).map((x) => x.id)).toEqual([a.id]);
  });

  it('waits without error when after is past the last id of a recreated database', async () => {
    const loop = newLoop();
    expect(await loop.waitAfter(50, 30, new AbortController().signal)).toEqual([]);
    await loop.publish(open('https://a.com'));
    expect(
      (await loop.waitAfter(0, 1000, new AbortController().signal)).map((x) => x.id),
    ).toEqual([1]);
  });
});

// R-ACTIONLOOP-22..26
describe('action loop', () => {
  it('answers at once when actions exist past after', async () => {
    const loop = newLoop();
    await loop.publish(open('https://a.com'));
    const got = await loop.waitAfter(0, 1000, new AbortController().signal);
    expect(got.map((a) => a.id)).toEqual([1]);
    expect(loop.pendingWaits()).toBe(0);
  });

  it('wakes every open wait with the actions past its own after', async () => {
    const store = createPostgresActionStore(pool);
    const loop = createActionLoop(store);
    await loop.publish(open('https://a.com'));
    const signal = new AbortController().signal;
    const wait1 = loop.waitAfter(1, 1000, signal);
    const wait2 = loop.waitAfter(2, 1000, signal);
    await Promise.resolve();
    expect(loop.pendingWaits()).toBe(2);
    await store.add(open('https://b.com'));
    await loop.publish(open('https://c.com'));
    expect((await wait1).map((a) => a.id)).toEqual([2, 3]);
    expect((await wait2).map((a) => a.id)).toEqual([3]);
    expect(loop.pendingWaits()).toBe(0);
  });

  it('gives two concurrent publications distinct ids, in order', async () => {
    const loop = newLoop();
    const wait = loop.waitAfter(0, 1000, new AbortController().signal);
    await Promise.all([
      loop.publish(open('https://a.com')),
      loop.publish(open('https://b.com')),
    ]);
    const first = await wait;
    const later = await loop.waitAfter(0, 1000, new AbortController().signal);
    expect(later.map((a) => a.id)).toEqual([1, 2]);
    expect(first[0]?.id).toBe(1);
  });

  it('times out with []', async () => {
    const loop = newLoop();
    const got = await loop.waitAfter(0, 20, new AbortController().signal);
    expect(got).toEqual([]);
    expect(loop.pendingWaits()).toBe(0);
  });

  it('is not woken by an id at or below after', async () => {
    const loop = newLoop();
    const wait = loop.waitAfter(5, 30, new AbortController().signal);
    await loop.publish(open('https://a.com'));
    expect(await wait).toEqual([]);
  });

  it('releases the wait on abort, and the next client gets the action', async () => {
    const loop = newLoop();
    const controller = new AbortController();
    const wait = loop.waitAfter(0, 5000, controller.signal);
    await Promise.resolve();
    controller.abort();
    expect(await wait).toEqual([]);
    expect(loop.pendingWaits()).toBe(0);
    await loop.publish(open('https://a.com'));
    const next = await loop.waitAfter(0, 1000, new AbortController().signal);
    expect(next).toHaveLength(1);
  });

  it('answers [] to every open wait on close', async () => {
    const loop = newLoop();
    const wait = loop.waitAfter(0, 5000, new AbortController().signal);
    await Promise.resolve();
    loop.close();
    expect(await wait).toEqual([]);
    expect(loop.pendingWaits()).toBe(0);
  });
});

// R-SOURCEVISIT-41, 42, 61, 62
describe('parseNewAction, visit actions', () => {
  it('reads thread-add and thread-ignore with their threadId, visit-done and the visit skip reasons', () => {
    expect(parseNewAction({ type: 'thread-add', taskId: 3, threadId: 8, x: 1 })).toEqual({
      type: 'thread-add',
      taskId: 3,
      threadId: 8,
    });
    expect(parseNewAction({ type: 'thread-ignore', taskId: 3, threadId: 8 })).toEqual({
      type: 'thread-ignore',
      taskId: 3,
      threadId: 8,
    });
    expect(parseNewAction({ type: 'visit-done', taskId: 3 })).toEqual({ type: 'visit-done', taskId: 3 });
    expect(parseNewAction({ type: 'task-skip', taskId: 3, reason: 'forum-asleep' })).toMatchObject({
      reason: 'forum-asleep',
    });
  });

  it('refuses a thread action without a valid threadId', () => {
    expect(parseNewAction({ type: 'thread-add', taskId: 3 })).toBeUndefined();
    expect(parseNewAction({ type: 'thread-ignore', taskId: 3, threadId: 0 })).toBeUndefined();
    expect(parseNewAction({ type: 'visit-done' })).toBeUndefined();
  });
});

// R-NINJADEPLOY-121
describe('the origin of an action', () => {
  it('is stored and read back for each kind of action', async () => {
    const store = createPostgresActionStore(pool);
    const taskId = await insertTask(pool);
    await store.add({ type: 'open-url', url: 'https://a.example', origin: 'api-token' });
    await store.add({ type: 'task-open', taskId, origin: 'session' });
    await store.add({ type: 'task-skip', taskId, reason: 'too-old', origin: 'api-token' });
    expect((await store.listAfter(0)).map((a) => a.origin)).toEqual(['api-token', 'session', 'api-token']);
  });

  it('is never read from a request body', () => {
    expect(parseNewAction({ type: 'open-url', url: 'https://a.example', origin: 'api-token' })).toEqual({
      type: 'open-url',
      url: 'https://a.example',
    });
  });

  it('is `session` for a row inserted without naming it, as the previous tag does', async () => {
    await pool.query("INSERT INTO action (type, url) VALUES ('open-url', 'https://old.example')");
    const [action] = await createPostgresActionStore(pool).listAfter(0);
    expect(action).toMatchObject({ url: 'https://old.example', origin: 'session' });
  });

  it('is refused by the table when it is neither value', async () => {
    await expect(
      pool.query("INSERT INTO action (type, url, origin) VALUES ('open-url', 'https://a.example', 'other')"),
    ).rejects.toThrow();
  });
});
