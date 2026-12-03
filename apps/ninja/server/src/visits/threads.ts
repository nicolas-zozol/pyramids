import type { Pool } from 'pg';
import { inTransaction } from '../db/index.ts';
import type { Queryable } from '../db/index.ts';
import { TaskError, threadKey, cleanThreadUrl, isInsidePlace, type Task, type Tasks } from '../tasks/index.ts';
import { isOpen, isRefused, loadSource, locateVisit, lockSource, refuse } from './source-store.ts';
import type {
  DepositOutcome,
  Refused,
  Source,
  SpottedResult,
  ThreadState,
  VisitsDeps,
  VisitThread,
  VisitThreads,
  VisitView,
} from './types.ts';

interface ThreadRow {
  id: number;
  url: string;
  title: string;
  replies: number;
  last_post_at: Date;
  state: Exclude<ThreadState, 'in-session'>;
}

const THREAD_COLUMNS = 'st.id, st.url, st.title, st.replies, st.last_post_at, st.state';

/** The threads of the visits, on the pool: each write opens its own transaction and locks the source. */
export function createThreads({ pool, tasks, places }: VisitsDeps): VisitThreads {
  const queueOn = (db: Queryable) => tasks.createTaskQueue(db);

  const threadOf = async (db: Queryable, taskId: number, threadId: number): Promise<ThreadRow | undefined> => {
    const { rows } = await db.query<ThreadRow>(
      `SELECT ${THREAD_COLUMNS} FROM source_thread st
       JOIN visit_thread vt ON vt.source_thread_id = st.id
       WHERE vt.visit_task_id = $1 AND st.id = $2`,
      [taskId, threadId],
    );
    return rows[0];
  };

  async function sorting<T>(
    taskId: number,
    work: (client: Queryable, sourceId: number) => Promise<T | Refused>,
  ): Promise<T | Refused> {
    return inTransaction(pool, async (client) => {
      const visit = await locateVisit(client, taskId);
      if (isRefused(visit)) {
        return visit;
      }
      await lockSource(client, visit.sourceId);
      if (!(await isOpen(client, taskId))) {
        return refuse('task-not-open');
      }
      return work(client, visit.sourceId);
    });
  }

  return {
    async view(taskId, today): Promise<VisitView | Refused> {
      const visit = await locateVisit(pool, taskId);
      if (isRefused(visit)) {
        return visit;
      }
      const found = await loadSource(pool, visit.sourceId);
      if (found === undefined) {
        return refuse('source-not-found');
      }
      const { rows } = await pool.query<ThreadRow>(
        `SELECT ${THREAD_COLUMNS} FROM source_thread st
         JOIN visit_thread vt ON vt.source_thread_id = st.id
         WHERE vt.visit_task_id = $1 ORDER BY st.id`,
        [taskId],
      );
      const queue = queueOn(pool);
      const attached: VisitThread[] = [];
      for (const row of rows) {
        const inSession = row.state === 'spotted' && (await queue.byThread(row.url)).some(isOpenTask);
        attached.push({
          id: row.id,
          url: row.url,
          title: row.title,
          replies: row.replies,
          lastPostAt: row.last_post_at.toISOString(),
          state: inSession ? 'in-session' : row.state,
        });
      }
      return { source: found.source, dueOn: found.dueOn ?? today, threads: attached };
    },

    async deposit(taskId, actionId, result): Promise<DepositOutcome | Refused> {
      return sorting(taskId, async (client, sourceId) => {
        const queue = queueOn(client);
        await queue.logResult(taskId, actionId, result);
        const found = await loadSource(client, sourceId);
        const place = await places(client).view((found as { source: Source }).source.placeId);
        if (result.forum !== undefined) {
          await client.query(
            `UPDATE source SET forum_last_message_at = $2, forum_messages_30d = $3,
               forum_read_on = (now() AT TIME ZONE 'Europe/Paris')::date WHERE id = $1`,
            [sourceId, result.forum.lastMessageAt, result.forum.messagesLast30Days],
          );
        }
        return attach(client, queue, sourceId, taskId, place?.place.key ?? '', result);
      });
    },

    async add(taskId, threadId) {
      const outcome = await sorting(taskId, async (client, sourceId) => {
        const thread = await threadOf(client, taskId, threadId);
        if (thread === undefined) {
          return refuse('thread-not-found');
        }
        if (thread.state !== 'spotted') {
          return refuse('not-spotted');
        }
        const queue = queueOn(client);
        const live = (await queue.byThread(thread.url)).find(isLiveTask);
        if (live !== undefined) {
          return refuse('task-exists', live.id);
        }
        const source = (await loadSource(client, sourceId)) as { source: Source };
        const place = await places(client).view(source.source.placeId);
        try {
          const created = await queue.create({
            threadUrl: thread.url,
            siteId: source.source.siteId,
            placeKey: place?.place.key ?? '',
          });
          await client.query(
            `UPDATE source_thread SET state = 'added', reply_task_id = $2, added_by_visit_task_id = $3 WHERE id = $1`,
            [threadId, created.task.id, taskId],
          );
          return { status: 'added' as const, replyTaskId: created.task.id };
        } catch (error) {
          if (error instanceof TaskError && error.code === 'task-exists') {
            return refuse('task-exists', error.details.taskId);
          }
          throw error;
        }
      });
      if (isRefused(outcome) && outcome.error === 'task-exists' && outcome.taskId === undefined) {
        const [live] = (await queueOn(pool).byThread(await urlOf(pool, threadId))).filter(isLiveTask);
        return live === undefined ? outcome : refuse('task-exists', live.id);
      }
      return outcome;
    },

    async ignore(taskId, threadId) {
      return sorting(taskId, async (client) => {
        const thread = await threadOf(client, taskId, threadId);
        if (thread === undefined) {
          return refuse('thread-not-found');
        }
        if (thread.state !== 'spotted') {
          return refuse('not-spotted');
        }
        await client.query("UPDATE source_thread SET state = 'ignored' WHERE id = $1", [threadId]);
        return { status: 'ignored' as const };
      });
    },

    async originOf(replyTaskId) {
      const { rows } = await pool.query<{ source_id: number; added_by_visit_task_id: number }>(
        'SELECT source_id, added_by_visit_task_id FROM source_thread WHERE reply_task_id = $1',
        [replyTaskId],
      );
      return rows.length === 0
        ? null
        : { sourceId: rows[0].source_id, visitTaskId: rows[0].added_by_visit_task_id };
    },
  };
}

