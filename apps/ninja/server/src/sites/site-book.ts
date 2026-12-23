import { readSeed } from './seed.ts';
import { readSitemap } from './sitemap.ts';
import { SiteError, type Site, type SiteBook, type SiteBookDeps } from './types.ts';
import type { Place } from '../places/index.ts';

interface SiteRow {
  id: string;
  name: string;
  profile: string;
  sitemap_url: string;
  utm_campaign: string;
}

const toSite = (row: SiteRow): Site => ({
  id: row.id,
  name: row.name,
  profile: row.profile,
  sitemapUrl: row.sitemap_url,
  utmCampaign: row.utm_campaign,
});

/** targetUrl with utm_source (the place key), utm_medium (the platform) and utm_campaign (the site); the existing query stays. */
export function finalUrlOf(site: Site, place: Pick<Place, 'key' | 'platform'>, targetUrl: string): string {
  const url = new URL(targetUrl);
  url.searchParams.set('utm_source', place.key);
  url.searchParams.set('utm_medium', place.platform);
  url.searchParams.set('utm_campaign', site.utmCampaign);
  return url.toString();
}

/** A SiteBook on the db it is given. */
export function createSiteBook({ db, places, sitemapTimeoutMs = 5000 }: SiteBookDeps): SiteBook {
  return {
    async loadSeed(path) {
      const seed = await readSeed(path);
      for (const site of seed.sites) {
        await db.query(
          `INSERT INTO site (id, name, profile, sitemap_url, utm_campaign) VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (id) DO UPDATE SET name = $2, profile = $3, sitemap_url = $4, utm_campaign = $5`,
          [site.id, site.name, site.profile, site.sitemapUrl, site.utmCampaign],
        );
      }
      for (const key of seed.places) {
        await places.ensure(key);
      }
    },
    async list() {
      const { rows } = await db.query<SiteRow>(
        'SELECT id, name, profile, sitemap_url, utm_campaign FROM site ORDER BY id',
      );
      return rows.map(toSite);
    },
    async pagesOf(siteId) {
      const { rows } = await db.query<SiteRow>(
        'SELECT id, name, profile, sitemap_url, utm_campaign FROM site WHERE id = $1',
        [siteId],
      );
      if (rows.length === 0) {
        throw new SiteError('site-not-found');
      }
      return readSitemap(rows[0].sitemap_url, sitemapTimeoutMs);
    },
    finalUrl: finalUrlOf,
  };
}
