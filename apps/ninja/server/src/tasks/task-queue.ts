import type { Queryable } from '../db/index.ts';
import type { PlaceBook } from '../places/index.ts';
import type { WordDiffer } from '../word-diff/index.ts';
import { isHttpUrl } from '../http-url.ts';
import { cleanThreadUrl, isInsidePlace, threadKey } from './thread-key.ts';
import { loadView, TASK_COLUMNS, toTask, type TaskRow } from './task-view.ts';
import {
  TaskError,
  type NewReplyTask,
  type PlacePauses,
  type NewVisitTask,
  type SkipReason,
  type TaskQueue,
} from './types.ts';

const UNIQUE_VIOLATION = '23505';

// Midnight of the next day in Paris, as a timestamptz.
const PARIS_TOMORROW =
  "((date_trunc('day', now() AT TIME ZONE 'Europe/Paris') + interval '1 day') AT TIME ZONE 'Europe/Paris')";

/** A TaskQueue on the db given: the pool, or the client of the caller's transaction. */
export function createQueue(
  db: Queryable,
  places: PlaceBook,
  differ: WordDiffer,
  pauses: PlacePauses,
): TaskQueue {
  const view = (taskId: number) => loadView(db, places, differ, taskId);
  return {
    async create(input: NewReplyTask) {
      if (typeof input.threadUrl !== 'string' || !isHttpUrl(input.threadUrl)) {
        throw new TaskError('invalid-url');
      }
      const key = threadKey(input.threadUrl);
      let placeKey: string;
      try {
        placeKey = threadKey(input.placeKey);
      } catch {
        throw new TaskError('invalid-place-key');
      }
      const { rowCount } = await db.query('SELECT 1 FROM site WHERE id = $1', [input.siteId]);
      if (rowCount === 0) {
        throw new TaskError('site-not-found');
      }
      if (!isInsidePlace(placeKey, key)) {
        throw new TaskError('thread-outside-place');
      }
      const existing = await db.query<{ id: number }>(
        "SELECT id FROM task WHERE type = 'reply' AND thread_key = $1 AND state <> 'skipped'",
        [key],
      );
      if (existing.rows.length > 0) {
        throw new TaskError('task-exists', { taskId: existing.rows[0].id });
      }
      const place = await places.ensure(placeKey);
      const pause = await pauses.of(place.id);
      if (pause !== undefined) {
        throw new TaskError('place-paused', { until: pause.until });
      }
      try {
        const { rows } = await db.query<{ id: number }>(
          `INSERT INTO task (thread_url, thread_key, site_id, place_id) VALUES ($1, $2, $3, $4) RETURNING id`,
          [cleanThreadUrl(input.threadUrl), key, input.siteId, place.id],
        );
        return (await view(rows[0].id)) as NonNullable<Awaited<ReturnType<typeof view>>>;
      } catch (error) {
        if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
          throw new TaskError('task-exists');
        }
        throw error;
      }
    },
    async open() {
      const { rows } = await db.query<TaskRow>(
        `SELECT ${TASK_COLUMNS} FROM task
         WHERE state = 'open' AND (snoozed_until IS NULL OR snoozed_until <= now())
           AND place_id <> ALL($1::int[])
         ORDER BY created_at, id`,
        [await pauses.pausedPlaceIds()],
      );
      return rows.map(toTask);
    },
    async withState(state) {
      const { rows } = await db.query<TaskRow>(
        `SELECT ${TASK_COLUMNS} FROM task WHERE state = $1 ORDER BY created_at, id`,
        [state],
      );
      return rows.map(toTask);
    },
    view,
    async byThread(threadUrl) {
      const { rows } = await db.query<TaskRow>(
        `SELECT ${TASK_COLUMNS} FROM task WHERE thread_key = $1 ORDER BY id`,
        [threadKey(threadUrl)],
      );
      return rows.map(toTask);
    },
    async skip(taskId: number, reason: SkipReason) {
      const tomorrow = reason === 'tomorrow';
      const { rows } = await db.query<TaskRow>(
        `UPDATE task
         SET skip_reason = $2,
             state = CASE WHEN $3 THEN state ELSE 'skipped' END,
             snoozed_until = CASE WHEN $3 THEN ${PARIS_TOMORROW} ELSE snoozed_until END
         WHERE id = $1 AND state = 'open'
         RETURNING ${TASK_COLUMNS}`,
        [taskId, reason, tomorrow],
      );
      if (rows.length > 0) {
        return toTask(rows[0]);
      }
      const exists = await view(taskId);
      throw new TaskError(exists === undefined ? 'task-not-found' : 'task-not-open');
    },
    async openVisit(input: NewVisitTask) {
      const { rows } = await db.query<TaskRow>(
        `INSERT INTO task (type, site_id, place_id) VALUES ('visit', $1, $2) RETURNING ${TASK_COLUMNS}`,
        [input.siteId, input.placeId],
      );
      return toTask(rows[0]);
    },
    async finish(taskId: number) {
      const { rows } = await db.query<TaskRow>(
        `UPDATE task SET state = 'done' WHERE id = $1 AND type = 'visit' AND state = 'open' RETURNING ${TASK_COLUMNS}`,
        [taskId],
      );
      if (rows.length > 0) {
        return toTask(rows[0]);
      }
      const exists = await view(taskId);
      throw new TaskError(exists === undefined ? 'task-not-found' : 'task-not-open');
    },
    async logResult(taskId: number, actionId: number, body: unknown) {
      const { rows } = await db.query<{ task_id: number | null }>('SELECT task_id FROM action WHERE id = $1', [
        actionId,
      ]);
      if (rows.length === 0 || rows[0].task_id !== taskId) {
        throw new TaskError('action-not-of-task');
      }
      await db.query('INSERT INTO action_result (action_id, task_id, body) VALUES ($1, $2, $3::jsonb)', [
        actionId,
        taskId,
        JSON.stringify(body),
      ]);
    },
  };
}
