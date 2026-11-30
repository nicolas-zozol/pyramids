import { describe, expect, it } from 'vitest';
import { corpus } from '../content/corpus.ts';
import { RESERVED_SEGMENTS } from './url-scheme/index.ts';
import { LOCALES, NOTES_FEED_SIZE, SITE_ORIGIN, urlScheme } from './scheme.ts';

/** The first segments a Locale must never take: the content root and the first segment of the asset root. */
function firstSegmentsTakenBy(
  contentRoot: string,
  assetUrlPrefix: string,
): string[] {
  const [assetSegment] = assetUrlPrefix
    .split('/')
    .filter((segment) => segment !== '');
  return [contentRoot, assetSegment];
}

function collidingLocales(
  locales: readonly string[],
  contentRoot: string,
  assetUrlPrefix: string,
): string[] {
  const taken = firstSegmentsTakenBy(contentRoot, assetUrlPrefix);
  return locales.filter((locale) => taken.includes(locale));
}

// R-ROOTLOCALE-04, BR-PYRAMID-1: with no Locale discriminant, a first segment
// is a Locale, the content root or the asset root, and never two of them.
describe('the first segment of a site URL', () => {
  it('names the content root and the asset root, which no Locale may take', () => {
    expect(firstSegmentsTakenBy('articles', '/article-images')).toEqual([
      'articles',
      'article-images',
    ]);
    expect(
      collidingLocales(['en', 'articles'], 'articles', '/article-images'),
    ).toEqual(['articles']);
    expect(
      collidingLocales(['en', 'article-images'], 'articles', '/article-images'),
    ).toEqual(['article-images']);
  });

  it('is never a Locale of the site that equals its content root or its asset root', () => {
    const assetUrlPrefix = corpus.assets?.urlPrefix;

    expect(assetUrlPrefix).toBe('/article-images');
    expect(
      collidingLocales(LOCALES, urlScheme.contentRoot, assetUrlPrefix ?? ''),
    ).toEqual([]);
  });
});

// R-SEOEXCELLENCE-44: the host of every canonical URL and the size of the notes feed.
describe('the SEO constants of the scheme', () => {
  it('names https://www.robusta.build as the origin of the site, with no trailing slash', () => {
    expect(SITE_ORIGIN).toBe('https://www.robusta.build');
  });

  it('lists four notes on a landing page', () => {
    expect(NOTES_FEED_SIZE).toBe(4);
  });
});

// R-LEAVELIST-22
describe('the site pages of the scheme instance', () => {
  it('are the leave page and the privacy page, in that order', () => {
    expect(urlScheme.sitePages).toEqual(['leave', 'privacy']);
  });

  it('take no segment of the content root, a Locale, a product or a discriminant', () => {
    const taken = [
      urlScheme.contentRoot,
      ...LOCALES,
      ...(urlScheme.products ?? []),
      ...RESERVED_SEGMENTS,
    ];

    for (const name of urlScheme.sitePages ?? []) {
      expect(taken).not.toContain(name);
    }
  });
});
