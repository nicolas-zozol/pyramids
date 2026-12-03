import { describe, expect, it } from 'vitest';
import { serveLanding, type PassThrough } from './serve-landing.ts';

interface Call {
  url: string;
  headers: Headers;
  method: string;
  sendConditionalRequest: boolean;
}

function origin(
  respond: (url: URL) => Response = () =>
    new Response('<html></html>', {
      status: 200,
      headers: { ETag: '"abc"', 'X-Robots-Tag': 'noindex' },
    }),
) {
  const calls: Call[] = [];
  const next: PassThrough = async (request, options) => {
    calls.push({
      url: request.url,
      headers: request.headers,
      method: request.method,
      sendConditionalRequest: options.sendConditionalRequest,
    });
    return respond(new URL(request.url));
  };
  return { calls, next };
}

const get = (path: string, headers: Record<string, string> = {}) =>
  new Request(`https://www.robusta.build${path}`, { headers });

describe('serveLanding, the cookies and the version', () => {
  it('serves the received request with the band and sets both cookies, no cookie received', async () => {
    const { calls, next } = origin();
    const response = await serveLanding(get('/fr'), next);

    expect(calls.map((call) => call.url)).toEqual([
      'https://www.robusta.build/fr',
    ]);
    expect(response.headers.getSetCookie()).toEqual([
      'rb_visits=1; Path=/; Max-Age=15552000; Secure; HttpOnly; SameSite=Lax',
      'rb_seen=1; Path=/; Max-Age=1800; Secure; HttpOnly; SameSite=Lax',
    ]);
  });

  it.each([
    ['/', '/no-hello'],
    ['/fr', '/fr/no-hello'],
    ['/es', '/es/no-hello'],
  ])(
    'serves %s without the band at %s, same host, same headers',
    async (landing, internal) => {
      const { calls, next } = origin();
      const response = await serveLanding(
        get(landing, { cookie: 'rb_visits=3', 'accept-language': 'fr' }),
        next,
      );

      expect(calls).toHaveLength(1);
      expect(calls[0].url).toBe(`https://www.robusta.build${internal}`);
      expect(calls[0].headers.get('accept-language')).toBe('fr');
      expect(calls[0].headers.get('cookie')).toBe('rb_visits=3');
      expect(response.headers.getSetCookie()).toEqual([
        'rb_visits=4; Path=/; Max-Age=15552000; Secure; HttpOnly; SameSite=Lax',
      ]);
    },
  );

  it('sets no cookie once rb_visits is 4', async () => {
    const { next } = origin();
    const response = await serveLanding(
      get('/', { cookie: 'rb_visits=4' }),
      next,
    );
    expect(response.headers.getSetCookie()).toEqual([]);
  });
});

describe('serveLanding, the conditional headers', () => {
  it('forwards them only when the response sets no cookie', async () => {
    const quiet = origin();
    await serveLanding(
      get('/', { cookie: 'rb_visits=3; rb_seen=1' }),
      quiet.next,
    );
    expect(quiet.calls[0].sendConditionalRequest).toBe(true);

    const noisy = origin();
    await serveLanding(get('/', { cookie: 'rb_visits=3' }), noisy.next);
    expect(noisy.calls[0].sendConditionalRequest).toBe(false);

    const first = origin();
    await serveLanding(get('/'), first.next);
    expect(first.calls[0].sendConditionalRequest).toBe(false);
  });
});

describe('serveLanding, the response', () => {
  it('keeps status, body and headers, adds Cache-Control, drops X-Robots-Tag', async () => {
    const { next } = origin(
      () =>
        new Response('body', {
          status: 200,
          headers: {
            ETag: '"abc"',
            'X-Robots-Tag': 'noindex',
            'Cache-Control': 'public, max-age=0, must-revalidate',
            'Content-Type': 'text/html',
          },
        }),
    );
    const response = await serveLanding(
      get('/', { cookie: 'rb_visits=3' }),
      next,
    );

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('body');
    expect(response.headers.get('etag')).toBe('"abc"');
    expect(response.headers.get('content-type')).toBe('text/html');
    expect(response.headers.get('cache-control')).toBe('private, no-cache');
    expect(response.headers.get('x-robots-tag')).toBeNull();
  });

  it('answers a 304 the same way, with no body', async () => {
    const { next } = origin(
      () => new Response(null, { status: 304, headers: { ETag: '"abc"' } }),
    );
    const response = await serveLanding(
      get('/', { cookie: 'rb_visits=4', 'if-none-match': '"abc"' }),
      next,
    );

    expect(response.status).toBe(304);
    expect(response.headers.get('cache-control')).toBe('private, no-cache');
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('sets no cookie on another status', async () => {
    const { next } = origin(() => new Response('gone', { status: 500 }));
    const response = await serveLanding(get('/'), next);

    expect(response.status).toBe(500);
    expect(response.headers.getSetCookie()).toEqual([]);
    expect(response.headers.get('cache-control')).not.toBe('private, no-cache');
  });

  it('puts the landing path back in the Location of a redirect of the internal address', async () => {
    const { next } = origin(
      (url) =>
        new Response(null, {
          status: 301,
          headers: { Location: `https://www.robusta.build${url.pathname}` },
        }),
    );
    const root = await serveLanding(get('/', { cookie: 'rb_visits=3' }), next);
    const french = await serveLanding(
      get('/fr', { cookie: 'rb_visits=3' }),
      next,
    );

    expect(root.status).toBe(301);
    expect(root.headers.get('location')).toBe('https://www.robusta.build/');
    expect(french.headers.get('location')).toBe('https://www.robusta.build/fr');
    expect(root.headers.getSetCookie()).toEqual([]);
  });

  it('leaves the Location of another redirect alone', async () => {
    const { next } = origin(
      () =>
        new Response(null, {
          status: 301,
          headers: { Location: 'https://www.robusta.build/other' },
        }),
    );
    const response = await serveLanding(get('/'), next);
    expect(response.headers.get('location')).toBe(
      'https://www.robusta.build/other',
    );
  });

  it('puts the landing path back in a relative Location', async () => {
    const { next } = origin(
      () =>
        new Response(null, {
          status: 301,
          headers: { Location: '/es/no-hello/' },
        }),
    );
    const response = await serveLanding(
      get('/es', { cookie: 'rb_visits=3' }),
      next,
    );
    expect(response.headers.get('location')).toBe('/es');
  });
});

describe('serveLanding, what passes through', () => {
  it.each([
    ['GET', '/fr/'],
    ['GET', '/es/'],
    ['GET', '/articles'],
    ['GET', '/no-hello'],
    ['GET', '/fr/no-hello'],
    ['HEAD', '/'],
    ['POST', '/'],
    ['POST', '/fr'],
  ])('%s %s is passed untouched, no Set-Cookie', async (method, path) => {
    const { calls, next } = origin();
    const response = await serveLanding(
      new Request(`https://www.robusta.build${path}`, { method }),
      next,
    );

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(`https://www.robusta.build${path}`);
    expect(calls[0].sendConditionalRequest).toBe(true);
    expect(response.headers.getSetCookie()).toEqual([]);
    expect(response.headers.get('x-robots-tag')).toBe('noindex');
  });

  it('writes nothing to the console', async () => {
    const written: unknown[] = [];
    const originals = { ...console };
    for (const key of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      console[key] = (...args: unknown[]) => void written.push(args);
    }
    try {
      const { next } = origin();
      await serveLanding(get('/', { cookie: 'rb_visits=3' }), next);
    } finally {
      Object.assign(console, originals);
    }
    expect(written).toEqual([]);
  });
});
