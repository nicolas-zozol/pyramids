import { Writable } from 'node:stream';
import { Pool } from 'pg';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import { freshPool, TEST_DATABASE_URL } from '../test-support/database.ts';
import { buildServer } from './index.ts';

const ORIGIN = 'https://www.robusta.build';
const OTHER = 'https://robusta.build';

let pool: Pool;
let logs: string[];

beforeAll(async () => {
  pool = await freshPool();
});

afterAll(async () => {
  await pool.end();
});

beforeEach(async () => {
  logs = [];
  await pool.query('TRUNCATE waitlist_entry, waitlist_quarantine');
});

function server(overrides: { pool?: Pool } = {}) {
  const logStream = new Writable({
    write(chunk, _encoding, done) {
      logs.push(String(chunk));
      done();
    },
  });
  return buildServer({
    pool: overrides.pool ?? pool,
    corsOrigins: [ORIGIN, OTHER],
    logStream,
  });
}

const post = (
  app: ReturnType<typeof server>,
  payload: unknown,
  headers: Record<string, string> = {},
) =>
  app.inject({
    method: 'POST',
    url: '/waitlists/rooftop',
    headers: { 'content-type': 'application/json', origin: ORIGIN, ...headers },
    payload: typeof payload === 'string' ? payload : JSON.stringify(payload),
  });

const entries = async () =>
  (await pool.query('SELECT email, leave_token FROM waitlist_entry')).rows;
const quarantine = async () =>
  (await pool.query('SELECT email, website FROM waitlist_quarantine')).rows;

// AC-JOINLIST-1, AC-JOINLIST-2: a submission and a quarantined one get the same answer.
describe('POST /waitlists/rooftop', () => {
  it('registers a valid address and answers 200 joined', async () => {
    const app = server();
    const response = await post(app, { email: 'ada@example.com', website: '' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'joined' });
    expect((await entries()).map((row) => row.email)).toEqual([
      'ada@example.com',
    ]);
  });

  it('answers a decoy exactly as a success, headers included, and quarantines it', async () => {
    const app = server();
    const success = await post(app, { email: 'ada@example.com', website: '' });
    await pool.query('TRUNCATE waitlist_entry');

    for (const body of [
      { email: 'bot@example.com', website: 'spam' },
      { email: 'not-an-address', website: 'spam' },
      { email: 'bot@example.com' },
      { email: 'bot@example.com', website: null },
      { email: 'bot@example.com', website: 5 },
    ]) {
      const response = await post(app, body);
      expect(response.statusCode).toBe(success.statusCode);
      expect(response.body).toBe(success.body);
      const {
        date: _a,
        'x-request-id': _b,
        ...left
      } = response.headers as Record<string, unknown>;
      const {
        date: _c,
        'x-request-id': _d,
        ...right
      } = success.headers as Record<string, unknown>;
      expect({ ...left, 'content-length': undefined }).toEqual({
        ...right,
        'content-length': undefined,
      });
      expect(response.headers['content-length']).toBe(
        success.headers['content-length'],
      );
    }
    expect(await entries()).toEqual([]);
    expect(await quarantine()).toHaveLength(5);
  });

  it('answers 422 wrong-address for an invalid address with an empty decoy', async () => {
    const app = server();

    for (const email of ['', '   ', 'name.example.com']) {
      const response = await post(app, { email, website: '' });
      expect(response.statusCode).toBe(422);
      expect(response.json()).toEqual({ error: 'wrong-address' });
    }
    expect(await entries()).toEqual([]);
  });

  it('keeps one row and one token for Ada@Example.com then "ada@example.com "', async () => {
    const app = server();
    await post(app, { email: 'Ada@Example.com', website: '' });
    const [first] = await entries();

    await post(app, { email: 'ada@example.com ', website: '' });

    expect(await entries()).toEqual([first]);
  });

  it('treats a call without Origin as a direct call', async () => {
    const app = server();
    const response = await app.inject({
      method: 'POST',
      url: '/waitlists/rooftop',
      headers: { 'content-type': 'application/json' },
      payload: JSON.stringify({ email: 'ada@example.com', website: '' }),
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  // R-JOINLIST-22
  it('answers 413 for a body over 4 KiB, before reading it', async () => {
    const app = server();
    const response = await post(app, {
      email: 'a@example.com',
      website: 'x'.repeat(5000),
    });

    expect(response.statusCode).toBe(413);
    expect(response.json()).toEqual({ error: 'too-large' });
    expect(await quarantine()).toEqual([]);
  });

  it('answers 415 for another content type', async () => {
    const app = server();
    const response = await post(app, 'email=a@example.com', {
      'content-type': 'application/x-www-form-urlencoded',
    });

    expect(response.statusCode).toBe(415);
    expect(response.json()).toEqual({ error: 'media-type' });
  });

  it.each([
    ['unreadable', '{"email":'],
    ['an array', '[]'],
    ['null', 'null'],
    ['a string', '"x"'],
    ['an empty body', ''],
  ])('answers 400 bad-request for %s', async (_name, payload) => {
    const app = server();
    const response = await post(app, payload);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: 'bad-request' });
  });

  it('answers 500 unavailable and writes nothing when the database cannot be reached', async () => {
    const broken = new Pool({
      connectionString: TEST_DATABASE_URL.replace(':5442', ':1'),
    });
    const app = server({ pool: broken });

    for (const body of [
      { email: 'ada@example.com', website: '' },
      { email: 'ada@example.com', website: 'bot' },
    ]) {
      const response = await post(app, body);
      expect(response.statusCode).toBe(500);
      expect(response.json()).toEqual({ error: 'unavailable' });
    }
    await broken.end();
    expect(await entries()).toEqual([]);
    expect(await quarantine()).toEqual([]);
  });
});

// R-JOINLIST-06, AC-JOINLIST-8
describe('DELETE /waitlists/rooftop/{token}', () => {
  const del = (app: ReturnType<typeof server>, token: string) =>
    app.inject({
      method: 'DELETE',
      url: `/waitlists/rooftop/${token}`,
      headers: { origin: ORIGIN },
    });

  it('removes the entry and answers the same for a known, used and unknown token', async () => {
    const app = server();
    await post(app, { email: 'ada@example.com', website: '' });
    const [{ leave_token }] = await entries();

    const known = await del(app, leave_token);
    const used = await del(app, leave_token);
    const unknown = await del(app, 'never-issued');

    for (const response of [known, used, unknown]) {
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ status: 'left' });
    }
    expect(await entries()).toEqual([]);
  });

  it('has no route that takes an address', async () => {
    const app = server();
    await post(app, { email: 'ada@example.com', website: '' });

    const response = await app.inject({
      method: 'DELETE',
      url: '/waitlists/rooftop/ada@example.com',
      headers: { origin: ORIGIN },
    });

    expect(response.statusCode).toBe(200);
    expect(await entries()).toHaveLength(1);
    expect(
      (await app.inject({ method: 'DELETE', url: '/waitlists/rooftop' }))
        .statusCode,
    ).toBe(404);
  });
});

