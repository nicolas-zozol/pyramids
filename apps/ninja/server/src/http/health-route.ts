import type { FastifyPluginAsync } from 'fastify';
import type { Pool } from 'pg';

const HEALTH_TIMEOUT_MS = 2000;

/** GET /api/health: 200 when `SELECT 1` answers in 2 s, else 503. */
export const healthRoute: FastifyPluginAsync<{ pool: Pool }> = async (
  app,
  { pool },
) => {
  app.get('/api/health', async (_request, reply) => {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        pool.query('SELECT 1'),
        new Promise((_resolve, reject) => {
          timer = setTimeout(() => reject(new Error('timeout')), HEALTH_TIMEOUT_MS);
        }),
      ]);
      return reply.code(200).send({ status: 'ok' });
    } catch {
      return reply.code(503).send({ status: 'unavailable' });
    } finally {
      clearTimeout(timer);
    }
  });
};
