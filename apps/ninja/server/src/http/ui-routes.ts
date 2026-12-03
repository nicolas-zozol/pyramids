import { sep } from 'node:path';
import fastifyStatic from '@fastify/static';
import type { FastifyPluginAsync } from 'fastify';

const IMMUTABLE = 'public, max-age=31536000, immutable';

/** The built UI: `/assets/*` immutable, any other GET outside /api answers index.html. */
export const uiRoutes: FastifyPluginAsync<{ uiDirectory: string }> = async (
  app,
  { uiDirectory },
) => {
  await app.register(fastifyStatic, {
    root: uiDirectory,
    index: false,
    wildcard: false,
    serve: false,
    cacheControl: false,
    setHeaders(response, path) {
      response.setHeader(
        'Cache-Control',
        path.includes(`${sep}assets${sep}`) ? IMMUTABLE : 'no-cache',
      );
    },
  });

  app.get('/assets/*', (request, reply) =>
    reply.sendFile(`assets/${(request.params as { '*': string })['*']}`),
  );

  app.get('/*', (request, reply) => {
    if (request.url === '/api' || request.url.startsWith('/api/')) {
      return reply.code(404).send({ error: 'not-found' });
    }
    return reply.sendFile('index.html');
  });
};
