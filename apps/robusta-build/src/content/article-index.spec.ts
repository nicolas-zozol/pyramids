import { describe, expect, it } from 'vitest';
import type { ArticleIndexEntry } from './article-index.ts';
import {
  getArticleIndex,
  getCorpusAdvice,
  getExcerptText,
} from './article-index.ts';

const entry = (excerpt?: string): ArticleIndexEntry => ({
  path: 'web/fixture.md',
  slug: 'fixture',
  locale: 'en',
  title: 'A fixture',
  date: '2024-03-05',
  author: 'Nina',
  tags: [],
  ...(excerpt === undefined ? {} : { excerpt }),
});

// R-SEOEXCELLENCE-02: an article's description is its excerpt, whole, in plain text.
describe('getExcerptText', () => {
  it('drops the emphasis, link and code marks of the excerpt and keeps their text', () => {
    expect(
      getExcerptText(
        entry(
          'Leaving **Gmail** is _easy_ with [a good host](https://example.com) and `imap`.',
        ),
      ),
    ).toBe('Leaving Gmail is easy with a good host and imap.');
  });

  it('keeps the excerpt whole, its lines and paragraphs joined by one space', () => {
    expect(
      getExcerptText(
        entry('A first line\na second line.\n\nA second paragraph.'),
      ),
    ).toBe('A first line a second line. A second paragraph.');
  });

  it('leaves a plain excerpt as written', () => {
    expect(getExcerptText(entry('GMail was a revolution in 2004.'))).toBe(
      'GMail was a revolution in 2004.',
    );
  });

  it('is undefined for an article with no excerpt', () => {
    expect(getExcerptText(entry())).toBeUndefined();
  });

  it('gives every article of the corpus a description of its own, with no markdown mark left', async () => {
    const texts = (await getArticleIndex()).map(
      (article) => getExcerptText(article) ?? '',
    );

    expect(new Set(texts).size).toBe(texts.length);
    for (const text of texts) {
      expect(text).not.toMatch(/\*\*|\]\(|^#|`/);
      expect(text.length).toBeGreaterThan(0);
    }
  });
});

// R-ARTICLECOVER-05: the corpus as it stands.
describe('getCorpusAdvice', () => {
  it('lists three long summaries and seventeen small images of the corpus, no missing summary nor image', async () => {
    const advice = await getCorpusAdvice();
    const count = (code: string) =>
      advice.filter((item) => item.code === code).length;

    expect(
      advice
        .flatMap((item) => (item.code === 'long-summary' ? [item.length] : []))
        .sort((a, b) => b - a),
    ).toEqual([200, 197, 166]);
    expect(count('small-image')).toBe(17);
    expect(count('missing-summary')).toBe(0);
    expect(count('missing-image')).toBe(0);
  });
});
