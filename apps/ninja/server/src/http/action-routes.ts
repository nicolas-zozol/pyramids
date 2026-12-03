import type { FastifyPluginAsync } from 'fastify';
import type { Pool } from 'pg';
import { parseNewAction, type ActionLoop } from '../actions/index.ts';
import type { Tasks } from '../tasks/index.ts';
import { replyRefusal } from './errors.ts';
import { parseCursor } from './ids.ts';
import { inTransaction } from '../db/index.ts';

interface ActionRoutesOptions {
  loop: ActionLoop;
  longPollTimeoutMs: number;
  tasks: Tasks;
  pool: Pool;
}

/** The routes of the action loop: the long-poll and the publication of an action. */
export const actionRoutes: FastifyPluginAsync<ActionRoutesOptions> = async (
  app,
  { loop, longPollTimeoutMs, tasks, pool },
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
    const action = parseNewAction(request.body);
    if (action === undefined) {
      return reply.code(400).send({ error: 'bad-request' });
    }
    try {
      if (action.type === 'task-skip') {
        await inTransaction(pool, (client) =>
          tasks.createTaskQueue(client).skip(action.taskId, action.reason),
        );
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
