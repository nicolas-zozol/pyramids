import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createPostgresActionStore } from '../actions/index.ts';
import { createPlaceBook, type PlaceBook } from '../places/index.ts';
import { freshPool, resetDatabase } from '../test-support/database.ts';
import { createTasks, type ReplyResult, type Tasks, type TaskView } from './index.ts';
import { noPauses, noRules } from '../test-support/wiring.ts';

let pool: Pool;
let tasks: Tasks;

beforeAll(async () => {
  pool = await freshPool();
});
beforeEach(async () => {
  await resetDatabase(pool);
  await pool.query(
    `INSERT INTO site (id, name, profile, sitemap_url, utm_campaign)
     VALUES ('robusta', 'Robusta', 'p', 'http://127.0.0.1:1/s.xml', 'ninja')`,
  );
  tasks = createTasks({ pool, places: (db) => createPlaceBook({ db, rules: noRules }), pauses: noPauses });
});
afterAll(async () => {
  await pool.end();
});

const placeBook = (): PlaceBook => createPlaceBook({ db: pool, rules: noRules });
const queue = () => tasks.createTaskQueue(pool);
const URL1 = 'https://forum.example/forum/t/1';
const newTask = (over: Record<string, string> = {}) => ({
  threadUrl: URL1,
  siteId: 'robusta',
  placeKey: 'forum.example/forum',
  ...over,
});
const code = (promise: Promise<unknown>) =>
  promise.then(
    () => 'resolved',
    (error: { code?: string }) => error.code,
  );

async function actionOf(taskId: number, type: 'task-open' | 'published' = 'task-open') {
  return (await createPostgresActionStore(pool).add({ type, taskId, origin: 'session' })).id;
}

const thread: ReplyResult = { kind: 'thread', found: true, text: 'the thread', ask: 'asks X' };
const draft = (text: string, extra: object = {}): ReplyResult => ({ kind: 'draft', text, ...extra }) as ReplyResult;
const published = (text: string, found = true): ReplyResult => ({ kind: 'published', found, text });

async function allowLinks(taskView: TaskView, messages = 5) {
  await placeBook().recordRules(taskView.task.placeId, { linkAfterMessages: 2 });
  await placeBook().setCounters(taskView.task.placeId, { messages, messagesWithLink: 0 });
}

async function deposit(taskId: number, result: ReplyResult, actionId?: number) {
  return tasks.results.deposit(taskId, actionId ?? (await actionOf(taskId)), result);
}

// R-FORUMREPLY-01, 03
describe('TaskQueue.create', () => {
  it('stores an open reply task with the cleaned url, its site and a created place', async () => {
    const view = await queue().create(
      newTask({ threadUrl: `${URL1}?utm_source=a&page=2#post-9`, placeKey: 'https://www.Forum.example/forum/' }),
    );
    expect(view.task).toMatchObject({
      type: 'reply',
      threadUrl: `${URL1}?page=2`,
      siteId: 'robusta',
      state: 'open',
    });
    expect(view.site.name).toBe('Robusta');
    expect(view.place.place).toMatchObject({ key: 'forum.example/forum', platform: 'forum' });
    expect(view.place.counters).toEqual({ messages: 0, messagesWithLink: 0 });
    expect(view.place.verdict).toEqual({ allowed: false, reason: 'unknown-rule' });
    expect(view.reply).toEqual({});
  });

  it('reuses the place of the same key', async () => {
    const a = await queue().create(newTask());
    const b = await queue().create(newTask({ threadUrl: `${URL1}2` }));
    expect(b.task.placeId).toBe(a.task.placeId);
  });

  it.each([
    ['/t/1'],
    ['forum.example/t/1'],
    ['ftp://forum.example/t/1'],
    ['javascript:alert(1)'],
    [''],
  ])('400 invalid-url for %j', async (threadUrl) => {
    expect(await code(queue().create(newTask({ threadUrl })))).toBe('invalid-url');
  });

  it('invalid-place-key for an unparsable key, site-not-found for an unknown site', async () => {
    expect(await code(queue().create(newTask({ placeKey: 'http://' })))).toBe('invalid-place-key');
    expect(await code(queue().create(newTask({ siteId: 'nope' })))).toBe('site-not-found');
  });

  it('thread-outside-place unless the thread key starts with the place key then /, ? or nothing', async () => {
    expect(await code(queue().create(newTask({ threadUrl: 'https://forum.example/forum2/t/1' })))).toBe(
      'thread-outside-place',
    );
    expect(await code(queue().create(newTask({ threadUrl: 'https://other.example/forum/t/1' })))).toBe(
      'thread-outside-place',
    );
    expect((await queue().create(newTask({ threadUrl: 'https://forum.example/forum' }))).task.id).toBeGreaterThan(0);
    expect(
      (await queue().create(newTask({ threadUrl: 'https://forum.example/forum?t=3' }))).task.id,
    ).toBeGreaterThan(0);
    expect((await pool.query('SELECT count(*)::int AS n FROM place')).rows[0].n).toBe(1);
  });

  it('creates no place when the creation is refused', async () => {
    await code(queue().create(newTask({ siteId: 'nope', placeKey: 'new.example' })));
    expect((await pool.query('SELECT count(*)::int AS n FROM place')).rows[0].n).toBe(0);
  });
});

