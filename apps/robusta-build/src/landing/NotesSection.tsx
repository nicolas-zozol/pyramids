import type { NotePost } from '@robusta/pyramids-design-system';
import { SiteLink } from '../components/SiteLink.tsx';
import { urlScheme } from '../routing/scheme.ts';
import { buildUrl } from '../routing/url-scheme/index.ts';
import { getCategoryLabel, getPageCopy } from '../seopyramids.config.ts';

export interface NotesSectionProps {
  /** The page's Locale: its page copy, its Category labels and its blog home. */
  locale: string;
  posts: NotePost[];
}

/** The band of the canvas board HomeWork on the posts it receives, every text from the page copy of its Locale; nothing on an empty feed. */
export function NotesSection({ locale, posts }: NotesSectionProps) {
  const { notes } = getPageCopy(locale).landing;
  if (posts.length === 0) return null;
  const labelled = posts.map((post) => ({
    post,
    label:
      post.tag === undefined || post.tag === ''
        ? undefined
        : getCategoryLabel(locale, post.tag),
  }));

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
          {labelled.map(({ post, label }) => (
            <li key={post.href ?? post.title}>
              <NoteCard post={post} label={label} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** One note, the whole card a link to it: its date, its title, its summary, then the label of its Category. */
function NoteCard({ post, label }: { post: NotePost; label?: string }) {
  const { title, href, tagTone, date, dateParts, summary } = post;
  const tone =
    tagTone === undefined || tagTone === 'default' ? '' : ` sk-tag--${tagTone}`;

  return (
    <SiteLink className="sk-box rb-post" href={href ?? '#'}>
      <span className="rb-post-date">
        {dateParts === undefined ? (
          date
        ) : (
          <>
            <span>{dateParts.month}</span>
            <strong>{dateParts.day}</strong>
            <span>{dateParts.year}</span>
          </>
        )}
      </span>
      <span className="rb-post-title">{title}</span>
      {summary !== undefined && summary !== '' && (
        <span className="rb-post-say">{summary}</span>
      )}
      {label !== undefined && <span className={`sk-tag${tone}`}>{label}</span>}
    </SiteLink>
  );
}
