import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import type { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createActionLoop, createPostgresActionStore } from '../actions/index.ts';
import type { AuthMode } from '../auth/index.ts';
import { freshPool, resetDatabase } from '../test-support/database.ts';
import { wiring } from '../test-support/wiring.ts';
import { buildServer } from './index.ts';

const PASSWORD = 'correct-horse-battery-1';
const TOKEN = 'api-token-0123456789abc';
const T0 = Date.UTC(2026, 11, 4, 12, 0, 0);
const DAY = 86_400_000;
const MINUTE = 60_000;

let pool: Pool;
let clock = T0;
let queries = 0;

beforeAll(async () => {
  pool = await freshPool();
});

beforeEach(async () => {
  await resetDatabase(pool);
  clock = T0;
  queries = 0;
});

afterAll(async () => {
  await pool.end();
});

const apps: ReturnType<typeof buildServer>[] = [];
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

/** The pool, counting every query or connection taken through it. */
function spied(): Pool {
  return new Proxy(pool, {
    get(target, property) {
      const value = Reflect.get(target, property, target) as unknown;
      if ((property === 'query' || property === 'connect') && typeof value === 'function') {
        return (...args: unknown[]) => {
          queries += 1;
          return (value as (...a: unknown[]) => unknown).apply(target, args);
        };
      }
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

async function uiDirectory() {
  const dir = await mkdtemp(join(tmpdir(), 'ui-auth-'));
  await mkdir(join(dir, 'assets'));
  await writeFile(join(dir, 'index.html'), '<html>the-ui</html>');
  await writeFile(join(dir, 'assets', 'x.js'), 'console.log(1)');
  return dir;
}

async function setup(
  auth: AuthMode = { password: PASSWORD, apiToken: TOKEN, sessionDays: 7, now: () => clock },
  logs: string[] = [],
  password = PASSWORD,
  withUi = true,
) {
  const mode = auth === 'disabled' ? auth : { ...auth, password };
  const spy = spied();
  const app = buildServer({
    ...wiring(spy),
    auth: mode,
    loop: createActionLoop(createPostgresActionStore(spy)),
    longPollTimeoutMs: 50,
    pool: spy,
    uiDirectory: withUi ? await uiDirectory() : undefined,
    logStream: new Writable({
      write(chunk, _encoding, done) {
        logs.push(String(chunk));
        done();
      },
    }),
  });
  apps.push(app);
  await app.ready();
  queries = 0;
  return app;
}

type App = Awaited<ReturnType<typeof setup>>;

const login = (app: App, body: unknown = { password: PASSWORD }, headers: Record<string, string> = {}) =>
  app.inject({ method: 'POST', url: '/api/login', payload: body as object, headers });

async function sessionCookie(app: App): Promise<string> {
  const response = await login(app);
  expect(response.statusCode).toBe(200);
  const header = String(response.headers['set-cookie']);
  return header.split(';')[0]!;
}

const bearer = (token = TOKEN) => ({ authorization: `Bearer ${token}` });

// R-NINJADEPLOY-82, 105
describe('the routes that need no identifier', () => {
  it('GET /api/health answers 200 to anyone, even with a bad Authorization', async () => {
    const app = await setup();
    expect((await app.inject({ url: '/api/health' })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/health', headers: bearer('nope') })).statusCode).toBe(200);
  });

  it('GET /login answers the login page, in HTML, never cached', async () => {
    const app = await setup();
    const response = await app.inject({ url: '/login' });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toContain('/api/login');
    expect(response.body).not.toContain('/assets/');
    expect(response.body).toContain('<style>');
    expect(response.body).toContain('<script>');
  });

  it('GET /login refuses an Authorization header with 401', async () => {
    const app = await setup();
    expect((await app.inject({ url: '/login', headers: bearer() })).statusCode).toBe(401);
  });
});

// R-NINJADEPLOY-81, 83, 84, 85, 142
describe('the filter, by route family and by identifier', () => {
  const families: [string, { method: 'GET' | 'POST'; url: string; payload?: object }, 'json' | 'html'][] = [
    ['the long-poll', { method: 'GET', url: '/api/actions?after=0' }, 'json'],
    ['an api route', { method: 'GET', url: '/api/tasks' }, 'json'],
    ['an unknown api route', { method: 'GET', url: '/api/nope' }, 'json'],
    ['the action post', { method: 'POST', url: '/api/actions', payload: { type: 'open-url', url: 'https://a.example' } }, 'json'],
    ['the UI root', { method: 'GET', url: '/' }, 'html'],
    ['a UI page', { method: 'GET', url: '/forums' }, 'html'],
    ['a UI asset', { method: 'GET', url: '/assets/x.js' }, 'html'],
  ];

  it.each(families)('%s: 401 with no identifier, and no SQL leaves', async (_name, request, kind) => {
    const app = await setup();
    const response = await app.inject(request);
    expect(response.statusCode).toBe(401);
    if (kind === 'json') {
      expect(response.json()).toEqual({ error: 'unauthorized' });
    } else {
      expect(response.headers['content-type']).toContain('text/html');
      expect(response.body).toContain('/api/login');
    }
    expect(queries).toBe(0);
  });

  it.each(families)('%s: 401 with a forged cookie, and no SQL leaves', async (_name, request) => {
    const app = await setup();
    const forged = await app.inject({ ...request, headers: { cookie: `ninja_session=${Math.floor(T0 / 1000) + 99999}.AAAA` } });
    expect(forged.statusCode).toBe(401);
    const garbage = await app.inject({ ...request, headers: { cookie: 'ninja_session=garbage; other=1' } });
    expect(garbage.statusCode).toBe(401);
    expect(queries).toBe(0);
  });

  it.each(families)('%s: 401 with a wrong Bearer, even beside a valid cookie', async (_name, request) => {
    const app = await setup();
    const cookie = await sessionCookie(app);
    queries = 0;
    const response = await app.inject({ ...request, headers: { ...bearer('wrong-token-wrong-token'), cookie } });
    expect(response.statusCode).toBe(401);
    expect(queries).toBe(0);
  });

  it.each(families)('%s: 401 once the session expired', async (_name, request) => {
    const app = await setup();
    const cookie = await sessionCookie(app);
    clock += 7 * DAY + 1000;
    expect((await app.inject({ ...request, headers: { cookie } })).statusCode).toBe(401);
  });

  it('a session opens every route, the UI and its assets included', async () => {
    const app = await setup();
    const cookie = await sessionCookie(app);
    const headers = { cookie };
    expect((await app.inject({ url: '/api/actions?after=0', headers })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/tasks', headers })).statusCode).toBe(200);
    expect((await app.inject({ url: '/', headers })).body).toContain('the-ui');
    expect((await app.inject({ url: '/forums', headers })).body).toContain('the-ui');
    expect((await app.inject({ url: '/assets/x.js', headers })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/nope', headers })).statusCode).toBe(404);
  });

  it('a session cookie among others is read', async () => {
    const app = await setup();
    const cookie = await sessionCookie(app);
    const response = await app.inject({ url: '/api/tasks', headers: { cookie: `a=1; ${cookie}; b=2` } });
    expect(response.statusCode).toBe(200);
  });

  it('the Bearer opens /api/* and nothing else', async () => {
    const app = await setup();
    const headers = bearer();
    expect((await app.inject({ url: '/api/actions?after=0', headers })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/tasks', headers })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/nope', headers })).statusCode).toBe(404);
    for (const url of ['/', '/forums', '/login', '/assets/x.js']) {
      expect((await app.inject({ url, headers })).statusCode, url).toBe(401);
    }
    expect((await login(app, { password: PASSWORD }, headers)).statusCode).toBe(401);
  });

  it('a Bearer of another scheme or with a trailing space is refused', async () => {
    const app = await setup();
    for (const authorization of [`Basic ${TOKEN}`, `bearer ${TOKEN}`, `Bearer ${TOKEN} `, TOKEN, '']) {
      const response = await app.inject({ url: '/api/tasks', headers: { authorization } });
      expect(response.statusCode, authorization).toBe(401);
    }
  });
});

// R-NINJADEPLOY-121
describe('the origin of the actions', () => {
  const open = { type: 'open-url', url: 'https://a.example' };

  it('is the Bearer for Claude Code and the session for Nicolas, read back by the long-poll', async () => {
    const app = await setup();
    const cookie = await sessionCookie(app);
    const fromApi = await app.inject({ method: 'POST', url: '/api/actions', payload: open, headers: bearer() });
    const fromSession = await app.inject({ method: 'POST', url: '/api/actions', payload: open, headers: { cookie } });
    expect(fromApi.statusCode).toBe(201);
    expect(fromApi.json()).toMatchObject({ origin: 'api-token' });
    expect(fromSession.json()).toMatchObject({ origin: 'session' });
    const list = await app.inject({ url: '/api/actions?after=0', headers: bearer() });
    expect(list.json().actions.map((a: { origin: string }) => a.origin)).toEqual(['api-token', 'session']);
  });

  it('never comes from the body', async () => {
    const app = await setup();
    const cookie = await sessionCookie(app);
    const response = await app.inject({
      method: 'POST',
      url: '/api/actions',
      payload: { ...open, origin: 'api-token' },
      headers: { cookie },
    });
    expect(response.json()).toMatchObject({ origin: 'session' });
  });

  it('is the session when the auth is disabled', async () => {
    const app = await setup('disabled');
    const response = await app.inject({ method: 'POST', url: '/api/actions', payload: open });
    expect(response.json()).toMatchObject({ origin: 'session' });
  });
});

// R-NINJADEPLOY-101, 102, 103
describe('POST /api/login', () => {
  it('answers 200 and a signed cookie with its attributes', async () => {
    const app = await setup();
    const response = await login(app);
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({});
    const cookie = String(response.headers['set-cookie']);
    const expiresAt = Math.floor((T0 + 7 * DAY) / 1000);
    expect(cookie).toMatch(new RegExp(`^ninja_session=${expiresAt}\\.[A-Za-z0-9_-]{43}; `));
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain(`Max-Age=${7 * 86400}`);
  });

  it('answers 401 to a wrong password, with no cookie', async () => {
    const app = await setup();
    const response = await login(app, { password: 'wrong' });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'unauthorized' });
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  it('refuses an Authorization header, even with the right password', async () => {
    const app = await setup();
    const response = await login(app, { password: PASSWORD }, { authorization: 'Bearer x' });
    expect(response.statusCode).toBe(401);
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  it.each([
    ['no body', undefined],
    ['a non string password', { password: 12 }],
    ['no password', {}],
    ['an array', ['x']],
  ])('answers 400 to %s', async (_name, body) => {
    const app = await setup();
    const response = await app.inject({ method: 'POST', url: '/api/login', ...(body === undefined ? {} : { payload: body as object }) });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: 'bad-request' });
  });

  it('answers 400 to a body that is not JSON', async () => {
    const app = await setup();
    const response = await app.inject({
      method: 'POST',
      url: '/api/login',
      payload: '{"password"',
      headers: { 'content-type': 'application/json' },
    });
    expect(response.statusCode).toBe(400);
  });

  it('runs no SQL', async () => {
    const app = await setup();
    await login(app);
    await login(app, { password: 'wrong' });
    expect(queries).toBe(0);
  });

  it('counts the session days of the settings', async () => {
    const app = await setup({ password: PASSWORD, apiToken: TOKEN, sessionDays: 30, now: () => clock });
    expect(String((await login(app)).headers['set-cookie'])).toContain(`Max-Age=${30 * 86400}`);
  });
});

// R-NINJADEPLOY-101
describe('the session cookie', () => {
  it('is valid until its expiry, then refused', async () => {
    const app = await setup();
    const cookie = await sessionCookie(app);
    clock += 7 * DAY - 2000;
    expect((await app.inject({ url: '/api/tasks', headers: { cookie } })).statusCode).toBe(200);
    clock += 3000;
    expect((await app.inject({ url: '/api/tasks', headers: { cookie } })).statusCode).toBe(401);
  });

  it('is refused by a server restarted with another password, and the login page answers', async () => {
    const first = await setup();
    const cookie = await sessionCookie(first);
    const second = await setup(undefined, [], 'another-password-entirely');
    const response = await second.inject({ url: '/forums', headers: { cookie } });
    expect(response.statusCode).toBe(401);
    expect(response.body).toContain('/api/login');
  });

  it('is refused when its expiry is stretched, the signature staying', async () => {
    const app = await setup();
    const cookie = await sessionCookie(app);
    const [, signature] = cookie.replace('ninja_session=', '').split('.');
    const stretched = `ninja_session=${Math.floor(T0 / 1000) + 365 * 86400}.${signature}`;
    expect((await app.inject({ url: '/api/tasks', headers: { cookie: stretched } })).statusCode).toBe(401);
  });
});

// R-NINJADEPLOY-104
describe('the limit of wrong passwords', () => {
  async function failTimes(app: App, times: number) {
    for (let i = 0; i < times; i += 1) {
      expect((await login(app, { password: `wrong-${i}` })).statusCode).toBe(401);
    }
  }

  it('answers 429 to the right password after the tenth wrong one, then 200 15 minutes later', async () => {
    const app = await setup();
    await failTimes(app, 10);
    const blocked = await login(app);
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json()).toEqual({ error: 'throttled' });
    expect(blocked.headers['retry-after']).toBe(String(15 * 60));
    expect((await login(app, { password: 'wrong' })).statusCode).toBe(429);
    clock += 15 * MINUTE - 1000;
    expect((await login(app)).statusCode).toBe(429);
    clock += 2000;
    expect((await login(app)).statusCode).toBe(200);
  });

  it('does not verify nor count the passwords sent during the block', async () => {
    const app = await setup();
    await failTimes(app, 10);
    clock += 5 * MINUTE;
    for (let i = 0; i < 20; i += 1) await login(app, { password: 'wrong' });
    clock += 10 * MINUTE + 1000;
    expect((await login(app)).statusCode).toBe(200);
  });

  it('lets nine wrong passwords, then the right one, through', async () => {
    const app = await setup();
    await failTimes(app, 9);
    expect((await login(app)).statusCode).toBe(200);
  });

  it('forgets a wrong password after the 15 minutes of the window', async () => {
    const app = await setup();
    await failTimes(app, 9);
    clock += 15 * MINUTE + 1000;
    await failTimes(app, 9);
    expect((await login(app)).statusCode).toBe(200);
  });

  it('does not count a 400', async () => {
    const app = await setup();
    for (let i = 0; i < 20; i += 1) {
      expect((await login(app, { password: 12 })).statusCode).toBe(400);
    }
    expect((await login(app)).statusCode).toBe(200);
  });

  it('leaves an open session and the Bearer alone', async () => {
    const app = await setup();
    const cookie = await sessionCookie(app);
    await failTimes(app, 10);
    expect((await app.inject({ url: '/api/tasks', headers: { cookie } })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/tasks', headers: bearer() })).statusCode).toBe(200);
  });
});

// R-NINJADEPLOY-106
describe('the logs', () => {
  it('hold neither the cookie, nor the Authorization, nor the password sent', async () => {
    const logs: string[] = [];
    const app = await setup(undefined, logs);
    const cookie = await sessionCookie(app);
    await login(app, { password: 'typed-wrong-password' });
    await app.inject({ url: '/api/tasks', headers: { cookie, authorization: `Bearer ${TOKEN}` } });
    await app.inject({ url: '/api/tasks', headers: bearer() });
    await app.close();
    const seen = logs.join('\n');
    expect(seen).not.toContain(PASSWORD);
    expect(seen).not.toContain('typed-wrong-password');
    expect(seen).not.toContain(TOKEN);
    expect(seen).not.toContain(cookie.replace('ninja_session=', ''));
    expect(seen.toLowerCase()).not.toContain('authorization');
  });
});

// R-NINJADEPLOY-62, 65
describe('the auth disabled', () => {
  it('has neither filter nor login routes', async () => {
    const app = await setup('disabled', [], PASSWORD, false);
    expect((await app.inject({ url: '/api/tasks' })).statusCode).toBe(200);
    expect((await app.inject({ url: '/login' })).statusCode).toBe(404);
    expect((await login(app)).statusCode).toBe(404);
  });
});
