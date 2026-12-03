import { beforeAll, describe, expect, it } from 'vitest';
import { Footer, Header } from '../chrome/index.ts';
import { localeRolls } from '../page-data/locale-rolls.ts';
import { pageCounterparts } from '../page-data/page-counterparts.ts';
import { rollPage } from '../page-data/roll-page.ts';
import type { PostCardData, RollPage } from '../page-data/index.ts';
import { contentUrls } from '../routing/content-urls.ts';
import { LOCALES, urlScheme } from '../routing/scheme.ts';
import {
  buildUrl,
  type PageUrl,
  type RollUrl,
} from '../routing/url-scheme/index.ts';
import {
  getCategoryLabel,
  getPageCopy,
  getSeoPyramidsConfig,
} from '../seopyramids.config.ts';
import { designSystemClassNames } from '../test-support/design-system-css.ts';
import {
  anchorsTo,
  classNames,
  hrefs,
  htmlText,
  readableTexts,
} from '../test-support/markup.ts';
import { renderInRouter } from '../test-support/render-in-router.tsx';
import { ListingPage, listingHead, rollTrail } from './index.ts';

const { contact } = getSeoPyramidsConfig();
const BRAND = ['💪', '🏗', '💪🏗️', 'Robusta Build', '·'];

const isRoll = (page: PageUrl): page is RollUrl =>
  page.kind === 'blog-home' || page.kind === 'category';

/** A listing page as the prerender writes it: the chrome around it, on the real corpus. */
async function listingPage(url: RollUrl): Promise<string> {
  return renderInRouter(
    <>
      <Header
        locale={url.locale}
        counterparts={await pageCounterparts(url)}
        page={url}
      />
      <ListingPage page={await rollPage(url)} url={url} />
      <Footer
        locale={url.locale}
        rolls={await localeRolls({ locale: url.locale })}
      />
    </>,
    buildUrl(urlScheme, url),
  );
}

function stringsOf(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (typeof value !== 'object' || value === null) return [];
  return Object.values(value).flatMap(stringsOf);
}

/** Every text the site supplies to a listing page: its page copy, its Category labels, the titles and dates of its posts, the other Locales' names, the contact, the brand. */
function suppliedTexts(locale: string, page: RollPage): Set<string> {
  const otherLocaleNames = LOCALES.filter((other) => other !== locale).map(
    (other) => getPageCopy(other).localeName,
  );
  return new Set(
    [
      ...stringsOf(getPageCopy(locale)),
      ...otherLocaleNames,
      contact.decoyEmail,
      ...page.posts.flatMap((post) => [post.title, ...stringsOf(post)]),
      ...BRAND,
    ].map(htmlText),
  );
}

const fixturePost = (n: number): PostCardData => ({
  title: `Article ${n}`,
  url: `/articles/c/web/article-${n}`,
  category: 'web',
  date: { month: 'Dec', day: '1', year: '2022' },
  summary: `Summary ${n}.`,
});

const EN_ROLLS: RollUrl[] = [
  { kind: 'blog-home', locale: 'en', page: 1 },
  { kind: 'category', locale: 'en', category: 'web', page: 1 },
  { kind: 'category', locale: 'en', category: 'blockchain', page: 1 },
];

const firstOfTwo: RollPage = {
  locale: 'en',
  indexable: true,
  versions: [],
  posts: Array.from({ length: 12 }, (_, i) => fixturePost(i + 1)),
  rolls: EN_ROLLS,
  nextUrl: '/articles/p/2',
};

const secondOfThree: RollPage = {
  locale: 'en',
  indexable: true,
  versions: [],
  posts: Array.from({ length: 12 }, (_, i) => fixturePost(i + 13)),
  rolls: EN_ROLLS,
  previousUrl: '/articles',
  nextUrl: '/articles/p/3',
};

const EN_HOME_1: RollUrl = { kind: 'blog-home', locale: 'en', page: 1 };
const EN_HOME_2: RollUrl = { kind: 'blog-home', locale: 'en', page: 2 };

const emptyBlogHome: RollPage = {
  locale: 'en',
  indexable: false,
  versions: [],
  posts: [],
  rolls: [],
};

const paginationOf = (html: string) =>
  /<nav\b[^>]*aria-label="(?:Pages|Páginas)[^>]*>[\s\S]*?<\/nav>/.exec(
    html,
  )?.[0] ?? '';
const mainOf = (html: string) =>
  /<main\b[\s\S]*?<\/main>/.exec(html)?.[0] ?? '';
const coverOf = (html: string) =>
  /<div class="rb-band rb-article-cover">[\s\S]*?<\/nav><\/div><\/div><\/div>/.exec(
    html,
  )?.[0] ?? '';