// R-FORUMREPLY-02
describe('one task per thread key', () => {
  it('refuses a second creation with the id of the existing task, whatever the spelling', async () => {
    const first = await queue().create(newTask());
    const error = await queue()
      .create(newTask({ threadUrl: 'https://www.forum.example/forum/t/1/?utm_medium=x#y' }))
      .catch((e: { code: string; details: { taskId: number } }) => e);
    expect(error).toMatchObject({ code: 'task-exists', details: { taskId: first.task.id } });
  });

  it('allows a new task once the first is skipped, not once it is published', async () => {
    const first = await queue().create(newTask());
    await queue().skip(first.task.id, 'off-topic');
    const second = await queue().create(newTask());
    expect(second.task.id).not.toBe(first.task.id);
    await deposit(second.task.id, draft('hello'));
    await deposit(second.task.id, published('hello'));
    expect(await code(queue().create(newTask()))).toBe('task-exists');
  });

  it('lets one of two simultaneous creations win', async () => {
    const [a, b] = await Promise.all([pool.connect(), pool.connect()]);
    try {
      await a.query('BEGIN');
      await b.query('BEGIN');
      await tasks.createTaskQueue(a).create(newTask());
      const second = code(tasks.createTaskQueue(b).create(newTask()));
      await new Promise((r) => setTimeout(r, 50));
      await a.query('COMMIT');
      expect(await second).toBe('task-exists');
    } finally {
      await b.query('ROLLBACK');
      a.release();
      b.release();
    }
  });

  it('byThread finds the tasks of a thread by key', async () => {
    const view = await queue().create(newTask());
    const found = await queue().byThread('http://www.forum.example/forum/t/1/#x');
    expect(found.map((t) => t.id)).toEqual([view.task.id]);
    expect(await queue().byThread('https://forum.example/forum/t/2')).toEqual([]);
  });
});

// R-FORUMREPLY-04, 05
describe('queue and skip', () => {
  it('lists the open tasks, oldest first', async () => {
    const a = await queue().create(newTask({ threadUrl: `${URL1}1` }));
    const b = await queue().create(newTask({ threadUrl: `${URL1}2` }));
    const c = await queue().create(newTask({ threadUrl: `${URL1}3` }));
    await queue().skip(b.task.id, 'answered');
    expect((await queue().open()).map((t) => t.id)).toEqual([a.task.id, c.task.id]);
    expect((await queue().withState('skipped')).map((t) => t.id)).toEqual([b.task.id]);
  });

  it('records the reason and passes the task to skipped', async () => {
    const view = await queue().create(newTask());
    const skipped = await queue().skip(view.task.id, 'thread-gone');
    expect(skipped).toMatchObject({ state: 'skipped', skipReason: 'thread-gone' });
    expect(await code(queue().skip(view.task.id, 'too-old'))).toBe('task-not-open');
    expect(await code(queue().skip(999, 'too-old'))).toBe('task-not-found');
  });

  it('tomorrow keeps the task open, hidden until midnight in Paris', async () => {
    const view = await queue().create(newTask());
    const snoozed = await queue().skip(view.task.id, 'tomorrow');
    expect(snoozed.state).toBe('open');
    const until = new Date(snoozed.snoozedUntil ?? '');
    expect(until.getTime()).toBeGreaterThan(Date.now());
    expect(until.getTime() - Date.now()).toBeLessThanOrEqual(25 * 3600 * 1000);
    expect(
      until.toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }),
    ).toBe('00:00');
    expect(await queue().open()).toEqual([]);
    await pool.query("UPDATE task SET snoozed_until = now() - interval '1 minute'");
    expect((await queue().open()).map((t) => t.id)).toEqual([view.task.id]);
  });

  it('view is undefined for an unknown task', async () => {
    expect(await queue().view(404)).toBeUndefined();
  });
});