// R-LEAVELIST-01, R-LEAVELIST-03, R-LEAVELIST-04, AC-LEAVELIST-2, AC-LEAVELIST-3
describe('POST /waitlists/rooftop/leave', () => {
  const leave = (
    app: ReturnType<typeof server>,
    payload: unknown,
    headers: Record<string, string> = {},
  ) =>
    app.inject({
      method: 'POST',
      url: '/waitlists/rooftop/leave',
      headers: {
        'content-type': 'application/json',
        origin: ORIGIN,
        ...headers,
      },
      payload: typeof payload === 'string' ? payload : JSON.stringify(payload),
    });

  const comparable = (response: Awaited<ReturnType<typeof leave>>) => {
    const {
      date: _a,
      'x-request-id': _b,
      ...rest
    } = response.headers as Record<string, unknown>;
    return { status: response.statusCode, body: response.body, headers: rest };
  };

  it('removes the address, whatever its case and spaces, and answers 200 left', async () => {
    const app = server();
    await post(app, { email: 'Ann@Example.com', website: '' });
    await post(app, { email: 'bob@example.com', website: '' });

    const response = await leave(app, { email: '  ann@example.com ' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'left' });
    expect((await entries()).map((row) => row.email)).toEqual([
      'bob@example.com',
    ]);
  });

  it('answers a removed, unknown, already removed and quarantine-only address the same, headers included', async () => {
    const app = server();
    await post(app, { email: 'ann@example.com', website: '' });
    await post(app, { email: 'only@example.com', website: 'bot' });
    const removed = await leave(app, { email: 'ann@example.com' });
    const again = await leave(app, { email: 'ann@example.com' });
    const unknown = await leave(app, { email: 'nobody@example.com' });
    const quarantined = await leave(app, { email: 'only@example.com' });

    for (const response of [again, unknown, quarantined]) {
      expect(comparable(response)).toEqual(comparable(removed));
    }
    expect(removed.statusCode).toBe(200);
    expect(await quarantine()).toHaveLength(1);
  });

  it('ignores the decoy: a filled website retires the address and quarantines nothing', async () => {
    const app = server();
    await post(app, { email: 'ann@example.com', website: '' });

    const response = await leave(app, {
      email: 'ann@example.com',
      website: 'spam',
    });

    expect(response.statusCode).toBe(200);
    expect(await entries()).toEqual([]);
    expect(await quarantine()).toEqual([]);
  });

  it.each([
    ['empty', { email: '' }],
    ['malformed', { email: 'name.example.com' }],
    ['absent', {}],
    ['not a string', { email: 12 }],
  ])(
    'answers 422 wrong-address for an address %s and removes nothing',
    async (_name, body) => {
      const app = server();
      await post(app, { email: 'ann@example.com', website: '' });

      const response = await leave(app, body);

      expect(response.statusCode).toBe(422);
      expect(response.json()).toEqual({ error: 'wrong-address' });
      expect(await entries()).toHaveLength(1);
    },
  );

  it.each([
    ['unreadable', '{"email":'],
    ['an array', '[]'],
    ['null', 'null'],
    ['an empty body', ''],
  ])('answers 400 bad-request for %s', async (_name, payload) => {
    const response = await leave(server(), payload);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: 'bad-request' });
  });

  it('answers 413, 415 and 403 like the join route', async () => {
    const app = server();
    await post(app, { email: 'ann@example.com', website: '' });

    const large = await leave(app, {
      email: 'ann@example.com',
      pad: 'x'.repeat(5000),
    });
    const media = await leave(app, 'email=ann@example.com', {
      'content-type': 'application/x-www-form-urlencoded',
    });
    const origin = await leave(
      app,
      { email: 'ann@example.com' },
      { origin: 'https://evil.example' },
    );

    expect(large.statusCode).toBe(413);
    expect(media.statusCode).toBe(415);
    expect(origin.statusCode).toBe(403);
    expect(origin.headers['access-control-allow-origin']).toBeUndefined();
    expect(await entries()).toHaveLength(1);
  });

  it('answers 500 unavailable when the database cannot be reached', async () => {
    const broken = new Pool({
      connectionString: TEST_DATABASE_URL.replace(':5442', ':1'),
    });
    const response = await leave(server({ pool: broken }), {
      email: 'ann@example.com',
    });
    await broken.end();

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ error: 'unavailable' });
  });

  it('sets no cookie, and keeps the address out of the logs under the route pattern', async () => {
    const app = server();
    await post(app, { email: 'ann.secret@example.com', website: '' });

    const answers = [
      await leave(app, { email: 'ann.secret@example.com' }),
      await leave(app, { email: 'wrong address' }),
    ];

    for (const response of answers) {
      expect(response.headers['set-cookie']).toBeUndefined();
    }
    const text = logs.join('');
    expect(text).not.toMatch(/ann\.secret@example\.com|wrong address/);
    const lines = logs.map((line) => JSON.parse(line));
    expect(
      lines.find((line) => line.route === '/waitlists/rooftop/leave'),
    ).toMatchObject({ method: 'POST', status: 200 });
  });

  it('leaves the token route as it was: the old token answers 200 left and removes nothing', async () => {
    const app = server();
    await post(app, { email: 'ann@example.com', website: '' });
    const [{ leave_token }] = await entries();
    await leave(app, { email: 'ann@example.com' });
    await post(app, { email: 'bob@example.com', website: '' });

    const response = await app.inject({
      method: 'DELETE',
      url: `/waitlists/rooftop/${leave_token}`,
      headers: { origin: ORIGIN },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'left' });
    expect(await entries()).toHaveLength(1);
  });
});

