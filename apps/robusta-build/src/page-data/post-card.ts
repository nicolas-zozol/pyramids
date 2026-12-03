import {
  getExcerptText,
  type ArticleIndexEntry,
} from '../content/article-index.ts';
import { articleUrl } from './article-url.ts';
import type { PostCardData, PostDate } from './types.ts';

/** The card of an article, shared by the home feed, the rolls and the related articles: its summary is the whole excerpt as plain text. */
export function postCard(article: ArticleIndexEntry): PostCardData {
  const summary = getExcerptText(article);
  return {
    title: article.title,
    url: articleUrl(article),
    date: postDate(article.date, article.locale),
    ...(summary === undefined ? {} : { summary }),
    ...(article.category === undefined ? {} : { category: article.category }),
  };
}

/** The month, the day and the year, each written as that locale writes it on its own. */
function postDate(date: string, locale: string): PostDate {
  // Formatted in UTC from the calendar date: the build machine's zone would move it by one.
  const day = new Date(`${date}T00:00:00Z`);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(
      day,
    );
  return {
    month: part({ month: 'short' }),
    day: part({ day: 'numeric' }),
    year: part({ year: 'numeric' }),
  };
}
