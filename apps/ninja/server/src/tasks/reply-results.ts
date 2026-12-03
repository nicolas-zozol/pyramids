import type { Pool, PoolClient } from 'pg';
import { inTransaction } from '../db/index.ts';
import type { PlaceBook } from '../places/index.ts';
import type { WordDiffer } from '../word-diff/index.ts';
import { hasLink, loadView, TASK_COLUMNS, type ResultRow, type TaskRow } from './task-view.ts';
import {
  TaskError,
  type PublishedRead,
  type ReplyResult,
  type ReplyResults,
  type TaskView,
} from './types.ts';

const INT_MAX = 2_147_483_647;
const validId = (id: number): boolean => Number.isSafeInteger(id) && id >= 1 && id <= INT_MAX;

/** The results of the reply tasks, on the pool: each deposit runs in its own transaction. */
export function createReplyResults(
  pool: Pool,
  placesOn: (db: PoolClient) => PlaceBook,
  differ: WordDiffer,
): ReplyResults {
  return {
    deposit: (taskId, actionId, result) =>
      inTransaction(pool, (client) =>
        depositOn(client, placesOn(client), differ, taskId, actionId, result),
      ),
    async results(taskId) {
      if (!validId(taskId)) {
        return undefined;
      }
      const { rowCount } = await pool.query('SELECT 1 FROM task WHERE id = $1', [taskId]);
      if (rowCount === 0) {
        return undefined;
      }
      const { rows } = await pool.query<ResultRow>(
        'SELECT id, action_id, body, copied_at, created_at FROM action_result WHERE task_id = $1 ORDER BY id',
        [taskId],
      );
      return rows.map((row) => ({
        actionId: row.action_id,
        body: row.body,
        createdAt: row.created_at.toISOString(),
      }));
    },
    async markDraftCopied(taskId) {
      if (!validId(taskId) || (await pool.query('SELECT 1 FROM task WHERE id = $1', [taskId])).rowCount === 0) {
        throw new TaskError('task-not-found');
      }
      const { rows } = await pool.query<{ id: number }>(
        `SELECT id FROM action_result WHERE task_id = $1 AND body->>'kind' = 'draft' ORDER BY id DESC LIMIT 1`,
        [taskId],
      );
      if (rows.length === 0) {
        throw new TaskError('no-draft');
      }
      await pool.query('UPDATE action_result SET copied_at = now() WHERE id = $1 AND copied_at IS NULL', [
        rows[0].id,
      ]);
    },
  };
}

async function depositOn(
  client: PoolClient,
  places: PlaceBook,
  differ: WordDiffer,
  taskId: number,
  actionId: number,
  result: ReplyResult,
): Promise<TaskView> {
  const task = validId(taskId)
    ? (
        await client.query<TaskRow>(`SELECT ${TASK_COLUMNS} FROM task WHERE id = $1 FOR UPDATE`, [taskId])
      ).rows[0]
    : undefined;
  if (task === undefined) {
    throw new TaskError('task-not-found');
  }
  const owner = validId(actionId)
    ? (await client.query<{ task_id: number | null }>('SELECT task_id FROM action WHERE id = $1', [actionId]))
        .rows[0]
    : undefined;
  if (owner === undefined || owner.task_id !== taskId) {
    throw new TaskError('action-not-of-task');
  }
  if (result.kind === 'draft') {
    if (task.state !== 'open') {
      throw new TaskError('task-not-open');
    }
    if (result.targetUrl !== undefined) {
      const place = await places.view(task.place_id);
      if (place?.verdict.allowed !== true) {
        throw new TaskError('link-forbidden');
      }
    }
  }
  if (result.kind === 'published') {
    if (task.state === 'skipped') {
      throw new TaskError('task-not-open');
    }
    const { rowCount } = await client.query(
      `SELECT 1 FROM action_result WHERE task_id = $1 AND body->>'kind' = 'draft' LIMIT 1`,
      [taskId],
    );
    if (rowCount === 0) {
      throw new TaskError('no-draft');
    }
  }
  const previous =
    result.kind === 'published' && result.found ? await previousVersion(client, taskId) : undefined;
  await client.query('INSERT INTO action_result (action_id, task_id, body) VALUES ($1, $2, $3::jsonb)', [
    actionId,
    taskId,
    JSON.stringify(result),
  ]);
  if (result.kind === 'thread' && result.rules !== undefined) {
    await places.recordRules(task.place_id, result.rules);
  }
  if (result.kind === 'published' && result.found) {
    await countVersion(client, places, task, result, previous);
  }
  return (await loadView(client, places, differ, taskId)) as TaskView;
}

async function previousVersion(client: PoolClient, taskId: number): Promise<PublishedRead | undefined> {
  const { rows } = await client.query<{ body: PublishedRead }>(
    `SELECT body FROM action_result
     WHERE task_id = $1 AND body->>'kind' = 'published' AND body->>'found' = 'true'
     ORDER BY id DESC LIMIT 1`,
    [taskId],
  );
  return rows[0]?.body;
}

async function countVersion(
  client: PoolClient,
  places: PlaceBook,
  task: TaskRow,
  version: PublishedRead,
  previous: PublishedRead | undefined,
): Promise<void> {
  await client.query('SELECT 1 FROM place WHERE id = $1 FOR UPDATE', [task.place_id]);
  const before = await places.view(task.place_id);
  if (before === undefined) {
    throw new TaskError('task-not-found');
  }
  const link = hasLink(version.text);
  if (previous === undefined) {
    await places.setCounters(task.place_id, {
      messages: before.counters.messages + 1,
      messagesWithLink: before.counters.messagesWithLink + (link ? 1 : 0),
      lastMessageAt: new Date().toISOString(),
    });
    await client.query("UPDATE task SET state = 'published', link_allowed_before = $2 WHERE id = $1", [
      task.id,
      before.verdict.allowed,
    ]);
    return;
  }
  const delta = (link ? 1 : 0) - (hasLink(previous.text) ? 1 : 0);
  if (delta !== 0) {
    await places.setCounters(task.place_id, {
      ...before.counters,
      messagesWithLink: Math.max(0, before.counters.messagesWithLink + delta),
    });
  }
}
