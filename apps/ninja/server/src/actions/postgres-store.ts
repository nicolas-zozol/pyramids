import type { Pool } from 'pg';
import type { Action, ActionStore, NewAction, SkipReason } from './types.ts';

const ADD_LOCK_KEY = 4_870_003;

interface ActionRow {
  id: number;
  type: Action['type'];
  url: string | null;
  task_id: number | null;
  reason: SkipReason | null;
  thread_id: number | null;
  created_at: Date;
}

const COLUMNS = 'id, type, url, task_id, reason, thread_id, created_at';

function toAction(row: ActionRow): Action {
  const createdAt = row.created_at.toISOString();
  switch (row.type) {
    case 'open-url':
      return { id: row.id, type: 'open-url', url: row.url ?? '', createdAt };
    case 'task-skip':
      return {
        id: row.id,
        type: 'task-skip',
        taskId: row.task_id ?? 0,
        reason: row.reason ?? 'too-old',
        createdAt,
      };
    case 'thread-add':
    case 'thread-ignore':
      return { id: row.id, type: row.type, taskId: row.task_id ?? 0, threadId: row.thread_id ?? 0, createdAt };
    default:
      return { id: row.id, type: row.type, taskId: row.task_id ?? 0, createdAt };
  }
}

const valuesOf = (
  action: NewAction,
): [string, string | null, number | null, string | null, number | null] => [
  action.type,
  action.type === 'open-url' ? action.url : null,
  action.type === 'open-url' ? null : action.taskId,
  action.type === 'task-skip' ? action.reason : null,
  action.type === 'thread-add' || action.type === 'thread-ignore' ? action.threadId : null,
];

/** An ActionStore on Postgres; `add` is serialized by a transaction advisory lock, so ids follow commit order. */
export function createPostgresActionStore(pool: Pool): ActionStore {
  return {
    async add(action: NewAction) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock($1)', [ADD_LOCK_KEY]);
        const { rows } = await client.query<ActionRow>(
          `INSERT INTO action (type, url, task_id, reason, thread_id) VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUMNS}`,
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