// R-FORUMREPLY-07, 22
describe('ReplyResults.deposit, thread and ownership', () => {
  it('stores a thread read, replaces the rules when given, keeps them when not', async () => {
    const view = await queue().create(newTask());
    const withRules = await deposit(view.task.id, { ...thread, rules: { linkAfterMessages: 20 } } as ReplyResult);
    expect(withRules.reply.thread).toMatchObject({ kind: 'thread', found: true, ask: 'asks X' });
    expect(withRules.place.place.rules).toEqual({ linkAfterMessages: 20 });
    expect(withRules.place.place.rulesReadAt).toBeDefined();
    const without = await deposit(view.task.id, thread);
    expect(without.place.place.rules).toEqual({ linkAfterMessages: 20 });
  });

  it('refuses an action of another task, an unknown action, an unknown task', async () => {
    const a = await queue().create(newTask());
    const b = await queue().create(newTask({ threadUrl: `${URL1}2` }));
    const actionOfB = await actionOf(b.task.id);
    expect(await code(tasks.results.deposit(a.task.id, actionOfB, thread))).toBe('action-not-of-task');
    expect(await code(tasks.results.deposit(a.task.id, 9999, thread))).toBe('action-not-of-task');
    expect(await code(tasks.results.deposit(9999, actionOfB, thread))).toBe('task-not-found');
    expect(await tasks.results.results(a.task.id)).toEqual([]);
  });

  it('lists the results in deposit order, undefined for an unknown task', async () => {
    const view = await queue().create(newTask());
    const actionId = await actionOf(view.task.id);
    await tasks.results.deposit(view.task.id, actionId, thread);
    await tasks.results.deposit(view.task.id, actionId, draft('d'));
    const results = await tasks.results.results(view.task.id);
    expect(results?.map((r) => [r.actionId, r.body.kind])).toEqual([
      [actionId, 'thread'],
      [actionId, 'draft'],
    ]);
    expect(results?.[0].createdAt).toBe(new Date(results?.[0].createdAt ?? '').toISOString());
    expect(await tasks.results.results(9999)).toBeUndefined();
  });
});