const isOpenTask = (task: Task): boolean => task.state === 'open';
const isLiveTask = (task: Task): boolean => task.state === 'open' || task.state === 'published';

async function urlOf(db: Queryable, threadId: number): Promise<string> {
  const { rows } = await db.query<{ url: string }>('SELECT url FROM source_thread WHERE id = $1', [threadId]);
  return rows[0].url;
}

async function attach(
  client: Queryable,
  queue: ReturnType<Tasks['createTaskQueue']>,
  sourceId: number,
  visitTaskId: number,
  placeKey: string,
  result: SpottedResult,
): Promise<DepositOutcome> {
  const outcome: DepositOutcome = { attached: 0, skipped: [] };
  const seen = new Map<string, boolean>();
  const scope = threadKey(placeKey);
  for (const thread of result.threads) {
    const key = threadKey(thread.url);
    const repeated = seen.get(key);
    if (repeated === false) {
      continue;
    }
    seen.set(key, false);
    if (!isInsidePlace(scope, key)) {
      outcome.skipped.push({ url: thread.url, reason: 'out-of-scope' });
      continue;
    }
    const known = await client.query<{ state: string }>(
      'SELECT state FROM source_thread WHERE source_id = $1 AND thread_key = $2',
      [sourceId, key],
    );
    if (known.rows[0]?.state === 'ignored') {
      outcome.skipped.push({ url: thread.url, reason: 'ignored' });
      continue;
    }
    if ((await queue.byThread(thread.url)).some((task) => task.state === 'published' || task.state === 'skipped')) {
      outcome.skipped.push({ url: thread.url, reason: 'answered' });
      continue;
    }
    const { rows } = await client.query<{ id: number }>(
      `INSERT INTO source_thread (source_id, thread_key, url, title, replies, last_post_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (source_id, thread_key)
       DO UPDATE SET title = EXCLUDED.title, replies = EXCLUDED.replies, last_post_at = EXCLUDED.last_post_at
       RETURNING id`,
      [sourceId, key, cleanThreadUrl(thread.url), thread.title, thread.replies, thread.lastPostAt],
    );
    await client.query(
      'INSERT INTO visit_thread (visit_task_id, source_thread_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [visitTaskId, rows[0].id],
    );
    seen.set(key, true);
    outcome.attached += repeated === true ? 0 : 1;
  }
  return outcome;
}
