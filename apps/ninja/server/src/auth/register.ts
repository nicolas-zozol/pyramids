import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { createAttemptLimit } from './attempt-limit.ts';
import { loginPage } from './login-page.ts';
import { createSessions } from './session.ts';
import type { AuthMode } from './types.ts';

const sha256 = (value: string) => createHash('sha256').update(value).digest();
const sameSecret = (given: string, expected: string) => timingSafeEqual(sha256(given), sha256(expected));

const pathOf = (url: string) => {
  const query = url.indexOf('?');
  return query === -1 ? url : url.slice(0, query);
};
const isApi = (path: string) => path === '/api' || path.startsWith('/api/');

function unauthorized(reply: FastifyReply, path: string) {
  if (isApi(path)) {
    return reply.code(401).send({ error: 'unauthorized' });
  }
  return reply.code(401).type('text/html; charset=utf-8').header('cache-control', 'no-store').send(loginPage());
}

/** The onRequest filter on the root, GET /login and POST /api/login; `disabled`: no filter, every request is a `session`. */
export function registerAuth(app: FastifyInstance, auth: AuthMode): void {
  app.decorateRequest('credential', 'api-token');
  if (auth === 'disabled') {
    app.addHook('onRequest', async (request) => {
      request.credential = 'session';
    });
    return;
  }
  const now = auth.now ?? Date.now;
  const sessions = createSessions(auth.password, auth.sessionDays, now);
  const limit = createAttemptLimit(now);
  const bearer = `Bearer ${auth.apiToken}`;

  app.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    const path = pathOf(request.url);
    const read = request.method === 'GET' || request.method === 'HEAD';
    const authorization = request.headers.authorization;
    if (read && path === '/api/health') {
      return;
    }
    if (authorization !== undefined) {
      if (isApi(path) && path !== '/api/login' && sameSecret(authorization, bearer)) {
        request.credential = 'api-token';
        return;
      }
      return unauthorized(reply, path);
    }
    if ((read && path === '/login') || (request.method === 'POST' && path === '/api/login')) {
      return;
    }
    const cookie = sessions.fromHeader(request.headers.cookie);
    if (cookie !== undefined && sessions.verify(cookie)) {
      request.credential = 'session';
      return;
    }
    return unauthorized(reply, path);
  });

  app.get('/login', (_request, reply) =>
    reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(loginPage()),
  );

  app.post('/api/login', async (request, reply) => {
    const password = (request.body as { password?: unknown } | null | undefined)?.password;
    if (typeof password !== 'string') {
      return reply.code(400).send({ error: 'bad-request' });
    }
    const wait = limit.retryAfterSeconds();
    if (wait !== undefined) {
      return reply.code(429).header('retry-after', String(wait)).send({ error: 'throttled' });
    }
    if (!sameSecret(password, auth.password)) {
      limit.fail();
      return reply.code(401).send({ error: 'unauthorized' });
    }
    const cookie = `${sessions.cookieName}=${sessions.issue()}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${sessions.maxAgeSeconds}`;
    return reply.code(200).header('set-cookie', cookie).send({});
  });
}
