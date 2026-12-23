import type { Pool } from 'pg';
import type { Credential } from '../auth/index.ts';
import type { Action, ActionStore, NewAction, SkipReason } from './types.ts';

const ADD_LOCK_KEY = 4_870_003;

interface ActionRow {
  id: number;
  type: Action['type'];
  url: string | null;
  task_id: number | null;
  reason: string | null;
  thread_id: number | null;
  place_id: number | null;
  removed_on: string | null;
  resume_on: string | null;
  origin: Credential;
  created_at: Date;
}

const COLUMNS = 'id, type, url, task_id, reason, thread_id, place_id, removed_on::text, resume_on::text, origin, created_at';

function toAction(row: ActionRow): Action {
  const createdAt = row.created_at.toISOString();
  const origin = row.origin;
  switch (row.type) {
    case 'open-url':
      return { id: row.id, type: 'open-url', url: row.url ?? '', origin, createdAt };
    case 'moderation-removal':
      return {
        id: row.id,
        type: 'moderation-removal',
        placeId: row.place_id ?? 0,
        removedOn: row.removed_on ?? '',
        reason: row.reason ?? '',
        ...(row.resume_on === null ? {} : { until: row.resume_on }),
        origin,
        createdAt,
      };
    case 'task-skip':
      return {
        id: row.id,
        type: 'task-skip',
        taskId: row.task_id ?? 0,
        reason: (row.reason ?? 'too-old') as SkipReason,
        origin,
        createdAt,
      };
    case 'thread-add':
    case 'thread-ignore':
      return { id: row.id, type: row.type, taskId: row.task_id ?? 0, threadId: row.thread_id ?? 0, origin, createdAt };
    default:
      return { id: row.id, type: row.type, taskId: row.task_id ?? 0, origin, createdAt };
  }
}

type Values = [
  string,
  string | null,
  number | null,
  string | null,
  number | null,
  number | null,
  string | null,
  string | null,
  Credential,
];

const valuesOf = (action: NewAction): Values => {
  switch (action.type) {
    case 'open-url':
      return [action.type, action.url, null, null, null, null, null, null, action.origin];
    case 'moderation-removal':
      return [action.type, null, null, action.reason, null, action.placeId, action.removedOn, action.until ?? null, action.origin];
    case 'task-skip':
      return [action.type, null, action.taskId, action.reason, null, null, null, null, action.origin];
    case 'thread-add':
    case 'thread-ignore':
      return [action.type, null, action.taskId, null, action.threadId, null, null, null, action.origin];
    default:
      return [action.type, null, action.taskId, null, null, null, null, null, action.origin];
  }
};

/** An ActionStore on Postgres; `add` is serialized by a transaction advisory lock, so ids follow commit order. */
export function createPostgresActionStore(pool: Pool): ActionStore {
  return {
    async add(action: NewAction) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock($1)', [ADD_LOCK_KEY]);
        const { rows } = await client.query<ActionRow>(
          `INSERT INTO action (type, url, task_id, reason, thread_id, place_id, removed_on, resume_on, origin)
           VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8::date, $9) RETURNING ${COLUMNS}`,
          valuesOf(action),
        );
        await client.query('COMMIT');
        return toAction(rows[0]);
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw error;
      } finally {
        client.release();
      }
    },
    async listAfter(after: number) {
      const { rows } = await pool.query<ActionRow>(
        `SELECT ${COLUMNS} FROM action WHERE id > $1 ORDER BY id`,
        [after],
      );
      return rows.map(toAction);
    },
  };
}