const tagsOf = (cover: string) =>
  [
    ...cover.matchAll(
      /<a class="rb-article-tag([^"]*)"([^>]*)><span class="sk-tag([^"]*)">([^<]*)<\/span><\/a>/g,
    ),
  ].map(([, here, attrs, tone, label]) => ({
    label,
    tone: tone.trim(),
    here: here.includes('is-here'),
    current: attrs.includes('aria-current="page"'),
    href: /href="([^"]*)"/.exec(attrs)?.[1],
  }));

let rolls: RollUrl[];
let pages: Map<RollUrl, string>;

beforeAll(async () => {
  rolls = (await contentUrls()).filter(isRoll);
  pages = new Map(
    await Promise.all(
      rolls.map(async (url) => [url, await listingPage(url)] as const),
    ),
  );
});

describe('ListingPage', () => {
  const blogCategory = (locale: string, category: string): RollPage => ({
    ...emptyBlogHome,
    locale,
    category,
  });

  it('heads the blog home with the title of the notes of its Locale, and a Category roll with its label, in the one h1 of the cover', async () => {
    const english = await renderInRouter(
      <ListingPage page={emptyBlogHome} url={EN_HOME_1} />,
    );
    const theory = await renderInRouter(
      <ListingPage
        page={blogCategory('fr', 'theory')}
        url={{ kind: 'category', locale: 'fr', category: 'theory', page: 1 }}
      />,
    );

    expect(english.match(/<h1/g)).toHaveLength(1);
    expect(/<h1[^>]*>([^<]*)<\/h1>/.exec(english)?.[1]).toBe(
      htmlText(getPageCopy('en').landing.notes.title),
    );
    expect(/<h1[^>]*>([^<]*)<\/h1>/.exec(theory)?.[1]).toBe(
      htmlText(getCategoryLabel('fr', 'theory')),
    );
  });

  // R-ARTICLECOVER-47, AC-ARTICLECOVER-3: the cover of handoff section B, without image.
  it('writes the cover of the handoff: the band, the title, the lede of the blog home, the nav of the categories, no image', async () => {
    const { head } = getPageCopy('en').listing;
    const { categoriesLabel } = getPageCopy('en').listing;
    const html = await renderInRouter(
      <ListingPage page={firstOfTwo} url={EN_HOME_1} />,
    );

    expect(html).toMatch(
      /<div class="rb-sec"><div class="rb-band rb-article-cover"><div class="rb-wrap"><div><h1 class="rb-title">/,
    );
    expect(html).toContain(
      `<p class="rb-lede">${htmlText(head.blogHome.description)}</p>`,
    );
    expect(html).toContain(
      `<nav class="rb-article-path" aria-label="${htmlText(categoriesLabel)}">`,
    );
    expect(coverOf(html)).not.toContain('rb-shot');
  });

  it('gives a Category roll the lede of the blog home', async () => {
    const html = await renderInRouter(
      <ListingPage
        page={{ ...emptyBlogHome, category: 'web', rolls: EN_ROLLS }}
        url={{ kind: 'category', locale: 'en', category: 'web', page: 1 }}
      />,
    );

    expect(html).toContain(
      `<p class="rb-lede">${htmlText(getPageCopy('en').listing.head.blogHome.description)}</p>`,
    );
  });

  it('offers all first, then the categories of the rolls by label, each tinted and linked to its roll', async () => {
    const tags = tagsOf(
      coverOf(
        await renderInRouter(<ListingPage page={firstOfTwo} url={EN_HOME_1} />),
      ),
    );

    expect(tags).toEqual([
      { label: 'all', tone: '', here: true, current: true, href: '/articles' },
      {
        label: 'blockchain',
        tone: 'sk-tag--blue',
        here: false,
        current: false,
        href: '/articles/c/blockchain',
      },
      {
        label: 'web',
        tone: 'sk-tag--coral',
        here: false,
        current: false,
        href: '/articles/c/web',
      },
    ]);
  });

  it('sorts the categories by their label in the collation of the Locale, and tints those that have a tone', async () => {
    const rolls: RollUrl[] = [
      { kind: 'blog-home', locale: 'fr', page: 1 },
      ...['web', 'privacy', 'theory', 'typescript', 'blockchain'].map(
        (category): RollUrl => ({
          kind: 'category',
          locale: 'fr',
          category,
          page: 1,
        }),
      ),
    ];
    const tags = tagsOf(
      coverOf(
        await renderInRouter(
          <ListingPage
            page={{ ...emptyBlogHome, locale: 'fr', rolls }}
            url={{ kind: 'blog-home', locale: 'fr', page: 1 }}
          />,
        ),
      ),
    );

    expect(tags.map((tag) => tag.label)).toEqual([
      'tous',
      'blockchain',
      'théorie',
      'typescript',
      'vie privée',
      'web',
    ]);
    expect(tags.find((tag) => tag.label === 'théorie')?.tone).toBe('');
    expect(tags.find((tag) => tag.label === 'vie privée')?.tone).toBe(
      'sk-tag--mint',
    );
  });

  it('marks the current Category, and not all, on its page, from page 2 on included', async () => {
    for (const page of [1, 2]) {
      const tags = tagsOf(
        coverOf(
          await renderInRouter(
            <ListingPage
              page={{ ...firstOfTwo, category: 'web' }}
              url={{ kind: 'category', locale: 'en', category: 'web', page }}
            />,
          ),
        ),
      );

      expect(tags.filter((tag) => tag.here).map((tag) => tag.label)).toEqual([
        'web',
      ]);
      expect(tags.filter((tag) => tag.current).map((tag) => tag.label)).toEqual(
        ['web'],
      );
    }
  });

  it('renders in one <main> the cards, one per post and the same as everywhere, then the workshop card outside it', async () => {
    const html = await renderInRouter(
      <ListingPage page={firstOfTwo} url={EN_HOME_1} />,
    );
    const main = mainOf(html);

    expect(main).toMatch(/^<main class="rb-wrap"><ul class="rb-posts">/);
    expect(main.match(/<li><a class="sk-box rb-post"/g)).toHaveLength(12);
    expect(main).toContain('<span class="sk-tag sk-tag--coral">web</span>');
    expect(main).not.toContain('<h1');
    expect(html.indexOf('</main>')).toBeLessThan(html.indexOf('rb-workshop'));
  });

  it('writes no breadcrumb, whatever the page', async () => {
    const html = await renderInRouter(
      <ListingPage
        page={{ ...firstOfTwo, category: 'web' }}
        url={{ kind: 'category', locale: 'en', category: 'web', page: 2 }}
      />,
    );

    expect(html).not.toContain('<ol');
    expect(html).not.toContain('aria-current="page"><');
  });

  it('links the next page from the first one, in a nav named by the page copy, after the cards', async () => {
    const { pagination } = getPageCopy('en').listing;
    const html = await renderInRouter(
      <ListingPage page={firstOfTwo} url={EN_HOME_1} />,
    );
    const nav = paginationOf(html);

    expect(nav).toContain(`aria-label="${htmlText(pagination.navLabel)}"`);
    expect(hrefs(nav)).toEqual(['/articles/p/2']);
    expect(nav).toContain(`>${htmlText(pagination.olderLabel)}<`);
    expect(nav).not.toContain(htmlText(pagination.newerLabel));
    expect(html.lastIndexOf('rb-post-title')).toBeLessThan(html.indexOf(nav));
  });

  it('links page 2 back to the first page without /p/, and on to page 3', async () => {
    const { pagination } = getPageCopy('en').listing;
    const nav = paginationOf(
      await renderInRouter(
        <ListingPage page={secondOfThree} url={EN_HOME_2} />,
      ),
    );

    expect(hrefs(nav)).toEqual(['/articles', '/articles/p/3']);
    expect(anchorsTo(nav, '/articles')[0]).toBeDefined();
    expect(nav).toContain(`>${htmlText(pagination.newerLabel)}<`);
  });

  it('has no pagination nav on a roll of one page, and no card on an empty blog home', async () => {
    const empty = await renderInRouter(
      <ListingPage page={emptyBlogHome} url={EN_HOME_1} />,
    );

    expect(paginationOf(empty)).toBe('');
    expect(empty).not.toContain('rb-post');
  });

  it('throws naming the Category and the Locale when the Locale has no label for the roll’s Category', () => {
    expect(() =>
      ListingPage({
        page: { ...emptyBlogHome, locale: 'es', category: 'web' },
        url: { kind: 'category', locale: 'es', category: 'web', page: 1 },
      }),
    ).toThrow(/"web"[\s\S]*"es"/);
  });

  it('throws naming the Category and the Locale when the Locale has no label for a Category of its rolls', () => {
    expect(() =>
      ListingPage({
        page: {
          ...emptyBlogHome,
          rolls: [
            EN_HOME_1,
            { kind: 'category', locale: 'en', category: 'theory', page: 1 },
          ],
        },
        url: EN_HOME_1,
      }),
    ).toThrow(/"theory"[\s\S]*"en"/);
  });
});

