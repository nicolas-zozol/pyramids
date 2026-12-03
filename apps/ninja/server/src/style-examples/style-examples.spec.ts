import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createPostgresActionStore } from '../actions/index.ts';
import { createPlaceBook } from '../places/index.ts';
import { freshPool, resetDatabase } from '../test-support/database.ts';
import { createTasks, type Tasks } from '../tasks/index.ts';
import { createStyleExamples, type StyleExamples } from './index.ts';
import { noPauses, noRules } from '../test-support/wiring.ts';

let pool: Pool;
let tasks: Tasks;
let examples: StyleExamples;

beforeAll(async () => {
  pool = await freshPool();
});
beforeEach(async () => {
  await resetDatabase(pool);
  await pool.query(
    `INSERT INTO site (id, name, profile, sitemap_url, utm_campaign) VALUES ('s', 'S', 'p', 'http://127.0.0.1:1/x', 'c')`,
  );
  tasks = createTasks({ pool, places: (db) => createPlaceBook({ db, rules: noRules }), pauses: noPauses });
  examples = createStyleExamples({ pool, tasks });
});
afterAll(async () => {
  await pool.end();
});

async function publishedTask(n: number, text: string): Promise<number> {
  const view = await tasks.createTaskQueue(pool).create({
    threadUrl: `https://forum.example/f/t/${n}`,
    siteId: 's',
    placeKey: 'forum.example/f',
  });
  const actionId = (await createPostgresActionStore(pool).add({ type: 'task-open', taskId: view.task.id, origin: 'session' })).id;
  await tasks.results.deposit(view.task.id, actionId, { kind: 'draft', text });
  await tasks.results.deposit(view.task.id, actionId, { kind: 'published', found: true, text });
  return view.task.id;
}

// R-FORUMREPLY-101
describe('StyleExamples.keep', () => {
  it('copies the published version into an example of the platform, even at 0 % retouched', async () => {
    const taskId = await publishedTask(1, 'as published');
    const { example, created } = await examples.keep(taskId);
    expect(created).toBe(true);
    expect(example).toMatchObject({ platform: 'forum', text: 'as published', taskId });
  });

  it('keeps one example per task', async () => {
    const taskId = await publishedTask(1, 'x');
    const first = await examples.keep(taskId);
    const second = await examples.keep(taskId);
    expect(second.created).toBe(false);
    expect(second.example.id).toBe(first.example.id);
  });

  it('refuses a task without publication, and an unknown task', async () => {
    const view = await tasks.createTaskQueue(pool).create({
      threadUrl: 'https://forum.example/f/t/9',
      siteId: 's',
      placeKey: 'forum.example/f',
    });
    await expect(examples.keep(view.task.id)).rejects.toMatchObject({ code: 'no-publication' });
    await expect(examples.keep(999)).rejects.toMatchObject({ code: 'task-not-found' });
  });
});

// R-FORUMREPLY-102
describe('StyleExamples.latest', () => {
  it('gives at most three, the newest first', async () => {
    for (let n = 1; n <= 4; n++) {
      await examples.keep(await publishedTask(n, `text ${n}`));
    }
    expect((await examples.latest('forum')).map((e) => e.text)).toEqual(['text 4', 'text 3', 'text 2']);
  });

  it('gives what exists when there are fewer, none for an empty platform', async () => {
    expect(await examples.latest('forum')).toEqual([]);
    await examples.keep(await publishedTask(1, 'only'));
    expect((await examples.latest('forum')).map((e) => e.text)).toEqual(['only']);
  });

  it('never renders an example of another platform', async () => {
    await examples.keep(await publishedTask(1, 'forum text'));
    await pool.query("UPDATE style_example SET platform = 'reddit'");
    expect(await examples.latest('forum')).toEqual([]);
  });
});
