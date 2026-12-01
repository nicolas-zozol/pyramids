import { getArticleIndex } from '../content/article-index.ts';
import { postCard } from './post-card.ts';
import type { NotesFeedRequest, PostCardData } from './types.ts';

/** The newest published articles of one locale as cards, newest first. */
export async function notesFeed({
  locale,
  limit,
}: NotesFeedRequest): Promise<PostCardData[]> {
  const articles = await getArticleIndex();

  // Selection ignores `featured`: the index is newest first, so the slice is the selection.
  return articles
    .filter((article) => article.locale === locale)
    .slice(0, limit)
    .map(postCard);
}
