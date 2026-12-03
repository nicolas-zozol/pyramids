import Fastify, { type FastifyInstance, LogController } from 'fastify';
import type { Writable } from 'node:stream';
import type { ActionLoop } from '../actions/index.ts';
import { actionRoutes } from './action-routes.ts';

export interface ServerConfig {
  loop: ActionLoop;
  longPollTimeoutMs: number;
  /** Where the JSON logs go; the standard output by default. */
  logStream?: Writable;
}

/** The server of the app, built and not listening; close() answers [] to the open long-polls. */
export function buildServer({
  loop,
  longPollTimeoutMs,
  logStream,
}: ServerConfig): FastifyInstance {
  const app = Fastify({
    logController: new LogController({ disableRequestLogging: true }),
    logger: { level: 'info', stream: logStream },
  });

  app.removeContentTypeParser('text/plain');

  // preClose: onClose runs after the HTTP server stopped, which waits for the open long-polls.
  app.addHook('preClose', async () => {
    loop.close();
  });

  app.addHook('onResponse', async (request, reply) => {
    request.log.info({
      method: request.method,
      route: request.routeOptions.url ?? 'unmatched',
      status: reply.statusCode,
      durationMs: Math.round(reply.elapsedTime),
    });
  });

  app.setNotFoundHandler((_request, reply) =>
    reply.code(404).send({ error: 'not-found' }),
  );

  app.setErrorHandler(
    (
      error: { code?: string; statusCode?: number; message?: string },
      request,
      reply,
    ) => {
      if (error.code === 'FST_ERR_CTP_INVALID_MEDIA_TYPE') {
        return reply.code(415).send({ error: 'media-type' });
      }
      if (error.statusCode === 400) {
        return reply.code(400).send({ error: 'bad-request' });
      }
      request.log.error(
        { code: error.code, message: error.message },
        'unavailable',
      );
      return reply.code(500).send({ error: 'unavailable' });
    },
  );

  app.register(actionRoutes, { loop, longPollTimeoutMs });
  return app;
}