// R-JOINLIST-21, R-JOINLIST-23
describe('CORS', () => {
  it('answers 403 origin before reading the body, preflight included', async () => {
    const app = server();
    const direct = await post(
      app,
      { email: 'a@example.com', website: '' },
      { origin: 'https://evil.example' },
    );
    const preflight = await app.inject({
      method: 'OPTIONS',
      url: '/waitlists/rooftop',
      headers: {
        origin: 'https://evil.example',
        'access-control-request-method': 'POST',
      },
    });
    const unreadable = await post(app, '{"email":', {
      origin: 'https://evil.example',
    });

    for (const response of [direct, preflight, unreadable]) {
      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({ error: 'origin' });
      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    }
    expect(await entries()).toEqual([]);
  });

  it('refuses the origin of a look-alike and the literal null', async () => {
    const app = server();

    for (const origin of [
      'http://www.robusta.build',
      'https://www.robusta.build.evil.example',
      'null',
      'https://www.robusta.build/',
    ]) {
      expect(
        (await post(app, { email: 'a@example.com', website: '' }, { origin }))
          .statusCode,
        origin,
      ).toBe(403);
    }
  });

  it('echoes the exact origin, never *, with Vary and no credentials', async () => {
    const app = server();
    const response = await post(
      app,
      { email: 'ada@example.com', website: '' },
      { origin: OTHER },
    );

    expect(response.headers['access-control-allow-origin']).toBe(OTHER);
    expect(response.headers.vary).toMatch(/Origin/);
    expect(
      response.headers['access-control-allow-credentials'],
    ).toBeUndefined();
  });

  it('answers the preflight 204 for an origin of the list', async () => {
    const app = server();
    const response = await app.inject({
      method: 'OPTIONS',
      url: '/waitlists/rooftop',
      headers: {
        origin: ORIGIN,
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type',
      },
    });

    expect(response.statusCode).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(ORIGIN);
    expect(response.headers['access-control-allow-methods']).toBe(
      'POST, DELETE',
    );
    expect(response.headers['access-control-allow-headers']).toBe(
      'Content-Type',
    );
    expect(response.headers['access-control-max-age']).toBe('600');
    expect(
      response.headers['access-control-allow-credentials'],
    ).toBeUndefined();
  });

  it('sets no cookie on any answer', async () => {
    const app = server();
    const answers = [
      await post(app, { email: 'ada@example.com', website: '' }),
      await post(app, { email: 'x', website: '' }),
      await post(app, '{', {}),
      await post(app, {}, { origin: 'https://evil.example' }),
      await app.inject({ method: 'DELETE', url: '/waitlists/rooftop/abc' }),
      await app.inject({ method: 'GET', url: '/nothing-here' }),
    ];

    for (const response of answers) {
      expect(response.headers['set-cookie']).toBeUndefined();
    }
  });
});