describe('the listing pages of the site', () => {
  it('are the 13 rolls of the URL set: 6 under /articles, 7 under /fr/articles, none under /es', () => {
    const urls = rolls.map((url) => buildUrl(urlScheme, url));

    expect(urls.filter((url) => url.startsWith('/articles'))).toHaveLength(6);
    expect(urls.filter((url) => url.startsWith('/fr/articles'))).toHaveLength(
      7,
    );
    expect(urls.filter((url) => url.startsWith('/es'))).toEqual([]);
    expect(urls).not.toContain('/articles/c/theory');
  });

  it('reach a reader with no text the site does not supply, header and footer included, no placeholder nor address', async () => {
    for (const [url, html] of pages) {
      const supplied = suppliedTexts(url.locale, await rollPage(url));

      expect(
        readableTexts(html).filter((text) => !supplied.has(text)),
        buildUrl(urlScheme, url),
      ).toEqual([]);
      expect(html).not.toMatch(/<code|placeholder/);
    }
  });

  it('list each post with a link to its article page, one h1 and no breadcrumb', async () => {
    for (const [url, html] of pages) {
      const page = await rollPage(url);
      const main = mainOf(html);

      for (const post of page.posts)
        expect(anchorsTo(main, post.url)).toHaveLength(1);
      expect(html.match(/<h1/g), buildUrl(urlScheme, url)).toHaveLength(1);
      expect(html).not.toContain('<ol');
    }
  });

  it('offer all the categories of their Locale and none of another, the current page marked', async () => {
    for (const [url, html] of pages) {
      const tags = tagsOf(coverOf(html));
      const expected = (await rollPage(url)).rolls;

      expect(tags, buildUrl(urlScheme, url)).toHaveLength(expected.length);
      expect(tags.filter((tag) => tag.current).map((tag) => tag.href)).toEqual([
        buildUrl(urlScheme, { ...url, page: 1 }),
      ]);
    }
  });

  it('use class names of the design system or of the canvas’s stylesheet, and no other', async () => {
    const known = await designSystemClassNames();

    for (const html of pages.values())
      expect(classNames(html).filter((name) => !known.has(name))).toEqual([]);
  });

  it('style the pagination nav with values of the design system alone', async () => {
    const html = await renderInRouter(
      <ListingPage page={secondOfThree} url={EN_HOME_2} />,
    );
    const styles = [...paginationOf(html).matchAll(/\sstyle="([^"]*)"/g)].map(
      ([, style]) => style,
    );

    expect(styles.length).toBeGreaterThan(0);
    for (const style of styles)
      for (const value of style
        .split(';')
        .map((rule) => rule.split(':')[1]?.trim()))
        if (value !== undefined)
          expect(value).toMatch(
            /^(var\(--[\w-]+\)( var\(--[\w-]+\))*|0|flex|wrap|space-between|auto)$/,
          );
  });
});

