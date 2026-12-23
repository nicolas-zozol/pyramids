import { describe, expect, it } from 'vitest';
import { reloadOnUnauthorized } from './unauthorized.ts';

function setup(status: number) {
  let reloads = 0;
  const fetchFn = (async () => new Response('{}', { status })) as unknown as typeof fetch;
  return { fetchFn: reloadOnUnauthorized(fetchFn, () => (reloads += 1)), reloads: () => reloads };
}

// R-NINJADEPLOY-123
describe('reloadOnUnauthorized', () => {
  it('reloads the page on a 401 of /api and still gives the response', async () => {
    const { fetchFn, reloads } = setup(401);
    const response = await fetchFn('/api/tasks');
    expect(response.status).toBe(401);
    expect(reloads()).toBe(1);
  });

  it('reloads on a 401 asked with a Request or a URL', async () => {
    const { fetchFn, reloads } = setup(401);
    await fetchFn(new URL('http://localhost/api/actions'));
    await fetchFn(new Request('http://localhost/api/actions?after=1'));
    expect(reloads()).toBe(2);
  });

  it.each([200, 403, 404, 500])('does not reload on a %i', async (status) => {
    const { fetchFn, reloads } = setup(status);
    await fetchFn('/api/tasks');
    expect(reloads()).toBe(0);
  });

  it('does not reload on a 401 outside /api', async () => {
    const { fetchFn, reloads } = setup(401);
    await fetchFn('/assets/x.js');
    await fetchFn('/apiary');
    expect(reloads()).toBe(0);
  });
});
