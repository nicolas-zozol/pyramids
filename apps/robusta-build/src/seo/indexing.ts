import type { ArticleIndexEntry } from '../content/article-index.ts';
import { articlesListedBy } from '../routing/listed-articles.ts';
import type { PageUrl } from '../routing/url-scheme/index.ts';

/** The go-live switch: true on a production build run by Netlify only, fixed at build time. */
export const INDEXING_OPEN: boolean =
  process.env.NETLIFY === 'true' && process.env.CONTEXT === 'production';

/** 'index, follow' only when indexable and indexing is open, 'noindex, nofollow' otherwise. */
export function robotsOf(indexable: boolean, open = INDEXING_OPEN): string {
  return indexable && open ? 'index, follow' : 'noindex, nofollow';
}

/** Landing, product and article pages, and the privacy page of the site, never its leave page; a roll page when it lists an article; never a tag page. */
export function isIndexable(
  page: PageUrl,
  articles: readonly ArticleIndexEntry[],
): boolean {
  switch (page.kind) {
    case 'landing':
    case 'product':
    case 'article':
      return true;
    case 'site-page':
      return page.name === 'privacy';
    case 'tag':
      return false;
    case 'blog-home':
    case 'category':
      return articlesListedBy(page, articles).length > 0;
  }
}
