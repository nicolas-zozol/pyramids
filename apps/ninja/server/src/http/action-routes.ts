import type { FastifyPluginAsync } from 'fastify';
import type { Pool } from 'pg';
import { parseNewAction, type ActionLoop } from '../actions/index.ts';
import type { PlaceBook } from '../places/index.ts';
import type { Reddit } from '../reddit/index.ts';
import type { Tasks } from '../tasks/index.ts';
import { replyRefusal } from './errors.ts';
import { parseCursor } from './ids.ts';
import { inTransaction } from '../db/index.ts';
import type { Clock, Refused, VisitSchedule, VisitThreads } from '../visits/index.ts';
import { isRefused, refusal } from './refusal.ts';

interface ActionRoutesOptions {
  loop: ActionLoop;
  longPollTimeoutMs: number;
  tasks: Tasks;
  pool: Pool;
  visits: { schedule: VisitSchedule; threads: VisitThreads };
  clock: Clock;
  places: PlaceBook;
  reddit: Reddit;
}

/** The routes of the action loop: the long-poll and the publication of an action. */
export const actionRoutes: FastifyPluginAsync<ActionRoutesOptions> = async (
  app,
  { loop, longPollTimeoutMs, tasks, pool, visits, clock, places, reddit },
) => {
  app.get('/api/actions', async (request, reply) => {
    const after = parseCursor((request.query as Record<string, unknown>).after);
    if (after === undefined) {
      return reply.code(400).send({ error: 'bad-request' });
    }
    const controller = new AbortController();
    // request.raw closes as soon as the request is read: only an unfinished reply is a disconnect.
    reply.raw.on('close', () => {
      if (!reply.raw.writableFinished) {
        controller.abort();
      }
    });
    const actions = await loop.waitAfter(
      after,
      longPollTimeoutMs,
      controller.signal,
    );
    return reply.code(200).send({ actions });
  });

  app.post('/api/actions', async (request, reply) => {
    const body = parseNewAction(request.body);
    if (body === undefined) {
      const invalid = (request.body as { type?: unknown } | null)?.type === 'moderation-removal';
      return reply.code(400).send({ error: invalid ? 'invalid-action' : 'bad-request' });
    }
    const action = { ...body, origin: request.credential };
    try {
      if (action.type === 'moderation-removal') {
        const view = await places.view(action.placeId);
        if (view === undefined) {
          return reply.code(404).send({ error: 'place-not-found' });
        }
        await reddit.pauses.report(view.place, action);
        return reply.code(201).send(await loop.publish(action));
      }
      if (action.type === 'task-skip') {
        const view = await tasks.createTaskQueue(pool).view(action.taskId);
        if (view === undefined) {
          return reply.code(404).send({ error: 'task-not-found' });
        }
        if (view.task.type === 'visit') {
          const passed = await visits.schedule.pass(action.taskId, action.reason, clock.today());
          if (isRefused(passed)) {
            return replyRefusal(reply, refusal(passed));
          }
        } else {
          await inTransaction(pool, (client) =>
            tasks.createTaskQueue(client).skip(action.taskId, action.reason),
          );
        }
      } else if (action.type === 'thread-add' || action.type === 'thread-ignore' || action.type === 'visit-done') {
        const outcome: { status: string } | Refused =
          action.type === 'thread-add'
            ? await visits.threads.add(action.taskId, action.threadId)
            : action.type === 'thread-ignore'
              ? await visits.threads.ignore(action.taskId, action.threadId)
              : await visits.schedule.done(action.taskId, clock.today());
        if (isRefused(outcome)) {
          return replyRefusal(reply, refusal(outcome));
        }
      } else if (action.type !== 'open-url') {
        const view = await tasks.createTaskQueue(pool).view(action.taskId);
        if (view === undefined) {
          return reply.code(404).send({ error: 'task-not-found' });
        }
        if (action.type === 'published' && view.reply.draft === undefined) {
          return reply.code(409).send({ error: 'no-draft' });
        }
      }
    } catch (error) {
      return replyRefusal(reply, error);
    }
    return reply.code(201).send(await loop.publish(action));
  });
};
