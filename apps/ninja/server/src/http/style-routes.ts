import type { FastifyPluginAsync } from 'fastify';
import type { StyleExamples } from '../style-examples/index.ts';
import { replyRefusal } from './errors.ts';
import { parseId } from './ids.ts';

interface StyleRoutesOptions {
  styleExamples: StyleExamples;
}

/** The routes of the style examples: keep a published version, read the latest ones. */
export const styleRoutes: FastifyPluginAsync<StyleRoutesOptions> = async (app, { styleExamples }) => {
  app.post('/api/style-examples', async (request, reply) => {
    const { taskId } = (typeof request.body === 'object' && request.body !== null ? request.body : {}) as Record<string, unknown>;
    const id = parseId(typeof taskId === 'number' ? String(taskId) : undefined);
    if (id === undefined) {
      return reply.code(400).send({ error: 'bad-request' });
    }
    try {
      const { example, created } = await styleExamples.keep(id);
      return reply.code(created ? 201 : 200).send(example);
    } catch (error) {
      return replyRefusal(reply, error);
    }
  });

  app.get('/api/style-examples', async (request, reply) => {
    const { platform } = request.query as Record<string, unknown>;
    if (platform !== 'forum' && platform !== 'reddit') {
      return reply.code(400).send({ error: 'invalid-platform' });
    }
    return reply.code(200).send({ examples: await styleExamples.latest(platform) });
  });
};