// R-JOINLIST-24, AC-JOINLIST-2
describe('logs', () => {
  afterEach(() => undefined);

  it('carry method, route pattern, status and duration, never an address, a token, a body or the raw URL', async () => {
    const app = server();
    await post(app, { email: 'secret.person@example.com', website: '' });
    await post(app, { email: 'bot.person@example.com', website: 'bot-text' });
    await post(app, { email: 'wrong address', website: '' });
    const [{ leave_token }] = await entries();
    await app.inject({
      method: 'DELETE',
      url: `/waitlists/rooftop/${leave_token}`,
    });
    await app.inject({ method: 'GET', url: '/probe/person@example.com' });

    const text = logs.join('');
    expect(text).not.toMatch(/person@example\.com|bot-text|wrong address/);
    expect(text).not.toContain(leave_token);
    expect(text).not.toContain('/probe/');
    const lines = logs.map((line) => JSON.parse(line));
    const deletion = lines.find((line) => line.method === 'DELETE');
    expect(deletion).toMatchObject({
      method: 'DELETE',
      route: '/waitlists/rooftop/:token',
      status: 200,
    });
    expect(typeof deletion.durationMs).toBe('number');
  });

  it('never carry the detail of a Postgres error', async () => {
    const failing = {
      query: () => {
        throw Object.assign(new Error('duplicate key'), {
          code: '23505',
          detail: 'Key (email)=(leaky@example.com) already exists.',
        });
      },
    } as unknown as Pool;
    const app = server({ pool: failing });

    const response = await post(app, {
      email: 'leaky@example.com',
      website: '',
    });

    expect(response.statusCode).toBe(500);
    expect(logs.join('')).not.toContain('leaky@example.com');
  });
});
