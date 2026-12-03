import { writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createPostgresActionStore } from '../actions/index.ts';
import { createPlaceBook } from '../places/index.ts';
import { SeedError } from '../sites/index.ts';
import { freshPool, resetDatabase } from '../test-support/database.ts';
import { createTasks, type Tasks } from '../tasks/index.ts';
import {
  createVisits,
  type SpottedResult,
  type SpottedThread,
  type VisitSchedule,
  type VisitThreads,
  type VisitView,
} from './index.ts';
import { noPauses, noRules } from '../test-support/wiring.ts';

let pool: Pool;
let tasks: Tasks;
let schedule: VisitSchedule;
let threads: VisitThreads;

const PLACE = 'forum.example/forum';
const placesOn = (db: Parameters<typeof createPlaceBook>[0]['db']) => createPlaceBook({ db, rules: noRules });

beforeAll(async () => {
  pool = await freshPool();
});
beforeEach(async () => {
  await resetDatabase(pool);
  await pool.query(
    `INSERT INTO site (id, name, profile, sitemap_url, utm_campaign)
     VALUES ('robusta', 'Robusta', 'p', 'http://127.0.0.1:1/s.xml', 'ninja')`,
  );
  tasks = createTasks({ pool, places: placesOn, pauses: noPauses });
  ({ schedule, threads } = createVisits({ pool, tasks, places: placesOn }));
});
afterAll(async () => {
  await pool.end();
});

