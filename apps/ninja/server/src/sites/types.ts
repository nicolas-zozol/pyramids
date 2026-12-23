import type { Queryable } from '../db/index.ts';
import type { Place, PlaceBook } from '../places/index.ts';

export interface Site {
  id: string;
  name: string;
  profile: string;
  sitemapUrl: string;
  utmCampaign: string;
}

export interface SiteBook {
  /** Upserts the seed sites, creates the missing seed places by PlaceBook.ensure; throws SeedError naming the bad entry. */
  loadSeed(path: string): Promise<void>;
  list(): Promise<Site[]>;
  /** The <loc> URLs of the published sitemap, fetched now; throws sitemap-unreachable. */
  pagesOf(siteId: string): Promise<string[]>;
  /** targetUrl with the UTM of the site and the place. */
  finalUrl(site: Site, place: Place, targetUrl: string): string;
}

export interface SiteBookDeps {
  db: Queryable;
  places: PlaceBook;
  /** The deadline of a whole sitemap read; 5000 by default. */
  sitemapTimeoutMs?: number;
}

/** A refusal of the site book; `code` is the code of the HTTP answer. */
export class SiteError extends Error {
  code: 'site-not-found' | 'sitemap-unreachable';

  constructor(code: 'site-not-found' | 'sitemap-unreachable') {
    super(code);
    this.code = code;
  }
}

/** An invalid seed; the message names the entry, never more. */
export class SeedError extends Error {}
