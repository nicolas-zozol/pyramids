import { PostCard } from '../components/PostCard.tsx';
import { SiteLink } from '../components/SiteLink.tsx';
import { useContactEmail } from '../components/use-contact-email.ts';
import { WorkshopSection } from '../components/WorkshopSection.tsx';
import type { ArticlePage } from '../page-data/index.ts';
import { urlScheme } from '../routing/scheme.ts';
import { buildUrl } from '../routing/url-scheme/index.ts';
import {
  getCategoryLabel,
  getCategoryTone,
  getPageCopy,
  getSeoPyramidsConfig,
} from '../seopyramids.config.ts';
import { ArticleProse } from './ArticleProse.tsx';

interface ArticleViewProps {
  page: ArticlePage;
}

/** One article page, rendered from its payload and the page copy of the article's Locale: every URL and every date arrives computed. The cover carries the title, the summary and the line of the author; the text is the `.sk-article` of the design system. */
export function ArticleView({ page }: ArticleViewProps) {
  const { article, html, versions, related } = page;
  const { locale } = article;
  const copy = getPageCopy(locale);
  const categoryLabel =
    article.category === undefined
      ? undefined
      : getCategoryLabel(locale, article.category);
  const email = useContactEmail();
  const blogHome = buildUrl(urlScheme, { kind: 'blog-home', locale, page: 1 });

  return (
    <div className="rb-sec">
      <ArticleCover
        page={page}
        blogHome={blogHome}
        categoryLabel={categoryLabel}
      />
      <main className="rb-wrap">
        <ArticleProse html={html} locale={locale} />
        {versions.length > 0 && (
          <footer className="rb-article-end">
            <p>
              <span>{copy.article.alsoIn}</span>
              {versions.map((version) => (
                <SiteLink
                  key={version.locale}
                  href={version.url}
                  lang={version.locale}
                >
                  <span
                    className={`sk-lang sk-lang--${version.locale}`}
                    aria-hidden="true"
                  />
                  {getPageCopy(version.locale).localeName}
                </SiteLink>
              ))}
            </p>
          </footer>
        )}
      </main>
      {related.length > 0 && (
        <div className="rb-band">
          <section className="rb-wrap">
            <div className="rb-head">
              <div>
                <h2 className="rb-title">{copy.article.keepReading}</h2>
                <p className="rb-eyebrow">{moreLine(page, categoryLabel)}</p>
              </div>
              <SiteLink className="rb-go" href={blogHome}>
                {copy.landing.notes.allLinkLabel}
              </SiteLink>
            </div>
            <ul className="rb-posts">
              {related.map((post) => (
                <li key={post.url}>
                  <PostCard post={post} locale={locale} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
      <WorkshopSection locale={locale} email={email} />
    </div>
  );
}

interface ArticleCoverProps {
  page: ArticlePage;
  blogHome: string;
  categoryLabel?: string;
}

/** The band of the canvas board ArticleC: the path, the title, the summary, the line of who, how long and when, and the image when the article has one. */
function ArticleCover({ page, blogHome, categoryLabel }: ArticleCoverProps) {
  const {
    article,
    categoryUrl,
    coverUrl,
    coverAlt,
    description,
    readingMinutes,
    writtenDate,
    writtenUpdated,
  } = page;
  const copy = getPageCopy(article.locale).article;
  const { siteName } = getSeoPyramidsConfig();
  const tone =
    article.category === undefined
      ? undefined
      : getCategoryTone(article.category);
  const tags = article.tags.filter(
    (tag) => tag.toLowerCase() !== article.category?.toLowerCase(),
  );

  return (
    <div className="rb-band rb-article-cover">
      <div className="rb-wrap">
        <div>
          <nav className="rb-article-path" aria-label={copy.pathLabel}>
            <SiteLink className="rb-go" href={blogHome}>
              {copy.backLabel}
            </SiteLink>
            {categoryUrl !== undefined && (
              <SiteLink className="rb-article-tag" href={categoryUrl}>
                <span
                  className={
                    tone === undefined ? 'sk-tag' : `sk-tag sk-tag--${tone}`
                  }
                >
                  {categoryLabel}
                </span>
              </SiteLink>
            )}
            {tags.map((tag) => (
              <span className="sk-tag" key={tag}>
                {tag}
              </span>
            ))}
          </nav>
          <h1 className="rb-title">{article.title}</h1>
          {article.excerpt !== undefined && (
            <p className="rb-lede">{description}</p>
          )}
          <p className="rb-eyebrow">
            {`// ${siteName} · ${copy.minRead.replace('{minutes}', String(readingMinutes))} · `}
            <time dateTime={article.date}>{writtenDate}</time>
            {article.updated !== undefined && writtenUpdated !== undefined && (
              <>
                {` · ${copy.updatedPrefix} `}
                <time dateTime={article.updated}>{writtenUpdated}</time>
              </>
            )}
          </p>
        </div>
        {coverUrl !== undefined && (
          <div className="rb-shot rb-shot--img">
            <img src={coverUrl} alt={coverAlt} width="1600" height="1000" />
          </div>
        )}
      </div>
    </div>
  );
}

/** The eyebrow of the band: the Category when every article shown shares the one of the page, else the plain line. */
function moreLine(page: ArticlePage, categoryLabel?: string): string {
  const { article, related } = page;
  const { moreOn, moreArticles } = getPageCopy(article.locale).article;
  const shared =
    categoryLabel !== undefined &&
    related.every((post) => post.category === article.category);
  return shared ? moreOn.replace('{category}', categoryLabel) : moreArticles;
}
