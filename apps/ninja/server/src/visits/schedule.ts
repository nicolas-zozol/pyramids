import type { Pool } from 'pg';
import { inTransaction } from '../db/index.ts';
import type { Queryable } from '../db/index.ts';
import { loadSeedSources } from './seed.ts';
import {
  isDue,
  isOpen,
  isRefused,
  loadSource,
  locateVisit,
  lockSource,
  refuse,
} from './source-store.ts';
import type { Day, SkipReason, Tasks, VisitSchedule } from './types.ts';

/** The visit schedule on the pool: each write opens its own transaction and locks the source it touches. */
export function createSchedule(pool: Pool, tasks: Tasks): VisitSchedule {
  return {
    async openDue(today: Day) {
      const { rows } = await pool.query<{ id: number }>('SELECT id FROM source ORDER BY id');
      for (const { id } of rows) {
        if (await isDue(pool, id, today)) {
          await inTransaction(pool, (client) => openOne(client, tasks, id, today));
        }
      }
    },
    async done(taskId, today) {
      return inTransaction(pool, async (client) => {
        const visit = await locateVisit(client, taskId);
        if (isRefused(visit)) {
          return visit;
        }
        await lockSource(client, visit.sourceId);
        if (!(await isOpen(client, taskId))) {
          return refuse('task-not-open');
        }
        await tasks.createTaskQueue(client).finish(taskId);
        await client.query('UPDATE source SET last_visit_on = $2 WHERE id = $1', [visit.sourceId, today]);
        return { status: 'done' as const };
      });
    },
    async pass(taskId, reason: SkipReason, today) {
      return inTransaction(pool, async (client) => {
        const visit = await locateVisit(client, taskId);
        if (isRefused(visit)) {
          return visit;
        }
        await lockSource(client, visit.sourceId);
        if (!(await isOpen(client, taskId))) {
          return refuse('task-not-open');
        }
        await tasks.createTaskQueue(client).skip(taskId, reason);
        if (reason !== 'tomorrow') {
          await client.query('UPDATE source SET last_passed_on = $2 WHERE id = $1', [visit.sourceId, today]);
        }
        return { status: 'passed' as const };
      });
    },
    async setCadence(sourceId, days) {
      if (!Number.isInteger(days) || days < 1 || days > 2_147_483_647) {
        return refuse('invalid-cadence');
      }
      const { rowCount } = await pool.query('UPDATE source SET cadence_days = $2 WHERE id = $1', [sourceId, days]);
      const found = rowCount === 0 ? undefined : await loadSource(pool, sourceId);
      return found === undefined ? refuse('source-not-found') : found.source;
    },
    loadSeed: (path) => loadSeedSources(pool, path),
  };
}

async function openOne(client: Queryable, tasks: Tasks, sourceId: number, today: Day): Promise<void> {
  await lockSource(client, sourceId);
  if (!(await isDue(client, sourceId, today))) {
    return;
  }
  const found = await loadSource(client, sourceId);
  if (found === undefined) {
    return;
  }
  const task = await tasks
    .createTaskQueue(client)
    .openVisit({ siteId: found.source.siteId, placeId: found.source.placeId });
  await client.query('INSERT INTO visit (task_id, source_id) VALUES ($1, $2)', [task.id, sourceId]);
}
