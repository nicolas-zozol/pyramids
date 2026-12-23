import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createPlaceBook } from '../places/index.ts';
import { freshPool, resetDatabase } from '../test-support/database.ts';
import { createSiteBook, finalUrlOf, SeedError, type Site } from './index.ts';
import { noRules } from '../test-support/wiring.ts';

let pool: Pool;
const servers: Server[] = [];

beforeAll(async () => {
  pool = await freshPool();
});
beforeEach(async () => {
  await resetDatabase(pool);
});
afterEach(async () => {
  await Promise.all(servers.splice(0).map((s) => new Promise((r) => s.close(r))));
});
afterAll(async () => {
  await pool.end();
});

const places = () => createPlaceBook({ db: pool, rules: noRules });
const books = (sitemapTimeoutMs = 5000) =>
  createSiteBook({ db: pool, places: places(), sitemapTimeoutMs });

async function serve(routes: Record<string, string | ((res: import('node:http').ServerResponse) => void)>) {
  const server = createServer((req, res) => {
    const route = routes[req.url ?? ''];
    if (route === undefined) {
      res.statusCode = 404;
      res.end();
    } else if (typeof route === 'function') {
      route(res);
    } else {
      res.setHeader('content-type', 'application/xml');
      res.end(route);
    }
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  servers.push(server);
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

async function seedFile(content: unknown) {
  const dir = await mkdtemp(join(tmpdir(), 'seed-'));
  const path = join(dir, 'seed.json');
  await writeFile(path, typeof content === 'string' ? content : JSON.stringify(content));
  return path;
}

const site = (over: Partial<Site> = {}): Site => ({
  id: 'robusta',
  name: 'Robusta',
  profile: 'a profile',
  sitemapUrl: 'https://robusta.example/sitemap.xml',
  utmCampaign: 'ninja',
  ...over,
});

// R-FORUMREPLY-21
describe('SiteBook.loadSeed', () => {
  it('upserts the sites (the seed wins) and creates the missing places without touching rules or counters', async () => {
    await books().loadSeed(await seedFile({ sites: [site()], places: ['forum.example/forum'] }));
    const place = (await places().list('forum'))[0];
    await places().recordRules(place.id, { linkAfterMessages: 4 });
    await places().setCounters(place.id, { messages: 3, messagesWithLink: 1 });
    await books().loadSeed(
      await seedFile({ sites: [site({ name: 'Renamed' })], places: ['forum.example/forum', 'other.example'] }),
    );
    expect((await books().list()).map((s) => s.name)).toEqual(['Renamed']);
    const view = await places().view(place.id);
    expect(view?.place.rules).toEqual({ linkAfterMessages: 4 });
    expect(view?.counters.messages).toBe(3);
    expect((await places().list('forum')).map((p) => p.key)).toEqual(['forum.example/forum', 'other.example']);
  });

  it.each([
    ['a place key with a scheme', { sites: [], places: ['https://forum.example/forum'] }, 'https://forum.example/forum'],
    ['a place key with www.', { sites: [], places: ['www.forum.example'] }, 'www.forum.example'],
    ['a place key with a final slash', { sites: [], places: ['forum.example/forum/'] }, 'forum.example/forum/'],
    ['a site without id', { sites: [{ ...site(), id: '' }], places: [] }, 'sites[0]'],
    ['a site with a bad sitemap url', { sites: [site({ sitemapUrl: 'nope' })], places: [] }, 'sitemapUrl'],
    ['a site with a missing profile', { sites: [{ id: 'x', name: 'x', sitemapUrl: 'https://a.example/s.xml', utmCampaign: 'c' }], places: [] }, 'profile'],
    ['places that is not a list', { sites: [], places: 'x' }, 'places'],
  ])('refuses %s and names the entry', async (_label, content, named) => {
    const error = await books().loadSeed(await seedFile(content)).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SeedError);
    expect((error as Error).message).toContain(named);
  });

  it('refuses an unreadable or non-JSON seed', async () => {
    expect(await books().loadSeed(await seedFile('{nope')).catch((e: unknown) => e)).toBeInstanceOf(SeedError);
    expect(await books().loadSeed('/nowhere/seed.json').catch((e: unknown) => e)).toBeInstanceOf(SeedError);
  });

  it('stores nothing when one entry is invalid', async () => {
    await books()
      .loadSeed(await seedFile({ sites: [site()], places: ['https://bad.example'] }))
      .catch(() => undefined);
    expect(await books().list()).toEqual([]);
  });
});

// R-FORUMREPLY-61
describe('SiteBook.pagesOf', () => {
  async function bookOn(sitemapPath: string, base: string) {
    const siteBook = books(300);
    await siteBook.loadSeed(await seedFile({ sites: [site({ sitemapUrl: `${base}${sitemapPath}` })], places: [] }));
    return siteBook;
  }
  const urlset = (...locs: string[]) =>
    `<?xml version="1.0"?><urlset>${locs.map((l) => `<url><loc>${l}</loc></url>`).join('')}</urlset>`;

  it('reads the <loc> of the sitemap, decoded, deduplicated', async () => {
    const base = await serve({ '/sitemap.xml': urlset('https://r.example/a', ' https://r.example/b?x=1&amp;y=2 ', 'https://r.example/a') });
    expect(await (await bookOn('/sitemap.xml', base)).pagesOf('robusta')).toEqual([
      'https://r.example/a',
      'https://r.example/b?x=1&y=2',
    ]);
  });

  it('follows one level of sitemapindex and a redirect', async () => {
    const base = await serve({
      '/index.xml': (res) => {
        res.setHeader('content-type', 'application/xml');
        res.end(`<sitemapindex><sitemap><loc>BASE/one.xml</loc></sitemap><sitemap><loc>BASE/two.xml</loc></sitemap></sitemapindex>`.replaceAll('BASE', res.req.headers.host ? `http://${res.req.headers.host}` : ''));
      },
      '/one.xml': urlset('https://r.example/1'),
      '/two.xml': (res) => {
        res.statusCode = 302;
        res.setHeader('location', '/two-real.xml');
        res.end();
      },
      '/two-real.xml': urlset('https://r.example/2'),
    });
    expect(await (await bookOn('/index.xml', base)).pagesOf('robusta')).toEqual(['https://r.example/1', 'https://r.example/2']);
  });

  it.each([
    ['a 404', {} as Record<string, string>],
    ['a body over 5 MB', { '/sitemap.xml': `<urlset>${'x'.repeat(5 * 1024 * 1024 + 10)}</urlset>` }],
  ])('throws sitemap-unreachable on %s', async (_label, routes) => {
    const base = await serve(routes);
    await expect((await bookOn('/sitemap.xml', base)).pagesOf('robusta')).rejects.toMatchObject({ code: 'sitemap-unreachable' });
  });

  it('throws sitemap-unreachable when the server is slower than the deadline', async () => {
    const base = await serve({ '/sitemap.xml': () => undefined });
    const started = Date.now();
    await expect((await bookOn('/sitemap.xml', base)).pagesOf('robusta')).rejects.toMatchObject({ code: 'sitemap-unreachable' });
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it('throws sitemap-unreachable when nothing listens, site-not-found for an unknown site', async () => {
    const siteBook = books(300);
    await siteBook.loadSeed(await seedFile({ sites: [site({ sitemapUrl: 'http://127.0.0.1:1/s.xml' })], places: [] }));
    await expect(siteBook.pagesOf('robusta')).rejects.toMatchObject({ code: 'sitemap-unreachable' });
    await expect(siteBook.pagesOf('nope')).rejects.toMatchObject({ code: 'site-not-found' });
  });
});

// R-FORUMREPLY-64
describe('finalUrl', () => {
  const place = { id: 1, key: 'forum.example/forum', platform: 'forum' as const };

  it('adds the three UTM and keeps the existing query', () => {
    const url = new URL(finalUrlOf(site(), place, 'https://r.example/page?ref=a#top'));
    expect(url.origin + url.pathname).toBe('https://r.example/page');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      ref: 'a',
      utm_source: 'forum.example/forum',
      utm_medium: 'forum',
      utm_campaign: 'ninja',
    });
  });

  it('is also the finalUrl of the SiteBook', () => {
    expect(books().finalUrl(site(), place, 'https://r.example/')).toBe(finalUrlOf(site(), place, 'https://r.example/'));
  });
});
