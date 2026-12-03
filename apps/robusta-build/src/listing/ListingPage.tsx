import { PostCard } from '../components/PostCard.tsx';
import { SiteLink } from '../components/SiteLink.tsx';
import { useContactEmail } from '../components/use-contact-email.ts';
import { WorkshopSection } from '../components/WorkshopSection.tsx';
import type { RollPage } from '../page-data/index.ts';
import { urlScheme } from '../routing/scheme.ts';
import { buildUrl, type RollUrl } from '../routing/url-scheme/index.ts';
import {
  getCategoryLabel,
  getCategoryTone,
  getPageCopy,
} from '../seopyramids.config.ts';

export interface ListingPageProps {
  page: RollPage;
  /** The roll page rendered. */
  url: RollUrl;
}

/** The cover of the canvas board ArticlesList without image, then the roll as the cards of the home, the nav between the pages of the roll when it has another page, and the workshop card. */
export function ListingPage({ page, url }: ListingPageProps) {
  const { locale, category, posts, previousUrl, nextUrl } = page;
  const copy = getPageCopy(locale);
  const { pagination } = copy.listing;
  const title =
    category === undefined
      ? copy.landing.notes.title
      : getCategoryLabel(locale, category);
  const categories = categoryTags(page, url);
  const email = useContactEmail();

  return (
    <div className="rb-sec">
      <div className="rb-band rb-article-cover">
        <div className="rb-wrap">
          <div>
            <h1 className="rb-title">{title}</h1>
            <p className="rb-lede">{copy.listing.head.blogHome.description}</p>
            <nav
              className="rb-article-path"
              aria-label={copy.listing.categoriesLabel}
            >
              {categories.map((tag) => (
                <SiteLink
                  key={tag.href}
                  className={
                    tag.current ? 'rb-article-tag is-here' : 'rb-article-tag'
                  }
                  href={tag.href}
                  aria-current={tag.current ? 'page' : undefined}
                >
                  <span className={tag.className}>{tag.label}</span>
                </SiteLink>
              ))}
            </nav>
          </div>
        </div>
      </div>
      <main className="rb-wrap">
        {posts.length > 0 && (
          <ul className="rb-posts">
            {posts.map((post) => (
              <li key={post.url}>
                <PostCard post={post} locale={locale} />
              </li>
            ))}
          </ul>
        )}
        {(previousUrl !== undefined || nextUrl !== undefined) && (
          <nav
            aria-label={pagination.navLabel}
            style={{
              display: 'flex',
              gap: 'var(--sp-5)',
              padding: 'var(--sp-5) var(--sp-6)',
            }}
          >
            {previousUrl !== undefined && (
              <SiteLink href={previousUrl}>{pagination.newerLabel}</SiteLink>
            )}
            {nextUrl !== undefined && (
              <SiteLink href={nextUrl}>{pagination.olderLabel}</SiteLink>
            )}
          </nav>
        )}
      </main>
      <WorkshopSection locale={locale} email={email} />
    </div>
  );
}

interface CategoryTag {
  href: string;
  label: string;
  className: string;
  current: boolean;
}

/** `all`, then the Category of each roll of the Locale by label in the collation of the Locale; the page rendered is the current one. */
function categoryTags(page: RollPage, url: RollUrl): CategoryTag[] {
  const { locale, rolls } = page;
  const blogHome = buildUrl(urlScheme, { kind: 'blog-home', locale, page: 1 });
  const collator = new Intl.Collator(locale);
  const categories = rolls
    .flatMap((roll) => (roll.kind === 'category' ? [roll.category] : []))
    .map((category) => ({
      category,
      label: getCategoryLabel(locale, category),
    }))
    .sort((a, b) => collator.compare(a.label, b.label));

  return [
    {
      href: blogHome,
      label: getPageCopy(locale).listing.allLabel,
      className: 'sk-tag',
      current: url.kind === 'blog-home',
    },
    ...categories.map(({ category, label }) => {
      const tone = getCategoryTone(category);
      return {
        href: buildUrl(urlScheme, {
          kind: 'category',
          locale,
          category,
          page: 1,
        }),
        label,
        className: tone === undefined ? 'sk-tag' : `sk-tag sk-tag--${tone}`,
        current: url.kind === 'category' && url.category === category,
      };
    }),
  ];
}
