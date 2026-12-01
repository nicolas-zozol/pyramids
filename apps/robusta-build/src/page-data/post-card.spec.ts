import { describe, expect, it } from 'vitest';
import type { ArticleIndexEntry } from '../content/article-index.ts';
import { postCard } from './post-card.ts';

const article = (rest: Partial<ArticleIndexEntry> = {}): ArticleIndexEntry => ({
  path: 'web/a-fixture.md',
  slug: 'a-fixture',
  locale: 'en',
  category: 'web',
  title: 'A fixture',
  date: '2021-11-30',
  author: 'Nina',
  tags: [],
  excerpt: 'Only invest your *fun money*.',
  ...rest,
});

describe('postCard', () => {
  it('carries the title, the canonical URL, the date in three parts, the plain summary and the category slug', () => {
    expect(postCard(article())).toEqual({
      title: 'A fixture',
      url: '/articles/c/web/a-fixture',
      date: { month: 'Nov', day: '30', year: '2021' },
      summary: 'Only invest your fun money.',
      category: 'web',
    });
  });

  it('writes each part of the date as the Locale of the article writes it', () => {
    expect(postCard(article({ locale: 'fr' })).date).toEqual({
      month: 'nov.',
      day: '30',
      year: '2021',
    });
  });

  it('keeps a long summary whole, with no cut and no ellipsis', () => {
    const long = `${'word '.repeat(80)}end.`;

    const { summary } = postCard(article({ excerpt: long }));

    expect(summary).toBe(long.replace(/\s+/g, ' ').trim());
    expect(summary).not.toContain('…');
  });

  it('has no summary without an excerpt, and no category without one', () => {
    const card = postCard(article({ excerpt: undefined, category: undefined }));

    expect('summary' in card).toBe(false);
    expect('category' in card).toBe(false);
  });
});