// R-FORUMREPLY-62, 63, 64, 65, 66
describe('ReplyResults.deposit, drafts', () => {
  it('stores a draft without target, replaces the current draft, keeps the previous in the results', async () => {
    const view = await queue().create(newTask());
    await deposit(view.task.id, draft('first'));
    const second = await deposit(view.task.id, draft('second'));
    expect(second.reply.draft).toEqual({ text: 'second' });
    expect((await tasks.results.results(view.task.id))?.length).toBe(2);
  });

  it('keeps noTarget with the draft', async () => {
    const view = await queue().create(newTask());
    const done = await deposit(view.task.id, draft('x', { noTarget: 'sitemap-unreachable' }));
    expect(done.reply.draft).toEqual({ text: 'x', noTarget: 'sitemap-unreachable' });
  });

  it('refuses a targetUrl under a forbidden verdict, stores nothing', async () => {
    const view = await queue().create(newTask());
    expect(await code(deposit(view.task.id, draft('x', { targetUrl: 'https://robusta.example/a' })))).toBe(
      'link-forbidden',
    );
    expect(await tasks.results.results(view.task.id)).toEqual([]);
  });

  it('accepts a targetUrl under a permitted verdict and gives the final url with the UTM', async () => {
    const view = await queue().create(newTask());
    await allowLinks(view);
    const done = await deposit(view.task.id, draft('x', { targetUrl: 'https://robusta.example/a?ref=1' }));
    const draftView = done.reply.draft;
    expect(draftView?.targetUrl).toBe('https://robusta.example/a?ref=1');
    expect(Object.fromEntries(new URL(draftView?.finalUrl ?? '').searchParams)).toEqual({
      ref: '1',
      utm_source: 'forum.example/forum',
      utm_medium: 'forum',
      utm_campaign: 'ninja',
    });
  });

  it('refuses a draft on a published or skipped task', async () => {
    const view = await queue().create(newTask());
    await deposit(view.task.id, draft('x'));
    await deposit(view.task.id, published('x'));
    expect(await code(deposit(view.task.id, draft('y')))).toBe('task-not-open');
    const other = await queue().create(newTask({ threadUrl: `${URL1}2` }));
    await queue().skip(other.task.id, 'too-old');
    expect(await code(deposit(other.task.id, draft('y')))).toBe('task-not-open');
  });

  it('dates the first copy of the current draft; a new draft starts over', async () => {
    const view = await queue().create(newTask());
    expect(await code(tasks.results.markDraftCopied(view.task.id))).toBe('no-draft');
    await deposit(view.task.id, draft('one'));
    await tasks.results.markDraftCopied(view.task.id);
    const first = (await queue().view(view.task.id))?.reply.draft?.copiedAt;
    expect(first).toBeDefined();
    await new Promise((r) => setTimeout(r, 10));
    await tasks.results.markDraftCopied(view.task.id);
    expect((await queue().view(view.task.id))?.reply.draft?.copiedAt).toBe(first);
    await deposit(view.task.id, draft('two'));
    expect((await queue().view(view.task.id))?.reply.draft?.copiedAt).toBeUndefined();
    expect(await code(tasks.results.markDraftCopied(999))).toBe('task-not-found');
  });
});