async function addSource(over: { key?: string; cadence?: number; lastVisit?: string; lastPassed?: string } = {}) {
  const place = await placesOn(pool).ensure(over.key ?? PLACE);
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO source (place_id, site_id, sections, cadence_days, last_visit_on, last_passed_on)
     VALUES ($1, 'robusta', '["Bricolage"]', $2, $3, $4) RETURNING id`,
    [place.id, over.cadence ?? 7, over.lastVisit ?? null, over.lastPassed ?? null],
  );
  return rows[0].id;
}

const visitTasks = async () =>
  (await tasks.createTaskQueue(pool).open()).filter((task) => task.type === 'visit');

async function openVisit(today = '2026-12-03'): Promise<number> {
  await schedule.openDue(today);
  return (await visitTasks())[0].id;
}

const action = async (taskId: number) => (await createPostgresActionStore(pool).add({ type: 'task-open', taskId, origin: 'session' })).id;
const spotted = (url: string, over: Partial<SpottedThread> = {}): SpottedThread => ({
  url,
  title: `title of ${url}`,
  replies: 0,
  lastPostAt: '2026-12-02T18:04:00Z',
  ...over,
});
const T = (id: number, suffix = '') => `https://forum.example/forum/viewtopic.php?t=${id}${suffix}`;
async function deposit(taskId: number, list: SpottedThread[], extra: Partial<SpottedResult> = {}) {
  return threads.deposit(taskId, await action(taskId), { kind: 'spotted', threads: list, ...extra });
}
const viewOf = async (taskId: number, today = '2026-12-03') => (await threads.view(taskId, today)) as VisitView;

// R-SOURCEVISIT-01, 02
describe('the schedule opens the visits that are due', () => {
  it('a source never visited is due at once and gets one visit task', async () => {
    await addSource();
    await schedule.openDue('2026-12-03');
    const [visit] = await visitTasks();
    expect(visit).toMatchObject({ type: 'visit', state: 'open', siteId: 'robusta' });
    expect(visit.threadUrl).toBeUndefined();
  });

  it('a source whose cadence is not reached gets none', async () => {
    await addSource({ cadence: 7, lastVisit: '2026-11-30' });
    await schedule.openDue('2026-12-03');
    expect(await visitTasks()).toHaveLength(0);
    await schedule.openDue('2026-12-07');
    expect(await visitTasks()).toHaveLength(1);
  });

  it('counts from the latest of lastVisitOn and lastPassedOn', async () => {
    await addSource({ cadence: 7, lastVisit: '2026-11-01', lastPassed: '2026-11-30' });
    await schedule.openDue('2026-12-03');
    expect(await visitTasks()).toHaveLength(0);
  });

  it('two concurrent reads open a single visit', async () => {
    await addSource();
    await Promise.all([1, 2, 3, 4].map(() => schedule.openDue('2026-12-03')));
    expect(await visitTasks()).toHaveLength(1);
  });

  it('an open visit, even after the cadence, blocks a second one', async () => {
    await addSource({ cadence: 1 });
    await openVisit('2026-12-03');
    await schedule.openDue('2026-12-04');
    await schedule.openDue('2026-12-20');
    expect(await visitTasks()).toHaveLength(1);
  });

  it('a snoozed visit blocks a second one', async () => {
    await addSource();
    const id = await openVisit();
    expect(await schedule.pass(id, 'tomorrow', '2026-12-03')).toEqual({ status: 'passed' });
    await schedule.openDue('2026-12-04');
    expect(await visitTasks()).toHaveLength(0);
    expect(await pool.query('SELECT 1 FROM task WHERE type = $1', ['visit'])).toHaveProperty('rowCount', 1);
  });

  it('a changed cadence moves the due day at once', async () => {
    const sourceId = await addSource({ cadence: 7, lastVisit: '2026-11-29' });
    await schedule.openDue('2026-12-03');
    expect(await visitTasks()).toHaveLength(0);
    const changed = await schedule.setCadence(sourceId, 3);
    expect(changed).toMatchObject({ id: sourceId, cadenceDays: 3 });
    await schedule.openDue('2026-12-03');
    expect(await visitTasks()).toHaveLength(1);
  });

  it('refuses a cadence below 1 and an unknown source', async () => {
    const sourceId = await addSource();
    expect(await schedule.setCadence(sourceId, 0)).toEqual({ status: 'refused', error: 'invalid-cadence' });
    expect(await schedule.setCadence(sourceId, 2.5)).toEqual({ status: 'refused', error: 'invalid-cadence' });
    expect(await schedule.setCadence(999, 3)).toEqual({ status: 'refused', error: 'source-not-found' });
  });
});

// R-SOURCEVISIT-03, 04
describe('the view of a visit', () => {
  it('rends the source, dueOn and no thread; stats null before the first deposit', async () => {
    await addSource({ cadence: 7 });
    const id = await openVisit();
    const view = await viewOf(id);
    expect(view.source).toMatchObject({ cadenceDays: 7, sections: ['Bricolage'], lastVisitOn: null });
    expect(view.source.forum).toBeNull();
    expect(view.dueOn).toBe('2026-12-03');
    expect(view.threads).toEqual([]);
  });

  it('dueOn is the last date plus the cadence', async () => {
    await addSource({ cadence: 7, lastVisit: '2026-11-20', lastPassed: '2026-11-25' });
    await schedule.openDue('2026-12-03');
    const view = await viewOf((await visitTasks())[0].id);
    expect(view.dueOn).toBe('2026-12-02');
    expect(view.source.lastVisitOn).toBe('2026-11-20');
  });

  it('forum stats come from the last deposit that carries them, with their reading day', async () => {
    await addSource();
    const id = await openVisit();
    await deposit(id, [], { forum: { lastMessageAt: '2026-12-03T09:40:00Z', messagesLast30Days: 186 } });
    await deposit(id, []);
    const { forum } = (await viewOf(id)).source;
    expect(forum).toMatchObject({ messagesLast30Days: 186 });
    expect(forum?.lastMessageAt).toBe('2026-12-03T09:40:00.000Z');
    expect(forum?.readOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('refuses an unknown task and a reply task', async () => {
    expect(await threads.view(99, '2026-12-03')).toEqual({ status: 'refused', error: 'task-not-found' });
    const reply = await tasks
      .createTaskQueue(pool)
      .create({ threadUrl: T(1), siteId: 'robusta', placeKey: PLACE });
    expect(await threads.view(reply.task.id, '2026-12-03')).toEqual({ status: 'refused', error: 'not-a-visit' });
  });
});

// R-SOURCEVISIT-21 to 26
describe('deposit of the spotted threads', () => {
  it('attaches the threads, logs the raw deposit, accepts an empty list', async () => {
    await addSource();
    const id = await openVisit();
    expect(await deposit(id, [])).toEqual({ attached: 0, skipped: [] });
    expect(await deposit(id, [spotted(T(2210), { replies: 3 })])).toEqual({ attached: 1, skipped: [] });
    const view = await viewOf(id);
    expect(view.threads).toMatchObject([{ url: T(2210), replies: 3, state: 'spotted' }]);
    const log = await tasks.results.results(id);
    expect(log).toHaveLength(2);
    expect(log?.[1].body).toMatchObject({ kind: 'spotted' });
  });

  it('keeps one entry for the same thread under three URL forms, the last values winning', async () => {
    await addSource();
    const id = await openVisit();
    await deposit(id, [
      spotted(T(2210, '#p31877')),
      spotted(`${T(2210)}&utm_source=x`, { title: 'later', replies: 5 }),
      spotted('https://www.forum.example/forum/viewtopic.php?t=2210', { title: 'later', replies: 6 }),
    ]);
    const { threads: list } = await viewOf(id);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ url: T(2210), title: 'later', replies: 6 });
  });

  it('a replayed deposit changes nothing but the values, and a decided state stays', async () => {
    await addSource();
    const id = await openVisit();
    await deposit(id, [spotted(T(1)), spotted(T(2))]);
    const [one] = (await viewOf(id)).threads;
    await threads.ignore(id, one.id);
    await deposit(id, [spotted(T(1), { replies: 9 }), spotted(T(2), { replies: 9 })]);
    const view = await viewOf(id);
    expect(view.threads).toHaveLength(2);
    expect(view.threads.find((t) => t.id === one.id)?.state).toBe('ignored');
  });

  it('skips a thread of another forum: out-of-scope, the rest is attached', async () => {
    await addSource();
    const id = await openVisit();
    const other = 'https://other.example/forum/t/1';
    const lookalike = 'https://forum.example/forumx/t/1';
    const outcome = await deposit(id, [spotted(other), spotted(lookalike), spotted(T(5))]);
    expect(outcome).toEqual({
      attached: 1,
      skipped: [
        { url: other, reason: 'out-of-scope' },
        { url: lookalike, reason: 'out-of-scope' },
      ],
    });
  });

  it('skips an ignored thread even with new replies, in later visits too', async () => {
    await addSource();
    const first = await openVisit();
    await deposit(first, [spotted(T(7))]);
    const [thread] = (await viewOf(first)).threads;
    await threads.ignore(first, thread.id);
    await schedule.done(first, '2026-12-03');
    const second = await openVisit('2026-12-10');
    expect(await deposit(second, [spotted(T(7), { replies: 40 })])).toEqual({
      attached: 0,
      skipped: [{ url: T(7), reason: 'ignored' }],
    });
  });

  it('skips a thread answered: a reply task published or skipped, but not skipped for tomorrow', async () => {
    await addSource();
    const id = await openVisit();
    const queue = tasks.createTaskQueue(pool);
    const a = await queue.create({ threadUrl: T(11), siteId: 'robusta', placeKey: PLACE });
    const b = await queue.create({ threadUrl: T(12), siteId: 'robusta', placeKey: PLACE });
    const c = await queue.create({ threadUrl: T(13), siteId: 'robusta', placeKey: PLACE });
    await pool.query("UPDATE task SET state = 'published' WHERE id = $1", [a.task.id]);
    await queue.skip(b.task.id, 'answered');
    await queue.skip(c.task.id, 'tomorrow');
    const outcome = await deposit(id, [spotted(T(11)), spotted(T(12)), spotted(T(13))]);
    expect(outcome).toEqual({
      attached: 1,
      skipped: [
        { url: T(11), reason: 'answered' },
        { url: T(12), reason: 'answered' },
      ],
    });
    expect((await viewOf(id)).threads).toMatchObject([{ url: T(13), state: 'in-session' }]);
  });

  it('refuses outside an open visit, with an action of another task, or on a reply task', async () => {
    await addSource();
    const id = await openVisit();
    const other = await tasks
      .createTaskQueue(pool)
      .create({ threadUrl: T(1), siteId: 'robusta', placeKey: PLACE });
    const body: SpottedResult = { kind: 'spotted', threads: [spotted(T(1))] };
    expect(await threads.deposit(other.task.id, await action(other.task.id), body)).toEqual({
      status: 'refused',
      error: 'not-a-visit',
    });
    expect(await threads.deposit(99, 1, body)).toEqual({ status: 'refused', error: 'task-not-found' });
    await expect(threads.deposit(id, await action(other.task.id), body)).rejects.toMatchObject({
      code: 'action-not-of-task',
    });
    expect((await viewOf(id)).threads).toEqual([]);
    expect(await tasks.results.results(id)).toEqual([]);
    await schedule.done(id, '2026-12-03');
    expect(await threads.deposit(id, await action(id), body)).toEqual({ status: 'refused', error: 'task-not-open' });
  });
});

// R-SOURCEVISIT-41, 42, 43, 44
describe('sorting the threads', () => {
  async function visitWith(...ids: number[]) {
    await addSource();
    const id = await openVisit();
    await deposit(id, ids.map((n) => spotted(T(n))));
    return { id, list: (await viewOf(id)).threads };
  }

  it('thread-add creates the reply task, marks the thread added, and origin tells where it comes from', async () => {
    const { id, list } = await visitWith(1);
    const added = await threads.add(id, list[0].id);
    expect(added).toMatchObject({ status: 'added' });
    const replyTaskId = (added as { replyTaskId: number }).replyTaskId;
    const reply = await tasks.createTaskQueue(pool).view(replyTaskId);
    expect(reply?.task).toMatchObject({ type: 'reply', threadUrl: T(1), state: 'open', siteId: 'robusta' });
    const sourceId = (await viewOf(id)).source.id;
    expect(await threads.originOf(replyTaskId)).toEqual({ sourceId, visitTaskId: id });
    expect((await viewOf(id)).threads[0].state).toBe('added');
    expect(await threads.add(id, list[0].id)).toEqual({ status: 'refused', error: 'not-spotted' });
    expect(await tasks.createTaskQueue(pool).byThread(T(1))).toHaveLength(1);
  });

  it('originOf is null for a reply task made by hand', async () => {
    const reply = await tasks
      .createTaskQueue(pool)
      .create({ threadUrl: T(1), siteId: 'robusta', placeKey: PLACE });
    expect(await threads.originOf(reply.task.id)).toBeNull();
  });

  it('two simultaneous thread-add make one reply task', async () => {
    const { id, list } = await visitWith(1);
    const results = await Promise.all([threads.add(id, list[0].id), threads.add(id, list[0].id)]);
    expect(results.filter((r) => r.status === 'added')).toHaveLength(1);
    expect(await tasks.createTaskQueue(pool).byThread(T(1))).toHaveLength(1);
  });

  it('thread-add refuses task-exists with the id when a hand-made task is open, and the thread stays spotted', async () => {
    const { id, list } = await visitWith(1);
    const mine = await tasks.createTaskQueue(pool).create({ threadUrl: T(1), siteId: 'robusta', placeKey: PLACE });
    expect(await threads.add(id, list[0].id)).toEqual({
      status: 'refused',
      error: 'task-exists',
      taskId: mine.task.id,
    });
    expect((await viewOf(id)).threads[0].state).toBe('in-session');
    await tasks.createTaskQueue(pool).skip(mine.task.id, 'tomorrow');
    expect((await threads.add(id, list[0].id)).status).toBe('refused');
  });

  it('thread-add and thread-ignore refuse an unknown thread, one of another visit, and a closed visit', async () => {
    const { id, list } = await visitWith(1);
    expect(await threads.add(id, 999)).toEqual({ status: 'refused', error: 'thread-not-found' });
    expect(await threads.ignore(id, 999)).toEqual({ status: 'refused', error: 'thread-not-found' });
    expect(await threads.add(999, list[0].id)).toEqual({ status: 'refused', error: 'task-not-found' });
    await schedule.done(id, '2026-12-03');
    expect(await threads.add(id, list[0].id)).toEqual({ status: 'refused', error: 'task-not-open' });
    expect(await threads.ignore(id, list[0].id)).toEqual({ status: 'refused', error: 'task-not-open' });
  });

  it('thread-ignore turns spotted into ignored for good', async () => {
    const { id, list } = await visitWith(1);
    expect(await threads.ignore(id, list[0].id)).toEqual({ status: 'ignored' });
    expect((await viewOf(id)).threads[0].state).toBe('ignored');
    expect(await threads.ignore(id, list[0].id)).toEqual({ status: 'refused', error: 'not-spotted' });
    expect(await threads.add(id, list[0].id)).toEqual({ status: 'refused', error: 'not-spotted' });
  });

  it('a thread added whose reply task was skipped as answered is not offered again', async () => {
    const { id, list } = await visitWith(1);
    const added = (await threads.add(id, list[0].id)) as { replyTaskId: number };
    await tasks.createTaskQueue(pool).skip(added.replyTaskId, 'answered');
    await schedule.done(id, '2026-12-03');
    const next = await openVisit('2026-12-10');
    expect(await deposit(next, [spotted(T(1))])).toEqual({
      attached: 0,
      skipped: [{ url: T(1), reason: 'answered' }],
    });
  });
});

// R-SOURCEVISIT-61, 62, 63, 64
describe('closing or passing a visit', () => {
  it('visit-done closes as done, dates lastVisitOn, with or without deposit; spotted stay spotted', async () => {
    await addSource({ cadence: 7 });
    const id = await openVisit();
    await deposit(id, [spotted(T(1)), spotted(T(2)), spotted(T(3))]);
    const [first] = (await viewOf(id)).threads;
    await threads.add(id, first.id);
    expect(await schedule.done(id, '2026-12-03')).toEqual({ status: 'done' });
    expect((await tasks.createTaskQueue(pool).view(id))?.task.state).toBe('done');
    expect(await visitTasks()).toHaveLength(0);
    const next = await openVisit('2026-12-10');
    expect(await deposit(next, [spotted(T(2)), spotted(T(3))])).toEqual({ attached: 2, skipped: [] });
    const view = await viewOf(next, '2026-12-10');
    expect(view.source.lastVisitOn).toBe('2026-12-03');
    expect(view.threads.map((t) => t.state)).toEqual(['spotted', 'spotted']);
  });

  it('visit-done before any deposit dates the visit', async () => {
    await addSource({ cadence: 7 });
    const id = await openVisit();
    await schedule.done(id, '2026-12-03');
    await schedule.openDue('2026-12-09');
    expect(await visitTasks()).toHaveLength(0);
    await schedule.openDue('2026-12-10');
    expect(await visitTasks()).toHaveLength(1);
  });

  it('refuses done and pass twice, on an unknown task and on a reply task', async () => {
    await addSource();
    const id = await openVisit();
    await schedule.done(id, '2026-12-03');
    expect(await schedule.done(id, '2026-12-03')).toEqual({ status: 'refused', error: 'task-not-open' });
    expect(await schedule.pass(id, 'forum-asleep', '2026-12-03')).toEqual({ status: 'refused', error: 'task-not-open' });
    expect(await schedule.done(99, '2026-12-03')).toEqual({ status: 'refused', error: 'task-not-found' });
    const reply = await tasks.createTaskQueue(pool).create({ threadUrl: T(1), siteId: 'robusta', placeKey: PLACE });
    expect(await schedule.done(reply.task.id, '2026-12-03')).toEqual({ status: 'refused', error: 'not-a-visit' });
    expect(await schedule.pass(reply.task.id, 'tomorrow', '2026-12-03')).toEqual({
      status: 'refused',
      error: 'not-a-visit',
    });
  });

  it.each(['forum-asleep', 'visited-this-week'] as const)(
    'pass %s skips the task with its reason and dates lastPassedOn, not lastVisitOn',
    async (reason) => {
      await addSource({ cadence: 7, lastVisit: '2026-11-01' });
      const id = await openVisit();
      expect(await schedule.pass(id, reason, '2026-12-03')).toEqual({ status: 'passed' });
      const task = (await tasks.createTaskQueue(pool).view(id))?.task;
      expect(task).toMatchObject({ state: 'skipped', skipReason: reason });
      await schedule.openDue('2026-12-09');
      expect(await visitTasks()).toHaveLength(0);
      await schedule.openDue('2026-12-10');
      expect(await visitTasks()).toHaveLength(1);
      expect((await viewOf((await visitTasks())[0].id, '2026-12-10')).source.lastVisitOn).toBe('2026-11-01');
    },
  );

  it('pass tomorrow keeps the task open and snoozed, threads and states kept, dates untouched', async () => {
    await addSource({ cadence: 7 });
    const id = await openVisit();
    await deposit(id, [spotted(T(1)), spotted(T(2))]);
    const [first] = (await viewOf(id)).threads;
    await threads.ignore(id, first.id);
    expect(await schedule.pass(id, 'tomorrow', '2026-12-03')).toEqual({ status: 'passed' });
    expect(await visitTasks()).toHaveLength(0);
    await pool.query("UPDATE task SET snoozed_until = now() - interval '1 minute' WHERE id = $1", [id]);
    expect((await visitTasks()).map((t) => t.id)).toEqual([id]);
    const view = await viewOf(id, '2026-12-04');
    expect(view.threads.map((t) => t.state).sort()).toEqual(['ignored', 'spotted']);
    expect(view.source.lastVisitOn).toBeNull();
    const { rows } = await pool.query('SELECT last_passed_on FROM source');
    expect(rows[0].last_passed_on).toBeNull();
  });

  it('a visit left alone stays open: nothing dated, no reply task', async () => {
    await addSource();
    const id = await openVisit();
    await schedule.openDue('2026-12-04');
    expect((await tasks.createTaskQueue(pool).view(id))?.task.state).toBe('open');
    const { rows } = await pool.query('SELECT last_visit_on, last_passed_on FROM source');
    expect(rows[0]).toEqual({ last_visit_on: null, last_passed_on: null });
    expect((await pool.query("SELECT 1 FROM task WHERE type = 'reply'")).rowCount).toBe(0);
  });
});

// R-SOURCEVISIT-81
describe('loadSeed', () => {
  async function seedFile(content: unknown): Promise<string> {
    const path = join(await mkdtemp(join(tmpdir(), 'seed-')), 'seed.json');
    await writeFile(path, JSON.stringify(content));
    return path;
  }
  const entry = { placeKey: PLACE, siteId: 'robusta', sections: ['Bricolage', 'Jardin'], cadenceDays: 5 };

  beforeEach(async () => {
    await placesOn(pool).ensure(PLACE);
  });

  it('creates the missing sources, updates sections and site of the existing ones, keeps cadence and dates', async () => {
    await schedule.loadSeed(await seedFile({ sources: [entry] }));
    const { rows } = await pool.query('SELECT sections, cadence_days FROM source');
    expect(rows).toEqual([{ sections: ['Bricolage', 'Jardin'], cadence_days: 5 }]);
    await pool.query("UPDATE source SET cadence_days = 2, last_visit_on = '2026-12-01'");
    await schedule.loadSeed(await seedFile({ sources: [{ ...entry, sections: ['Jardin'], cadenceDays: 9 }] }));
    const after = await pool.query("SELECT sections, cadence_days, to_char(last_visit_on, 'YYYY-MM-DD') AS d FROM source");
    expect(after.rows).toEqual([{ sections: ['Jardin'], cadence_days: 2, d: '2026-12-01' }]);
  });

  it('accepts a seed without sources', async () => {
    await schedule.loadSeed(await seedFile({ sites: [], places: [] }));
    expect((await pool.query('SELECT 1 FROM source')).rowCount).toBe(0);
  });

  it.each([
    ['an unknown place', { ...entry, placeKey: 'nowhere.example/x' }, 'nowhere.example/x'],
    ['an unknown site', { ...entry, siteId: 'nope' }, 'nope'],
    ['a bad cadence', { ...entry, cadenceDays: 0 }, PLACE],
    ['bad sections', { ...entry, sections: 'Bricolage' }, PLACE],
  ])('refuses %s naming the entry', async (_name, bad, named) => {
    await expect(schedule.loadSeed(await seedFile({ sources: [bad] }))).rejects.toThrow(SeedError);
    await expect(schedule.loadSeed(await seedFile({ sources: [bad] }))).rejects.toThrow(named);
  });
});
