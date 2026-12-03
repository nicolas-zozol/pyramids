import type { FastifyPluginAsync } from 'fastify';
import { parseNewAction, type ActionLoop } from '../actions/index.ts';

interface ActionRoutesOptions {
  loop: ActionLoop;
  longPollTimeoutMs: number;
}

const JSONB_REJECTED_NUL = '22P05';
const DIGITS = /^\d+$/;

function parseId(raw: unknown): number | undefined {
  if (typeof raw !== 'string' || !DIGITS.test(raw)) {
    return undefined;
  }
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : undefined;
}

/** The routes of the action loop and of the results of each action. */
export const actionRoutes: FastifyPluginAsync<ActionRoutesOptions> = async (
  app,
  { loop, longPollTimeoutMs },
) => {
  app.get('/api/actions', async (request, reply) => {
    const after = parseId((request.query as Record<string, unknown>).after);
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
    return reply.code(201).send(await loop.publish(action));
  });

  app.post<{ Params: { id: string } }>(
    '/api/tasks/:id/results',
    async (request, reply) => {
      const id = parseId(request.params.id);
      let result;
      try {
        result =
          id === undefined ? undefined : await loop.addResult(id, request.body);
      } catch (error) {
        if ((error as { code?: string }).code === JSONB_REJECTED_NUL) {
          return reply.code(400).send({ error: 'bad-request' });
        }
        throw error;
      }
      if (result === undefined) {
        return reply.code(404).send({ error: 'not-found' });
      }
      return reply.code(201).send(result);
    },
  );

  app.get<{ Params: { id: string } }>(
    '/api/tasks/:id/results',
    async (request, reply) => {
      const id = parseId(request.params.id);
      const results = id === undefined ? undefined : await loop.resultsOf(id);
      if (results === undefined) {
        return reply.code(404).send({ error: 'not-found' });
      }
      return reply.code(200).send({ results });
    },
  );
};