// R-FORUMREPLY-81..86
describe('ReplyResults.deposit, published versions', () => {
  it('refuses a published version without draft', async () => {
    const view = await queue().create(newTask());
    expect(await code(deposit(view.task.id, published('x')))).toBe('no-draft');
  });

  it('stores a version not found without counting nor changing the state', async () => {
    const view = await queue().create(newTask());
    await deposit(view.task.id, draft('hello'));
    const done = await deposit(view.task.id, published('', false));
    expect(done.task.state).toBe('open');
    expect(done.place.counters.messages).toBe(0);
    expect(done.reply.publication).toBeUndefined();
    expect(done.reply.lastPublishedRead).toMatchObject({ found: false });
  });

  it('counts the first version found once: message, link, date, state, diff', async () => {
    const view = await queue().create(newTask());
    await allowLinks(view);
    await deposit(view.task.id, draft('Hello there https://r.example/a friend'));
    const before = Date.now();
    const done = await deposit(view.task.id, {
      kind: 'published',
      found: true,
      text: 'Hello there https://r.example/a dear friend',
      messageUrl: 'https://forum.example/forum/t/1#p9',
      note: 'the latest after the copy',
    });
    expect(done.task.state).toBe('published');
    expect(done.place.counters).toMatchObject({ messages: 6, messagesWithLink: 1 });
    expect(Date.parse(done.place.counters.lastMessageAt ?? '')).toBeGreaterThanOrEqual(before - 1000);
    expect(done.reply.publication).toMatchObject({
      text: 'Hello there https://r.example/a dear friend',
      hasLink: true,
      brokeVerdict: false,
      messageUrl: 'https://forum.example/forum/t/1#p9',
      note: 'the latest after the copy',
    });
    expect(done.reply.publication?.diff.retouchedPct).toBe(20);
    expect(done.reply.lastPublishedRead).toMatchObject({ found: true });
  });

  it('counts a message without link without messagesWithLink', async () => {
    const view = await queue().create(newTask());
    await deposit(view.task.id, draft('hi'));
    const done = await deposit(view.task.id, published('hi'));
    expect(done.place.counters).toMatchObject({ messages: 1, messagesWithLink: 0 });
    expect(done.reply.publication).toMatchObject({ hasLink: false, brokeVerdict: false });
    expect(done.reply.publication?.diff.retouchedPct).toBe(0);
  });

  it('counts a link published against a forbidden verdict and flags brokeVerdict; the next verdict uses the new counters', async () => {
    const view = await queue().create(newTask());
    await placeBook().recordRules(view.task.placeId, { linkAfterMessages: 2 });
    await deposit(view.task.id, draft('no link'));
    const done = await deposit(view.task.id, published('see http://x.example'));
    expect(done.reply.publication?.brokeVerdict).toBe(true);
    expect(done.place.counters).toMatchObject({ messages: 1, messagesWithLink: 1 });
    expect(done.place.verdict).toEqual({ allowed: false, reason: 'threshold-not-reached' });
  });

  it('counts a link to another site or outside the sitemap all the same', async () => {
    const view = await queue().create(newTask());
    await allowLinks(view);
    await deposit(view.task.id, draft('x'));
    const done = await deposit(view.task.id, published('look https://elsewhere.example/'));
    expect(done.place.counters.messagesWithLink).toBe(1);
  });

  it('a double confirmation counts one message', async () => {
    const view = await queue().create(newTask());
    await deposit(view.task.id, draft('hi'));
    await deposit(view.task.id, published('hi'));
    const again = await deposit(view.task.id, published('hi'));
    expect(again.place.counters.messages).toBe(1);
  });

  it('two simultaneous deposits count one message', async () => {
    const view = await queue().create(newTask());
    await deposit(view.task.id, draft('hi'));
    const a = await actionOf(view.task.id, 'published');
    const b = await actionOf(view.task.id, 'published');
    await Promise.all([
      tasks.results.deposit(view.task.id, a, published('hi')),
      tasks.results.deposit(view.task.id, b, published('hi')),
    ]);
    expect((await queue().view(view.task.id))?.place.counters.messages).toBe(1);
  });

  it('a later version replaces the publication and recomputes the diff; messagesWithLink follows the last version', async () => {
    const view = await queue().create(newTask());
    await allowLinks(view);
    await deposit(view.task.id, draft('a b c d'));
    await deposit(view.task.id, published('a b c d'));
    const withLink = await deposit(view.task.id, published('a b http://x.example d'));
    expect(withLink.place.counters).toMatchObject({ messages: 6, messagesWithLink: 1 });
    expect(withLink.reply.publication?.diff.retouchedPct).toBeGreaterThan(0);
    expect(withLink.reply.publication?.hasLink).toBe(true);
    const without = await deposit(view.task.id, published('a b c d'));
    expect(without.place.counters).toMatchObject({ messages: 6, messagesWithLink: 0 });
    expect(without.reply.publication?.diff.retouchedPct).toBe(0);
    expect(without.reply.publication?.brokeVerdict).toBe(false);
  });

  it('counts once, at the version found, after a version not found', async () => {
    const view = await queue().create(newTask());
    await deposit(view.task.id, draft('hi'));
    await deposit(view.task.id, published('', false));
    const found = await deposit(view.task.id, published('hi'));
    expect(found.place.counters.messages).toBe(1);
    expect(found.task.state).toBe('published');
  });

  it('computes the diff against the draft published, with an empty draft giving 100', async () => {
    const view = await queue().create(newTask());
    await deposit(view.task.id, draft(''));
    const done = await deposit(view.task.id, published('some words'));
    expect(done.reply.publication?.diff.retouchedPct).toBe(100);
  });
});

