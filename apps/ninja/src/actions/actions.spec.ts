import { describe, expect, it } from 'vitest';
import {
  createActionLoop,
  createMemoryActionStore,
  parseNewAction,
} from './index.ts';

function newLoop() {
  return createActionLoop(createMemoryActionStore());
}
const open = (url: string) => ({ type: 'open-url' as const, url });

// R-ACTIONLOOP-01
describe('parseNewAction', () => {
  it('accepts http and https urls and ignores extra fields', () => {
    expect(
      parseNewAction({ type: 'open-url', url: 'https://example.com/a', x: 1 }),
    ).toEqual({ type: 'open-url', url: 'https://example.com/a' });
    expect(parseNewAction(open('http://example.com'))).toBeDefined();
  });

  it.each([
    null,
    'text',
    [],
    {},
    { type: 'nope', url: 'https://a.com' },
    { type: 'open-url' },
    { type: 'open-url', url: 12 },
    { type: 'open-url', url: '/relative' },
    { type: 'open-url', url: 'javascript:alert(1)' },
    { type: 'open-url', url: 'file:///etc/passwd' },
  ])('refuses %j', (body) => {
    expect(parseNewAction(body)).toBeUndefined();
  });
});

// R-ACTIONLOOP-02
describe('memory store', () => {
  it('numbers from 1, strictly increasing, with an ISO UTC createdAt', async () => {
    const store = createMemoryActionStore();
    const a = await store.add(open('https://a.com'));
    const b = await store.add(open('https://b.com'));
    expect([a.id, b.id]).toEqual([1, 2]);
    expect(a.createdAt).toBe(new Date(a.createdAt).toISOString());
  });

  it('lists after an id, in order', async () => {
    const store = createMemoryActionStore();
    await store.add(open('https://a.com'));
    await store.add(open('https://b.com'));
    await store.add(open('https://c.com'));
    expect((await store.listAfter(1)).map((a) => a.id)).toEqual([2, 3]);
    expect(await store.listAfter(3)).toEqual([]);
  });

  it('keeps results in order, undefined for an unknown action', async () => {
    const store = createMemoryActionStore();
    const a = await store.add(open('https://a.com'));
    await store.addResult(a.id, { n: 1 });
    await store.addResult(a.id, 'two');
    expect((await store.resultsOf(a.id))?.map((r) => r.body)).toEqual([
      { n: 1 },
      'two',
    ]);
    expect(await store.resultsOf(99)).toBeUndefined();
    expect(await store.addResult(99, 1)).toBeUndefined();
  });

  it('gives [] for an action without result', async () => {
    const store = createMemoryActionStore();
    const a = await store.add(open('https://a.com'));
    expect(await store.resultsOf(a.id)).toEqual([]);
  });
});

// R-ACTIONLOOP-22..26
describe('action loop', () => {
  it('answers at once when actions exist past after', async () => {
    const loop = newLoop();
    await loop.publish(open('https://a.com'));
    const got = await loop.waitAfter(0, 1000, new AbortController().signal);
    expect(got.map((a) => a.id)).toEqual([1]);
    expect(loop.pendingWaits()).toBe(0);
  });

  it('wakes every open wait with the actions past its own after', async () => {
    const store = createMemoryActionStore();
    const loop = createActionLoop(store);
    await loop.publish(open('https://a.com'));
    const signal = new AbortController().signal;
    const wait1 = loop.waitAfter(1, 1000, signal);
    const wait2 = loop.waitAfter(2, 1000, signal);
    await Promise.resolve();
    expect(loop.pendingWaits()).toBe(2);
    await store.add(open('https://b.com'));
    await loop.publish(open('https://c.com'));
    expect((await wait1).map((a) => a.id)).toEqual([2, 3]);
    expect((await wait2).map((a) => a.id)).toEqual([3]);
    expect(loop.pendingWaits()).toBe(0);
  });

  it('gives two concurrent publications distinct ids, in order', async () => {
    const loop = newLoop();
    const wait = loop.waitAfter(0, 1000, new AbortController().signal);
    await Promise.all([
      loop.publish(open('https://a.com')),
      loop.publish(open('https://b.com')),
    ]);
    const first = await wait;
    const later = await loop.waitAfter(0, 1000, new AbortController().signal);
    expect(later.map((a) => a.id)).toEqual([1, 2]);
    expect(first[0]?.id).toBe(1);
  });

  it('times out with []', async () => {
    const loop = newLoop();
    const got = await loop.waitAfter(0, 20, new AbortController().signal);
    expect(got).toEqual([]);
    expect(loop.pendingWaits()).toBe(0);
  });

  it('is not woken by an id at or below after', async () => {
    const loop = newLoop();
    const wait = loop.waitAfter(5, 30, new AbortController().signal);
    await loop.publish(open('https://a.com'));
    expect(await wait).toEqual([]);
  });

  it('releases the wait on abort, and the next client gets the action', async () => {
    const loop = newLoop();
    const controller = new AbortController();
    const wait = loop.waitAfter(0, 5000, controller.signal);
    await Promise.resolve();
    controller.abort();
    expect(await wait).toEqual([]);
    expect(loop.pendingWaits()).toBe(0);
    await loop.publish(open('https://a.com'));
    const next = await loop.waitAfter(0, 1000, new AbortController().signal);
    expect(next).toHaveLength(1);
  });

  it('answers [] to every open wait on close', async () => {
    const loop = newLoop();
    const wait = loop.waitAfter(0, 5000, new AbortController().signal);
    await Promise.resolve();
    loop.close();
    expect(await wait).toEqual([]);
    expect(loop.pendingWaits()).toBe(0);
  });
});
