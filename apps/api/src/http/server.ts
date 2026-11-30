import Fastify, {
  type FastifyInstance,
  type FastifyServerOptions,
  LogController,
} from 'fastify';
import type { Writable } from 'node:stream';
import type { Pool } from 'pg';
import { waitlistRoutes } from './waitlist-routes.ts';

export interface ServerConfig {
  pool: Pool;
  /** The exact origins allowed to call; the origin received is echoed, never `*`. */
  corsOrigins: string[];
  /** Where the JSON logs go; the standard output by default. */
  logStream?: Writable;
}

const BODY_LIMIT_BYTES = 4096;

/** The server of the app, built and not listening; each group of routes registers apart. */
export function buildServer({
  pool,
  corsOrigins,
  logStream,
}: ServerConfig): FastifyInstance {
  const allowed = new Set(corsOrigins);
  const options: FastifyServerOptions = {
    bodyLimit: BODY_LIMIT_BYTES,
    logController: new LogController({ disableRequestLogging: true }),
    logger: {
      level: 'info',
      stream: logStream,
    },
  };
  const app = Fastify(options);

  app.addHook('onRequest', async (request, reply) => {
    reply.header('Vary', 'Origin');
    const origin = request.headers.origin;
    if (origin === undefined) {
      return;
    }
    if (!allowed.has(origin)) {
      return reply.code(403).send({ error: 'origin' });
    }
    reply.header('Access-Control-Allow-Origin', origin);
    if (request.method === 'OPTIONS') {
      return reply
        .header('Access-Control-Allow-Methods', 'POST, DELETE')
        .header('Access-Control-Allow-Headers', 'Content-Type')
        .header('Access-Control-Max-Age', '600')
        .code(204)
        .send();
    }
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
      switch (error.code) {
        case 'FST_ERR_CTP_BODY_TOO_LARGE':
          return reply.code(413).send({ error: 'too-large' });
        case 'FST_ERR_CTP_INVALID_MEDIA_TYPE':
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

  app.register(waitlistRoutes, { pool });
  return app;
}