// R-FORUMREPLY-07
describe('parseTaskResult', () => {
  it.each([
    [{ actionId: 1, kind: 'thread', found: true, text: 't', ask: 'a', rules: { linkAfterMessages: 3, charter: 'c' } }],
    [{ actionId: 1, kind: 'draft', text: 'd', targetUrl: 'https://a.example/x' }],
    [{ actionId: 1, kind: 'draft', text: 'd', noTarget: 'sitemap-unreachable' }],
    [{ actionId: 1, kind: 'published', found: false, text: '' }],
  ])('accepts %j', async (body) => {
    const { parseTaskResult } = await import('./index.ts');
    expect(parseTaskResult(body)).toBeDefined();
  });

  it.each([
    [null],
    [{ kind: 'draft', text: 'd' }],
    [{ actionId: 'x', kind: 'draft', text: 'd' }],
    [{ actionId: 1, kind: 'nope' }],
    [{ actionId: 1, kind: 'draft' }],
    [{ actionId: 1, kind: 'draft', text: 'd', targetUrl: 'https://a.example', noTarget: 'sitemap-unreachable' }],
    [{ actionId: 1, kind: 'draft', text: 'd', targetUrl: 'javascript:1' }],
    [{ actionId: 1, kind: 'draft', text: 'd', noTarget: 'other' }],
    [{ actionId: 1, kind: 'thread', found: 'yes', text: 't', ask: 'a' }],
    [{ actionId: 1, kind: 'thread', found: true, text: 't', ask: 'a', rules: { linkAfterMessages: -1 } }],
    [{ actionId: 1, kind: 'published', text: 'x' }],
    [{ actionId: 1, kind: 'published', found: true, text: 'a\u0000b' }],
  ])('refuses %j', async (body) => {
    const { parseTaskResult } = await import('./index.ts');
    expect(parseTaskResult(body)).toBeUndefined();
  });

  it('accepts the six characters backslash-u-0000 in a text, refuses a real NUL anywhere', async () => {
    const { parseTaskResult } = await import('./index.ts');
    expect(parseTaskResult({ actionId: 1, kind: 'draft', text: 'write \\u0000 in C' })).toBeDefined();
    expect(
      parseTaskResult({ actionId: 1, kind: 'thread', found: true, text: 't', ask: 'a', rules: { charter: 'a\u0000b' } }),
    ).toBeUndefined();
  });

  it('drops the extra fields', async () => {
    const { parseTaskResult } = await import('./index.ts');
    expect(parseTaskResult({ actionId: 3, kind: 'draft', text: 'd', extra: 1 })).toEqual({
      actionId: 3,
      result: { kind: 'draft', text: 'd' },
    });
  });
});

// R-SOURCEVISIT-02, 21, 61
describe('visit tasks', () => {
  async function openVisit() {
    const place = await placeBook().ensure('forum.example/forum');
    return queue().openVisit({ siteId: 'robusta', placeId: place.id });
  }

  it('openVisit puts an open visit without thread in the queue', async () => {
    const visit = await openVisit();
    expect(visit).toMatchObject({ type: 'visit', state: 'open', siteId: 'robusta' });
    expect(visit.threadUrl).toBeUndefined();
    expect((await queue().open()).map((t) => t.id)).toEqual([visit.id]);
    expect((await queue().view(visit.id))?.task.type).toBe('visit');
  });

  it('finish closes the visit as done once, and only a visit', async () => {
    const visit = await openVisit();
    expect((await queue().finish(visit.id)).state).toBe('done');
    expect(await code(queue().finish(visit.id))).toBe('task-not-open');
    expect(await code(queue().finish(999))).toBe('task-not-found');
    const reply = await queue().create(newTask());
    expect(await code(queue().finish(reply.task.id))).toBe('task-not-open');
    expect(await queue().open()).toHaveLength(1);
  });

  it('skip accepts the visit reasons and keeps tomorrow open', async () => {
    const visit = await openVisit();
    expect((await queue().skip(visit.id, 'forum-asleep')).skipReason).toBe('forum-asleep');
    const other = await openVisit();
    const snoozed = await queue().skip(other.id, 'tomorrow');
    expect(snoozed.state).toBe('open');
    expect(snoozed.snoozedUntil).toBeDefined();
  });

  it('logResult appends the raw body for an action of the task, refuses another task', async () => {
    const visit = await openVisit();
    const mine = await actionOf(visit.id);
    await queue().logResult(visit.id, mine, { kind: 'spotted', threads: [] });
    expect(await tasks.results.results(visit.id)).toMatchObject([{ actionId: mine, body: { kind: 'spotted' } }]);
    const reply = await queue().create(newTask());
    const other = await actionOf(reply.task.id);
    expect(await code(queue().logResult(visit.id, other, {}))).toBe('action-not-of-task');
    expect(await code(queue().logResult(visit.id, 9999, {}))).toBe('action-not-of-task');
  });
});
