import type { FastifyPluginAsync } from 'fastify';
import type { Pool } from 'pg';
import type { SiteBook } from '../sites/index.ts';
import { parseTaskResult, TaskError, type Tasks } from '../tasks/index.ts';
import { replyRefusal } from './errors.ts';
import { parseId } from './ids.ts';
import { inTransaction } from '../db/index.ts';

interface TaskRoutesOptions {
  tasks: Tasks;
  sites: SiteBook;
  pool: Pool;
}

const notFound = { error: 'task-not-found' };

/** The routes of the reply tasks: creation, queue, view, results, target pages, copy of the draft. */
export const taskRoutes: FastifyPluginAsync<TaskRoutesOptions> = async (
  app,
  { tasks, sites, pool },
) => {
  const queue = () => tasks.createTaskQueue(pool);

  app.post('/api/tasks', async (request, reply) => {
    const body = (typeof request.body === 'object' && request.body !== null ? request.body : {}) as Record<string, unknown>;
    const input = {
      threadUrl: String(body.threadUrl ?? ''),
      siteId: String(body.siteId ?? ''),
      placeKey: String(body.placeKey ?? ''),
    };
    try {
      const view = await inTransaction(pool, (client) => tasks.createTaskQueue(client).create(input));
      return reply.code(201).send(view);
    } catch (error) {
      if (error instanceof TaskError && error.code === 'task-exists' && error.details.taskId === undefined) {
        const [existing] = (await queue().byThread(input.threadUrl)).filter((task) => task.state !== 'skipped');
        return replyRefusal(reply, new TaskError('task-exists', { taskId: existing?.id }));
      }
      return replyRefusal(reply, error);
    }
  });

  app.get('/api/tasks', async (request, reply) => {
    const state = (request.query as Record<string, unknown>).state;
    if (state === undefined) {
      return reply.code(200).send({ tasks: await queue().open() });
    }
    if (state !== 'published' && state !== 'skipped') {
      return reply.code(400).send({ error: 'bad-request' });
    }
    return reply.code(200).send({ tasks: await queue().withState(state) });
  });

  app.get<{ Params: { id: string } }>('/api/tasks/:id', async (request, reply) => {
    const id = parseId(request.params.id);
    const view = id === undefined ? undefined : await queue().view(id);
    return view === undefined ? reply.code(404).send(notFound) : reply.code(200).send(view);
  });

  app.post<{ Params: { id: string } }>('/api/tasks/:id/results', async (request, reply) => {
    const parsed = parseTaskResult(request.body);
    if (parsed === undefined) {
      return reply.code(400).send({ error: 'invalid-result' });
    }
    const id = parseId(request.params.id);
    if (id === undefined) {
      return reply.code(404).send(notFound);
    }
    try {
      const { result } = parsed;
      if (result.kind === 'draft' && result.targetUrl !== undefined) {
        const view = await queue().view(id);
        if (view?.task.state === 'open' && view.place.verdict.allowed) {
          const pages = await sites.pagesOf(view.site.id);
          if (!pages.includes(result.targetUrl)) {
            return reply.code(422).send({ error: 'target-not-in-sitemap' });
          }
        }
      }
      return reply.code(201).send(await tasks.results.deposit(id, parsed.actionId, result));
    } catch (error) {
      return replyRefusal(reply, error);
    }
  });

  app.get<{ Params: { id: string } }>('/api/tasks/:id/results', async (request, reply) => {
    const id = parseId(request.params.id);
    const results = id === undefined ? undefined : await tasks.results.results(id);
    return results === undefined ? reply.code(404).send(notFound) : reply.code(200).send({ results });
  });

  app.get<{ Params: { id: string } }>('/api/tasks/:id/target-pages', async (request, reply) => {
    const id = parseId(request.params.id);
    const view = id === undefined ? undefined : await queue().view(id);
    if (view === undefined) {
      return reply.code(404).send(notFound);
    }
    if (!view.place.verdict.allowed) {
      return reply.code(409).send({ error: 'link-forbidden' });
    }
    try {
      const urls = await sites.pagesOf(view.site.id);
      const pages = urls.map((url) => ({ url, finalUrl: sites.finalUrl(view.site, view.place.place, url) }));
      return reply.code(200).send({ pages });
    } catch (error) {
      return replyRefusal(reply, error, { 'sitemap-unreachable': 502 });
    }
  });

  app.post<{ Params: { id: string } }>('/api/tasks/:id/draft/copied', async (request, reply) => {
    const id = parseId(request.params.id);
    if (id === undefined) {
      return reply.code(404).send(notFound);
    }
    try {
      await tasks.results.markDraftCopied(id);
      return reply.code(204).send();
    } catch (error) {
      return replyRefusal(reply, error);
    }
  });
};
