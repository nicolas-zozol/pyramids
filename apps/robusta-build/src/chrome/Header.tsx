import { SiteLink } from '../components/SiteLink.tsx';
import { useContactEmail } from '../components/use-contact-email.ts';
import { logoMarkSrc, wordmarkSrc } from '../design-system/assets.ts';
import { MASALA_ANCHOR, ROOFTOP_ANCHOR } from '../landing/LandingPage.tsx';
import { rbCompoundUrl } from '../rb-compound/index.ts';
import { LOCALES, urlScheme } from '../routing/scheme.ts';
import {
  buildUrl,
  type PageUrl,
  type RollUrl,
} from '../routing/url-scheme/index.ts';
import { getPageCopy } from '../seopyramids.config.ts';

/** The math site, served under `/math/` by the proxy of `netlify.toml`: a page of its own, not a route of this app. */
export const MATH_URL = '/math/';

interface HeaderProps {
  /** The page's Locale, whose page copy the header reads. */
  locale: string;
  /** The same page in the other Locales that have it. */
  counterparts: PageUrl[];
  /** The rolls of that Locale, blog home first; no link to the articles when it has none. */
  rolls?: RollUrl[];
  /** The page the header stands on; absent on the 404. */
  page?: PageUrl;
}

/** The canvas's site header (`rb-nav`) in the page copy of `locale`: the wordmark to the landing of `locale`, the two products, the math site as a secondary button, Masala Parser and the articles when the Locale has a blog home, one flag per other Locale to its counterpart or else its landing (on an article, only the Locales it exists in), contact. */
export function Header({
  locale,
  counterparts,
  rolls = [],
  page,
}: HeaderProps) {
  const { header } = getPageCopy(locale); // first: an unknown Locale throws before any hook
  const email = useContactEmail();
  const landing = buildUrl(urlScheme, { kind: 'landing', locale });
  const blogHome = rolls.find((roll) => roll.kind === 'blog-home');
  const flags = flagsOf(locale, counterparts, page);

  return (
    <div className="rb-sec">
      <header className="rb-nav">
        <SiteLink
          href={landing}
          className="rb-logo"
          aria-label={header.homeLabel}
        >
          <span className="rb-logo-mark" aria-hidden="true">
            <img src={logoMarkSrc} alt="" width="148" height="84" />
          </span>
          <img className="rb-logo-word" src={wordmarkSrc} alt="Robusta Build" />
        </SiteLink>
        <nav className="rb-nav-links" aria-label={header.navLabel}>
          <SiteLink href={rbCompoundUrl(locale)} className="is-product">
            {header.nav.rbCompound}
          </SiteLink>
          <SiteLink
            href={`${landing}#${ROOFTOP_ANCHOR}`}
            className="is-product"
          >
            {header.nav.rooftop}
          </SiteLink>
          <a className="sk-btn sk-btn--secondary" href={MATH_URL}>
            {header.nav.math}
          </a>
          <SiteLink href={`${landing}#${MASALA_ANCHOR}`}>
            {header.nav.masala}
          </SiteLink>
          {blogHome !== undefined && (
            <SiteLink
              href={buildUrl(urlScheme, blogHome)}
              className={inArticles(page) ? 'is-here' : undefined}
            >
              {header.nav.articles}
            </SiteLink>
          )}
          {flags.length > 0 && (
            <span className="rb-langs">
              {flags.map(({ other, href, name }) => (
                <SiteLink
                  key={other}
                  href={href}
                  className="rb-lang"
                  lang={other}
                  hrefLang={other}
                  title={name}
                >
                  <span
                    className={`sk-lang sk-lang--${other}`}
                    aria-hidden="true"
                  />
                  <span className="rb-sr">{name}</span>
                </SiteLink>
              ))}
            </span>
          )}
          <a className="sk-btn sk-btn--primary" href={`mailto:${email}`}>
            {header.contactLabel}
          </a>
        </nav>
      </header>
    </div>
  );
}

/** The pages of the articles section: an article, the blog home and a Category. */
function inArticles(page?: PageUrl): boolean {
  return (
    page?.kind === 'article' ||
    page?.kind === 'blog-home' ||
    page?.kind === 'category'
  );
}

/** One flag per other Locale: on an article, one per counterpart that exists, in the order of the Locales; elsewhere, the counterpart of the page, else the landing of that Locale. */
function flagsOf(locale: string, counterparts: PageUrl[], page?: PageUrl) {
  const others = LOCALES.filter((other) => other !== locale);
  if (page?.kind === 'article') {
    return others.flatMap((other) => {
      const counterpart = counterparts.find((found) => found.locale === other);
      return counterpart === undefined ? [] : [flagOf(other, counterpart)];
    });
  }
  return others.map((other) =>
    flagOf(
      other,
      counterparts.find((found) => found.locale === other) ?? {
        kind: 'landing' as const,
        locale: other,
      },
    ),
  );
}

function flagOf(other: string, target: PageUrl) {
  return {
    other,
    href: buildUrl(urlScheme, target),
    name: getPageCopy(other).localeName,
  };
}