describe('listingHead', () => {
  const blogHome = (locale: string, page = 1): RollUrl => ({
    kind: 'blog-home',
    locale,
    page,
  });
  const category = (locale: string, slug: string, page = 1): RollUrl => ({
    kind: 'category',
    locale,
    category: slug,
    page,
  });
  const titleOf = (url: RollUrl) =>
    (listingHead(url).meta[0] as { title: string }).title;
  const descriptionOf = (url: RollUrl) =>
    (listingHead(url).meta[1] as { content: string }).content;

  it('gives the title then the description of the blog home model of its Locale', () => {
    for (const locale of ['en', 'fr']) {
      const { blogHome: model } = getPageCopy(locale).listing.head;

      expect(listingHead(blogHome(locale))).toEqual({
        meta: [
          { title: model.title },
          { name: 'description', content: model.description },
        ],
        links: [],
        scripts: [],
      });
    }
  });

  it('fills the Category model of its Locale with the label of the Category', () => {
    const label = getCategoryLabel('fr', 'privacy');

    expect(titleOf(category('fr', 'privacy'))).toContain(label);
    expect(descriptionOf(category('fr', 'privacy'))).toContain(label);
    expect(titleOf(category('fr', 'privacy'))).not.toContain('{category}');
  });

  it('appends the page suffix, its number filled, to the title and the description from page 2 on', () => {
    const { pageSuffix } = getPageCopy('en').listing.head;
    const suffix = pageSuffix.replace('{page}', '2');

    expect(titleOf(blogHome('en', 2))).toBe(
      `${titleOf(blogHome('en'))}${suffix}`,
    );
    expect(descriptionOf(category('en', 'web', 2))).toBe(
      `${descriptionOf(category('en', 'web'))}${suffix}`,
    );
    expect(titleOf(blogHome('en'))).not.toContain(suffix);
  });

  it('gives no two listing pages, nor a listing page and another page of the site, the same title or description, /articles and /fr/articles included', () => {
    const withSecondPages = [
      ...rolls,
      ...rolls.map((url) => ({ ...url, page: 2 })),
    ];
    const otherHeads = LOCALES.flatMap((locale) => {
      const { head, landing } = getPageCopy(locale);
      return [head, landing.head];
    });

    for (const [ofListing, ofOthers] of [
      [withSecondPages.map(titleOf), otherHeads.map((head) => head.title)],
      [
        withSecondPages.map(descriptionOf),
        otherHeads.map((head) => head.description),
      ],
    ]) {
      expect(new Set(ofListing).size).toBe(ofListing.length);
      expect(ofListing.filter((text) => ofOthers.includes(text))).toEqual([]);
    }
    expect(titleOf(blogHome('en'))).not.toBe(titleOf(blogHome('fr')));
  });

  it('throws naming the Category and the Locale when the Locale has no label for it', () => {
    expect(() => listingHead(category('en', 'theory'))).toThrow(
      /"theory"[\s\S]*"en"/,
    );
  });
});

