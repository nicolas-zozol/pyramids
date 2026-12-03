import type { Pool } from 'pg';
import type { Action, ActionResult, ActionStore, NewAction } from './types.ts';

const ADD_LOCK_KEY = 4_870_003;

interface ActionRow {
  id: number;
  type: 'open-url';
  url: string;
  created_at: Date;
}

interface ResultRow {
  action_id: number;
  body: unknown;
  created_at: Date;
}

const toAction = (row: ActionRow): Action => ({
  id: row.id,
  type: row.type,
  url: row.url,
  createdAt: row.created_at.toISOString(),
});

const toResult = (row: ResultRow): ActionResult => ({
  actionId: row.action_id,
  body: row.body,
  createdAt: row.created_at.toISOString(),
});

/** An ActionStore on Postgres; `add` is serialized by a transaction advisory lock, so ids follow commit order. */
export function createPostgresActionStore(pool: Pool): ActionStore {
  return {
    async add(action: NewAction) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock($1)', [ADD_LOCK_KEY]);
        const { rows } = await client.query<ActionRow>(
          'INSERT INTO action (type, url) VALUES ($1, $2) RETURNING id, type, url, created_at',
          [action.type, action.url],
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
        'SELECT id, type, url, created_at FROM action WHERE id > $1 ORDER BY id',
        [after],
      );
      return rows.map(toAction);
    },
    async addResult(actionId: number, body: unknown) {
      if (!(await actionExists(pool, actionId))) {
        return undefined;
      }
      const { rows } = await pool.query<ResultRow>(
        'INSERT INTO action_result (action_id, body) VALUES ($1, $2::jsonb) RETURNING action_id, body, created_at',
        [actionId, JSON.stringify(body)],
      );
      return toResult(rows[0]);
    },
    async resultsOf(actionId: number) {
      if (!(await actionExists(pool, actionId))) {
        return undefined;
      }
      const { rows } = await pool.query<ResultRow>(
        'SELECT action_id, body, created_at FROM action_result WHERE action_id = $1 ORDER BY id',
        [actionId],
      );
      return rows.map(toResult);
    },
  };
}

async function actionExists(pool: Pool, actionId: number): Promise<boolean> {
  if (actionId > 2_147_483_647) {
    return false;
  }
  const { rowCount } = await pool.query('SELECT 1 FROM action WHERE id = $1', [
    actionId,
  ]);
  return rowCount === 1;
}
