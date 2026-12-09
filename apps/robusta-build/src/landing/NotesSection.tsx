import { PostCard } from '../components/PostCard.tsx';
import { SiteLink } from '../components/SiteLink.tsx';
import type { PostCardData } from '../page-data/index.ts';
import { urlScheme } from '../routing/scheme.ts';
import { buildUrl } from '../routing/url-scheme/index.ts';
import { getPageCopy } from '../seopyramids.config.ts';

export interface NotesSectionProps {
  /** The page's Locale: its page copy, its Category labels and its blog home. */
  locale: string;
  posts: PostCardData[];
}

/** The band of the canvas board HomeWork on the posts it receives, every text from the page copy of its Locale; nothing on an empty feed. */
export function NotesSection({ locale, posts }: NotesSectionProps) {
  const { notes } = getPageCopy(locale).landing;
  if (posts.length === 0) return null;

  return (
    <div className="rb-band">
      <section className="rb-wrap">
        <div className="rb-head">
          <div>
            <h2 className="rb-title">{notes.title}</h2>
            <p className="rb-eyebrow">{notes.eyebrow}</p>
          </div>
          <SiteLink
            className="rb-go"
            href={buildUrl(urlScheme, { kind: 'blog-home', locale, page: 1 })}
          >
            {notes.allLinkLabel}
          </SiteLink>
        </div>
        <ul className="rb-posts">
          {posts.map((post) => (
            <li key={post.url}>
              <PostCard post={post} locale={locale} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
