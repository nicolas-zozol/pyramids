import { describe, expect, it } from 'vitest';
import { ApiError, createApi } from './api.ts';

function fake(status: number, body: unknown) {
  const calls: { path: string; init?: RequestInit }[] = [];
  const fetchFn = (async (path: string, init?: RequestInit) => {
    calls.push({ path, init });
    return new Response(status === 204 ? null : JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { api: createApi(fetchFn), calls };
}

describe('createApi', () => {
  it('reads the queue, the sites and the forum places', async () => {
    const { api, calls } = fake(200, { tasks: [{ id: 1 }], sites: [{ id: 's' }], places: [{ id: 2 }] });
    expect(await api.queue()).toEqual([{ id: 1 }]);
    expect(await api.sites()).toEqual([{ id: 's' }]);
    expect(await api.places()).toEqual([{ id: 2 }]);
    expect(calls.map((c) => c.path)).toEqual(['/api/tasks', '/api/sites', '/api/places?platform=forum']);
  });

  it('posts the action of a task and gives back its id', async () => {
    const { api, calls } = fake(201, { id: 42 });
    expect(await api.act({ type: 'task-open', taskId: 7 })).toBe(42);
    expect(calls[0].path).toBe('/api/actions');
    expect(calls[0].init?.method).toBe('POST');
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({ type: 'task-open', taskId: 7 });
  });

  it('posts a skip as a task-skip action with its reason', async () => {
    const { api, calls } = fake(201, { id: 1 });
    await api.skip(3, 'tomorrow');
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({ type: 'task-skip', taskId: 3, reason: 'tomorrow' });
  });

  it('marks the draft copied without body, on a 204', async () => {
    const { api, calls } = fake(204, undefined);
    await api.markCopied(5);
    expect(calls[0]).toMatchObject({ path: '/api/tasks/5/draft/copied', init: { method: 'POST' } });
    expect(calls[0].init?.body).toBeUndefined();
  });

  it('patches the counters of a place', async () => {
    const { api, calls } = fake(200, { counters: {} });
    await api.setCounters(9, { messages: 2, messagesWithLink: 1 });
    expect(calls[0]).toMatchObject({ path: '/api/places/9/counters', init: { method: 'PATCH' } });
  });

  it('throws an ApiError with the code and the task id of the refusal', async () => {
    const { api } = fake(409, { error: 'task-exists', taskId: 12 });
    const error = await api.createTask({ threadUrl: 'u', siteId: 's', placeKey: 'k' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'task-exists', taskId: 12 });
  });

  it('posts the visit actions and patches the cadence', async () => {
    const { api, calls } = fake(201, { id: 1, cadenceDays: 3 });
    await api.threadAdd(7, 11);
    await api.threadIgnore(7, 12);
    await api.visitDone(7);
    await api.openUrl('https://forum.example/t/1');
    expect(calls.map((c) => JSON.parse(String(c.init?.body)))).toEqual([
      { type: 'thread-add', taskId: 7, threadId: 11 },
      { type: 'thread-ignore', taskId: 7, threadId: 12 },
      { type: 'visit-done', taskId: 7 },
      { type: 'open-url', url: 'https://forum.example/t/1' },
    ]);
    expect(await api.setCadence(4, 3)).toEqual({ id: 1, cadenceDays: 3 });
    expect(calls[4]).toMatchObject({ path: '/api/sources/4', init: { method: 'PATCH' } });
    expect(JSON.parse(String(calls[4].init?.body))).toEqual({ cadenceDays: 3 });
  });
});

// R-REDDITRATIO-26, 45
describe('createApi for reddit', () => {
  it('reads the places of the platform asked', async () => {
    const { api, calls } = fake(200, { places: [] });
    await api.places('reddit');
    expect(calls[0].path).toBe('/api/places?platform=reddit');
  });

  it('keeps the resume day of a paused place on the error', async () => {
    const { api } = fake(409, { error: 'place-paused', until: '2026-12-18' });
    await expect(api.createTask({ threadUrl: 'x', siteId: 's', placeKey: 'k' })).rejects.toMatchObject({
      code: 'place-paused',
      until: '2026-12-18',
    });
  });
});
