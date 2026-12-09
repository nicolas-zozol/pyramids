import type { PostCardData } from '../page-data/index.ts';
import { getCategoryLabel, getCategoryTone } from '../seopyramids.config.ts';
import { SiteLink } from './SiteLink.tsx';

export interface PostCardProps {
  post: PostCardData;
  /** The Locale of the card: it names the Category. */
  locale: string;
}

/** The card of an article, the same on every page that shows one: the whole card a link, its date, its title, its summary when it has one, then the tag of its Category in the tone of the canvas. */
export function PostCard({ post, locale }: PostCardProps) {
  const { title, url, date, summary, category } = post;
  const tone = category === undefined ? undefined : getCategoryTone(category);

  return (
    <SiteLink className="sk-box rb-post" href={url}>
      <span className="rb-post-date">
        <span>{date.month}</span>
        <strong>{date.day}</strong>
        <span>{date.year}</span>
      </span>
      <span className="rb-post-title">{title}</span>
      {summary !== undefined && <span className="rb-post-say">{summary}</span>}
      {category !== undefined && (
        <span
          className={tone === undefined ? 'sk-tag' : `sk-tag sk-tag--${tone}`}
        >
          {getCategoryLabel(locale, category)}
        </span>
      )}
    </SiteLink>
  );
}
