import { describe, expect, it } from 'vitest';
import { getExcerptText } from '../content/article-index.ts';
import { articlePage, descriptionOf } from './article-page.ts';
import { readingMinutes } from './reading-minutes.ts';

const YIELD_EN = 'the-source-of-yield-farming-profits';
const YIELD_FR =
  'provenance-des-rendements-du-yield-farming-dans-la-blockchain';

/**
 * Everything one article page renders, computed at build from the site's own
 * corpus: the yield-farming pair is the one translated article whose two sides
 * share a category.
 */
describe('articlePage', () => {
  it('carries the entry and the body of the article a locale and a slug name', async () => {
    const page = await articlePage({ locale: 'en', slug: YIELD_EN });

    expect(page.article.title).toBe('The source of Yield Farming profits');
    expect(page.article.author).toBe('Robusta Build');
    expect(page.html).toContain('<p>');
  });

  it('resolves the cover under the asset root', async () => {
    const page = await articlePage({ locale: 'en', slug: YIELD_EN });

    expect(page.coverUrl).toBe(
      '/article-images/blockchain/images/aave-small.png',
    );
  });

  it('builds the category URL in the article’s own locale', async () => {
    const english = await articlePage({ locale: 'en', slug: YIELD_EN });
    const french = await articlePage({ locale: 'fr', slug: YIELD_FR });

    expect(english.categoryUrl).toBe('/articles/c/blockchain');
    expect(french.categoryUrl).toBe('/fr/articles/c/blockchain');
  });

  it('writes the date as the article’s locale writes it, at build', async () => {
    const english = await articlePage({ locale: 'en', slug: YIELD_EN });
    const french = await articlePage({ locale: 'fr', slug: YIELD_FR });

    expect(english.writtenDate).toBe('November 30, 2021');
    expect(french.writtenDate).toBe('30 novembre 2021');
  });

  it('lists the other published version of a translated article, both ways', async () => {
    const english = await articlePage({ locale: 'en', slug: YIELD_EN });
    const french = await articlePage({ locale: 'fr', slug: YIELD_FR });

    expect(english.versions).toEqual([
      { locale: 'fr', url: `/fr/articles/c/blockchain/${YIELD_FR}` },
    ]);
    expect(french.versions).toEqual([
      { locale: 'en', url: `/articles/c/blockchain/${YIELD_EN}` },
    ]);
  });

  it('ties leaving-gmail and quitter-gmail to each other', async () => {
    const english = await articlePage({ locale: 'en', slug: 'leaving-gmail' });
    const french = await articlePage({ locale: 'fr', slug: 'quitter-gmail' });

    expect(english.versions).toEqual([
      { locale: 'fr', url: '/fr/articles/c/privacy/quitter-gmail' },
    ]);
    expect(french.versions).toEqual([
      { locale: 'en', url: '/articles/c/privacy/leaving-gmail' },
    ]);
  });

  it('lists no version for an article with no published pair', async () => {
    const page = await articlePage({
      locale: 'fr',
      slug: 'quel-langage-pour-progresser-dans-sa-carriere',
    });

    expect(page.versions).toEqual([]);
    expect(page).not.toHaveProperty('translation');
  });

  it('rejects naming the locale and the slug when no article matches', async () => {
    await expect(
      articlePage({ locale: 'en', slug: 'never-written' }),
    ).rejects.toThrow(/'en'.*'never-written'/);
  });

  // R-SEOEXCELLENCE-02, 65 and 81.
  it('carries its canonical path and its excerpt as plain text, whole, for its description', async () => {
    const page = await articlePage({ locale: 'fr', slug: 'quitter-gmail' });

    expect(page.url).toBe('/fr/articles/c/privacy/quitter-gmail');
    expect(page.description).toBe(getExcerptText(page.article));
  });

  it('writes no update date for an article declaring none', async () => {
    const page = await articlePage({ locale: 'en', slug: 'leaving-gmail' });

    expect(page).not.toHaveProperty('writtenUpdated');
  });

  it('carries two related articles at most, of its own Locale, each a card with its canonical URL', async () => {
    const page = await articlePage({ locale: 'fr', slug: YIELD_FR });

    expect(page.related.length).toBeGreaterThan(0);
    expect(page.related.length).toBeLessThanOrEqual(2);
    for (const related of page.related) {
      expect(related.url).toMatch(/^\/fr\/articles\//);
      expect(related.date.year).toMatch(/^\d{4}$/);
    }
    expect(page.related[0].url).toMatch(/^\/fr\/articles\/c\/blockchain\//);
    expect(page.related[0].category).toBe('blockchain');
  });

  it('counts its reading minutes from its text', async () => {
    const page = await articlePage({ locale: 'en', slug: YIELD_EN });

    expect(page.readingMinutes).toBeGreaterThan(1);
    expect(page.readingMinutes).toBe(readingMinutes(page.html));
  });

  it('carries the alt text of its cover, empty while the article declares none', async () => {
    const page = await articlePage({ locale: 'en', slug: YIELD_EN });

    expect(page.coverAlt).toBe(page.article.imageAlt ?? '');
  });

  it('renders its text without its summary', async () => {
    const page = await articlePage({ locale: 'en', slug: YIELD_EN });

    expect(page.html).not.toContain('is not just a Ponzi scheme');
  });
});

describe('descriptionOf', () => {
  const entry = {
    path: 'a.md',
    slug: 'a',
    locale: 'en',
    title: 'A title',
    date: '2024-03-05',
    author: 'Nina',
    tags: [],
  };

  it('is the excerpt as plain text', () => {
    expect(descriptionOf({ ...entry, excerpt: 'A *fun* lede.' })).toBe(
      'A fun lede.',
    );
  });

  it('is the title of an article with no excerpt', () => {
    expect(descriptionOf(entry)).toBe('A title');
  });
});
