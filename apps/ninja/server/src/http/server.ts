import Fastify, { type FastifyInstance, LogController } from 'fastify';
import type { Writable } from 'node:stream';
import type { Pool } from 'pg';
import type { ActionLoop } from '../actions/index.ts';
import { registerAuth, type AuthMode } from '../auth/index.ts';
import type { PlaceBook } from '../places/index.ts';
import type { Reddit } from '../reddit/index.ts';
import type { SiteBook } from '../sites/index.ts';
import type { StyleExamples } from '../style-examples/index.ts';
import type { Tasks } from '../tasks/index.ts';
import { createClock, type Clock, type VisitSchedule, type VisitThreads } from '../visits/index.ts';
import { actionRoutes } from './action-routes.ts';
import { healthRoute } from './health-route.ts';
import { placeRoutes } from './place-routes.ts';
import { redditRoutes } from './reddit-routes.ts';
import { sourceRoutes } from './source-routes.ts';
import { styleRoutes } from './style-routes.ts';
import { taskRoutes } from './task-routes.ts';
import { uiRoutes } from './ui-routes.ts';

export interface ServerConfig {
  tasks: Tasks;
  visits: { schedule: VisitSchedule; threads: VisitThreads };
  /** Today in Europe/Paris; the system clock by default. */
  clock?: Clock;
  places: PlaceBook;
  reddit: Reddit;
  sites: SiteBook;
  styleExamples: StyleExamples;
  loop: ActionLoop;
  /** The filter of every request; `disabled` only in development and in specs. */
  auth: AuthMode;
  longPollTimeoutMs: number;
  /** GET /api/health asks it `SELECT 1`. */
  pool: Pool;
  /** `ui/dist` in production; absent: no UI route. */
  uiDirectory?: string;
  /** Where the JSON logs go; the standard output by default. */
  logStream?: Writable;
}

/** The server of the app, built and not listening; close() answers [] to the open long-polls. */
export function buildServer({
  tasks,
  visits,
  clock = createClock(),
  places,
  reddit,
  sites,
  styleExamples,
  loop,
  auth,
  longPollTimeoutMs,
  pool,
  uiDirectory,
  logStream,
}: ServerConfig): FastifyInstance {
  const app = Fastify({
    logController: new LogController({ disableRequestLogging: true }),
    logger: { level: 'info', stream: logStream },
  });
  registerAuth(app, auth);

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

  app.register(healthRoute, { pool });
  app.register(actionRoutes, { loop, longPollTimeoutMs, tasks, pool, visits, clock, places, reddit });
  app.register(taskRoutes, { tasks, sites, pool, visits, clock });
  app.register(placeRoutes, { places, sites });
  app.register(redditRoutes, { reddit, places });
  app.register(sourceRoutes, { schedule: visits.schedule });
  app.register(styleRoutes, { styleExamples });
  if (uiDirectory !== undefined) {
    app.register(uiRoutes, { uiDirectory });
  }
  return app;
}