const ORIGIN = 'https://www.robusta.build';

// R-SEOEXCELLENCE-63: a Category roll leads with its breadcrumb, the blog home has none.
describe('rollTrail', () => {
  const theoryPage: RollPage = {
    locale: 'fr',
    category: 'theory',
    indexable: true,
    versions: [],
    posts: [],
    rolls: [],
  };
  const blogTitle = getPageCopy('fr').listing.blogTitle;
  const theory = getCategoryLabel('fr', 'theory');

  it('is the blog home then the Category as text on page 1 of a Category roll', () => {
    expect(
      rollTrail(theoryPage, {
        kind: 'category',
        locale: 'fr',
        category: 'theory',
        page: 1,
      }),
    ).toEqual([{ label: blogTitle, url: '/fr/articles' }, { label: theory }]);
  });

  it('links the Category to its page 1 from page 2 on', () => {
    expect(
      rollTrail(theoryPage, {
        kind: 'category',
        locale: 'fr',
        category: 'theory',
        page: 2,
      }),
    ).toEqual([
      { label: blogTitle, url: '/fr/articles' },
      { label: theory, url: '/fr/articles/c/theory' },
    ]);
  });

  it('is nothing on a blog home', () => {
    expect(
      rollTrail(
        { ...emptyBlogHome, locale: 'fr' },
        { kind: 'blog-home', locale: 'fr', page: 1 },
      ),
    ).toEqual([]);
  });
});

// R-SEOEXCELLENCE-01, 03, 04, 22 and 63.
describe('listingHead with the roll page', () => {
  const theoryUrl: RollUrl = {
    kind: 'category',
    locale: 'fr',
    category: 'theory',
    page: 1,
  };

  it('adds the declaration of the roll page: canonical URL, BreadcrumbList on a Category roll', async () => {
    const head = listingHead(theoryUrl, await rollPage(theoryUrl));
    const data = head.scripts.map((script) => JSON.parse(script.children));

    expect(head.meta.slice(0, 2)).toEqual(listingHead(theoryUrl).meta);
    expect(head.links).toEqual([
      { rel: 'canonical', href: `${ORIGIN}/fr/articles/c/theory` },
    ]);
    expect(data).toEqual([
      expect.objectContaining({
        '@type': 'BreadcrumbList',
        itemListElement: [
          expect.objectContaining({
            position: 1,
            item: `${ORIGIN}/fr/articles`,
          }),
          {
            '@type': 'ListItem',
            position: 2,
            name: getCategoryLabel('fr', 'theory'),
          },
        ],
      }),
    ]);
  });

  it('declares the versions of the blog home, and no structured data', async () => {
    const url: RollUrl = { kind: 'blog-home', locale: 'fr', page: 1 };
    const head = listingHead(url, await rollPage(url));

    expect(
      head.links
        .filter((link) => link.rel === 'alternate')
        .map((link) => [link.hrefLang, link.href]),
    ).toEqual([
      ['en', `${ORIGIN}/articles`],
      ['fr', `${ORIGIN}/fr/articles`],
      ['x-default', `${ORIGIN}/articles`],
    ]);
    expect(head.scripts).toEqual([]);
  });

  it('declares only the title and the description of a roll page that is not indexable', () => {
    const url: RollUrl = { kind: 'blog-home', locale: 'en', page: 1 };

    expect(
      listingHead(url, { ...emptyBlogHome, indexable: false, versions: [] }),
    ).toEqual(listingHead(url));
  });
});
