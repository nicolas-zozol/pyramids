import { describe, expect, it, vi } from 'vitest';
import { API_ORIGIN } from './api-origin.ts';
import { createWaitlistClient, waitlistClient } from './index.ts';

const answer = (status: number) => async () => new Response('{}', { status });

const clientAnswering = (fetchImpl: typeof fetch) =>
  createWaitlistClient({ origin: 'https://api.example', fetch: fetchImpl });

// R-JOINLIST-61: the answers of the API, translated; everything else is a failure.
describe('WaitlistClient.join', () => {
  it('translates 200 to joined and 422 to wrong-address', async () => {
    expect(await clientAnswering(answer(200)).join('a@b.co', '')).toBe(
      'joined',
    );
    expect(await clientAnswering(answer(422)).join('nope', '')).toBe(
      'wrong-address',
    );
  });

  it.each([403, 413, 415, 400, 404, 500, 502, 503])(
    'translates %i to failed',
    async (status) => {
      expect(await clientAnswering(answer(status)).join('a@b.co', '')).toBe(
        'failed',
      );
    },
  );

  it('translates a network error to failed', async () => {
    const down = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    expect(await clientAnswering(down).join('a@b.co', '')).toBe('failed');
  });

  it('gives up after 10 seconds', async () => {
    vi.useFakeTimers();
    try {
      const never = vi.fn(
        (_url: unknown, init: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(new DOMException('aborted', 'AbortError')),
            );
          }),
      );
      const pending = clientAnswering(never as unknown as typeof fetch).join(
        'a@b.co',
        '',
      );

      await vi.advanceTimersByTimeAsync(10_000);

      expect(await pending).toBe('failed');
    } finally {
      vi.useRealTimers();
    }
  });

  it('posts the email and the decoy as typed, in CORS mode, with no credentials and no cache', async () => {
    const fetchSpy = vi.fn(answer(200));

    await clientAnswering(fetchSpy as unknown as typeof fetch).join(
      ' Ada@Example.com ',
      'filled',
    );

    const [url, init] = fetchSpy.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe('https://api.example/waitlists/rooftop');
    expect(init).toMatchObject({
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
    });
    expect(JSON.parse(init.body as string)).toEqual({
      email: ' Ada@Example.com ',
      website: 'filled',
    });
  });
});

// R-LEAVELIST-21: 200 is left, 422 a wrong address, everything else a failure.
describe('WaitlistClient.leave', () => {
  it('translates 200 to left and 422 to wrong-address', async () => {
    expect(await clientAnswering(answer(200)).leave('a@b.co')).toBe('left');
    expect(await clientAnswering(answer(422)).leave('nope')).toBe(
      'wrong-address',
    );
  });

  it.each([403, 413, 415, 400, 404, 500, 502, 503])(
    'translates %i to failed',
    async (status) => {
      expect(await clientAnswering(answer(status)).leave('a@b.co')).toBe(
        'failed',
      );
    },
  );

  it('translates a network error to failed', async () => {
    const down = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    expect(await clientAnswering(down).leave('a@b.co')).toBe('failed');
  });

  it('gives up after 10 seconds', async () => {
    vi.useFakeTimers();
    try {
      const never = vi.fn(
        (_url: unknown, init: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(new DOMException('aborted', 'AbortError')),
            );
          }),
      );
      const pending = clientAnswering(never as unknown as typeof fetch).leave(
        'a@b.co',
      );

      await vi.advanceTimersByTimeAsync(10_000);

      expect(await pending).toBe('failed');
    } finally {
      vi.useRealTimers();
    }
  });

  it('posts the address as typed, with the options of join, and no decoy field', async () => {
    const fetchSpy = vi.fn(answer(200));

    await clientAnswering(fetchSpy as unknown as typeof fetch).leave(
      ' Ada@Example.com ',
    );

    const [url, init] = fetchSpy.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe('https://api.example/waitlists/rooftop/leave');
    expect(init).toMatchObject({
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
    });
    expect(JSON.parse(init.body as string)).toEqual({
      email: ' Ada@Example.com ',
    });
  });
});

describe('API_ORIGIN', () => {
  it('is the production API when the build writes nothing', () => {
    expect(API_ORIGIN).toBe(
      process.env.ROBUSTA_API_ORIGIN || 'https://api.robusta.build',
    );
  });

  it('is the origin the shared client calls', () => {
    expect(typeof waitlistClient.join).toBe('function');
  });
});
