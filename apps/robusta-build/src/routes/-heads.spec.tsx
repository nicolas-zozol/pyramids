import { createMemoryHistory, createRouter } from '@tanstack/react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { localeRolls } from '../page-data/locale-rolls.ts';
import { pageCounterparts } from '../page-data/page-counterparts.ts';
import { rollPage } from '../page-data/roll-page.ts';
import { articleHead } from '../article/index.ts';
import { landingHead } from '../landing/index.ts';
import { leaveHead, privacyHead } from '../privacy/index.ts';
import { articlePage } from '../page-data/article-page.ts';
import { LOCALES, NOTES_FEED_SIZE } from '../routing/scheme.ts';
import type { PageUrl, RollUrl } from '../routing/url-scheme/index.ts';
import { listingHead } from '../listing/index.ts';
import { getPageCopy } from '../seopyramids.config.ts';
import { Route as LandingRoute } from './{-$locale}/index.tsx';
import { Route as BlogHomeRoute } from './{-$locale}/articles/index.tsx';
import { Route as BlogRollRoute } from './{-$locale}/articles/p/$n.tsx';
import { Route as CategoryRoute } from './{-$locale}/articles/c/$category/index.tsx';
import { Route as CategoryRollRoute } from './{-$locale}/articles/c/$category/p/$n.tsx';
import { Route as ArticleRoute } from './{-$locale}/articles/$slug.tsx';
import { Route as CategorisedArticleRoute } from './{-$locale}/articles/c/$category/$slug.tsx';
import { Route as LeaveRoute } from './{-$locale}/leave.tsx';
import { Route as PrivacyRoute } from './{-$locale}/privacy.tsx';
import { Route as RbCompoundRoute } from './{-$locale}/rb-compound.tsx';
import { Route as NotFoundRoute } from './404.tsx';
import { Route as RootRoute } from './__root.tsx';
import { routeTree } from '../routeTree.gen.ts';

const getCounterparts = vi.hoisted(() =>
  vi.fn<(call: { data: PageUrl }) => Promise<PageUrl[]>>(),
);
const getRollPage = vi.hoisted(() =>
  vi.fn<(call: { data: RollUrl }) => Promise<unknown>>(),
);
const getNotesFeed = vi.hoisted(() =>
  vi.fn<
    (call: { data: { locale: string; limit: number } }) => Promise<unknown>
  >(async () => []),
);

/** The server function needs the Start runtime; its handler's own function answers in its place. */
vi.mock('../page-data/index.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../page-data/index.ts')>()),
  getCounterparts,
  getNotesFeed,
  getRollPage,
  getLocaleRolls: ({ data }: { data: { locale: string } }) => localeRolls(data),
}));

/** Vitest reads a `?url` stylesheet as an empty string: the sheets get the names the build gives them. */
vi.mock('@/styles/rb-compound.css?url', () => ({
  default: '/assets/rb-compound-BBdZ4QAh.css',
}));
vi.mock('@/styles/rb-tech.css?url', () => ({
  default: '/assets/rb-tech-Zy9x8W7v.css',
}));
vi.mock('@/styles/rb-compound-sections.css?url', () => ({
  default: '/assets/rb-compound-sections-AbCd_-12.css',
}));

beforeEach(() => {
  getCounterparts.mockReset();
  getCounterparts.mockImplementation(({ data }) => pageCounterparts(data));
  getRollPage.mockReset();
  getRollPage.mockImplementation(({ data }) => rollPage(data));
});

const rollsOf = (locale: string) => localeRolls({ locale });

interface Meta {
  title?: string;
  name?: string;
  content?: string;
}

async function headOf(
  head: ((context: never) => unknown) | undefined,
  context: object,
): Promise<{ title?: string; description?: string }> {
  const { meta = [] } = ((await head?.(context as never)) ?? {}) as {
    meta?: Meta[];
  };
  return {
    title: meta.find((tag) => tag.title !== undefined)?.title,
    description: meta.find((tag) => tag.name === 'description')?.content,
  };
}

const rootLoader = (
  RootRoute.options.loader as unknown as {
    handler: (context: never) => unknown;
  }
).handler;
const loadedAt = async (pathname: string) =>
  rootLoader({ location: { pathname } } as never);

describe('the root route', () => {
  it('reads the Locale of the page from its address', async () => {
    expect(await loadedAt('/fr')).toMatchObject({ locale: 'fr' });
    expect(await loadedAt('/es')).toMatchObject({ locale: 'es' });
    expect(
      await loadedAt('/fr/articles/c/theory/quel-second-langage'),
    ).toMatchObject({ locale: 'fr' });
  });

  // R-ROOTLOCALE-23: the unprefixed addresses are pages of the default Locale.
  it('reads the English landing page at / and the English content unprefixed', async () => {
    expect(await loadedAt('/')).toEqual({
      locale: 'en',
      counterparts: [
        { kind: 'landing', locale: 'fr' },
        { kind: 'landing', locale: 'es' },
      ],
      rolls: await rollsOf('en'),
      page: { kind: 'landing', locale: 'en' },
    });
    expect(await loadedAt('/articles/c/web')).toMatchObject({ locale: 'en' });
  });

  it('gets the counterparts of the page from the page its address parses to', async () => {
    expect(await loadedAt('/articles/c/privacy/leaving-gmail')).toEqual({
      locale: 'en',
      counterparts: [
        {
          kind: 'article',
          locale: 'fr',
          category: 'privacy',
          slug: 'quitter-gmail',
        },
      ],
      rolls: await rollsOf('en'),
      page: {
        kind: 'article',
        locale: 'en',
        category: 'privacy',
        slug: 'leaving-gmail',
      },
    });
    expect(getCounterparts).toHaveBeenCalledWith({
      data: {
        kind: 'article',
        locale: 'en',
        category: 'privacy',
        slug: 'leaving-gmail',
      },
    });
    expect(await loadedAt('/fr/articles/c/theory')).toEqual({
      locale: 'fr',
      counterparts: [],
      rolls: await rollsOf('fr'),
      page: { kind: 'category', locale: 'fr', category: 'theory', page: 1 },
    });
  });

  // R-BLOGROLLS-61: the footer's rolls, of the page's Locale.
  it('loads the rolls of the page’s Locale for the footer, none for Spanish', async () => {
    expect((await loadedAt('/fr')) as object).toMatchObject({
      rolls: await rollsOf('fr'),
    });
    expect(await loadedAt('/es')).toMatchObject({ rolls: [] });
    expect(
      ((await loadedAt('/articles/p/2')) as { rolls: unknown[] }).rolls,
    ).toHaveLength(6);
  });

  it('hands the page the address parses to on to the header, none where it names no page', async () => {
    expect(await loadedAt('/fr/articles')).toMatchObject({
      page: { kind: 'blog-home', locale: 'fr', page: 1 },
    });
    expect(
      ((await loadedAt('/de')) as { page?: unknown }).page,
    ).toBeUndefined();
  });

  it('falls back to the default Locale and asks for no counterpart where the address names no page, the 404 page included', async () => {
    for (const pathname of ['/404', '/de', '/l/fr', '/en/fr'])
      expect(await loadedAt(pathname)).toEqual({
        locale: 'en',
        counterparts: [],
        rolls: await rollsOf('en'),
      });
    expect(getCounterparts).not.toHaveBeenCalled();
  });

  it('loads again on a client navigation, the new page carrying its own Locale and counterparts', async () => {
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: ['/'] }),
      isServer: false,
      origin: 'http://localhost',
    });
    await router.load();
    await router.navigate({
      to: '/{-$locale}/articles/c/$category',
      params: { locale: 'fr', category: 'theory' },
    });

    expect(router.state.location.pathname).toBe('/fr/articles/c/theory');
    expect(router.state.matches[0].loaderData).toEqual({
      locale: 'fr',
      counterparts: [],
      rolls: await rollsOf('fr'),
      page: { kind: 'category', locale: 'fr', category: 'theory', page: 1 },
    });
  });

  it('carries the English Locale and its counterparts to / reached by a client navigation from /fr', async () => {
    const router = clientRouterAt('/fr');
    await router.load();
    await router.navigate({ href: '/' });

    expect(router.state.location.pathname).toBe('/');
    expect(router.state.matches[0].loaderData).toEqual({
      locale: 'en',
      counterparts: [
        { kind: 'landing', locale: 'fr' },
        { kind: 'landing', locale: 'es' },
      ],
      rolls: await rollsOf('en'),
      page: { kind: 'landing', locale: 'en' },
    });
  });

  it('carries the French counterpart of leaving-gmail reached by a client navigation from /fr', async () => {
    const router = clientRouterAt('/fr');
    await router.load();
    await router.navigate({ href: '/articles/c/privacy/leaving-gmail' });

    expect(router.state.location.pathname).toBe(
      '/articles/c/privacy/leaving-gmail',
    );
    expect(router.state.matches[0].loaderData).toMatchObject({
      locale: 'en',
      counterparts: [
        {
          kind: 'article',
          locale: 'fr',
          category: 'privacy',
          slug: 'quitter-gmail',
        },
      ],
    });
  });

  it('gives every page the title and the description of its Locale', async () => {
    for (const locale of LOCALES)
      expect(
        await headOf(RootRoute.options.head, { loaderData: { locale } }),
      ).toEqual(getPageCopy(locale).head);
  });

  // R-FONTASSETWEIGHT-01, R-FONTASSETWEIGHT-02, R-FONTASSETWEIGHT-41
  it('preloads only the IBM Plex Sans normal font file, the same on every Locale, after the six stylesheets', async () => {
    const linksOf = async (locale: string) =>
      (
        (await RootRoute.options.head?.({
          loaderData: { locale },
        } as never)) as { links: Record<string, string>[] }
      ).links;
    const [en, fr, es] = await Promise.all(LOCALES.map(linksOf));

    expect(en.slice(0, 6).map((link) => link.rel)).toEqual(
      Array(6).fill('stylesheet'),
    );
    const preloads = en.filter((link) => link.rel === 'preload');
    expect(preloads).toHaveLength(1);
    expect(preloads[0]).toMatchObject({
      rel: 'preload',
      as: 'font',
      type: 'font/woff2',
      crossOrigin: 'anonymous',
    });
    expect(preloads[0].href).toContain('ibm-plex-sans-latin-wght-normal');
    expect(preloads[0].href).not.toContain('italic');
    expect(en.slice(6)).toEqual(preloads);
    expect(fr).toEqual(en);
    expect(es).toEqual(en);
    expect(
      en.some((link) => /caveat|ibm-plex-mono|italic/.test(link.href ?? '')),
    ).toBe(false);
  });
});

function clientRouterAt(path: string) {
  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    isServer: false,
    origin: 'http://localhost',
  });
}

/** The ids of the routes the router matches at `path`, the root one aside. */
async function matchedRouteIds(path: string): Promise<string[]> {
  const router = clientRouterAt(path);
  await router.load();
  return router.state.matches
    .map((match) => match.routeId as string)
    .filter((id) => id !== '__root__');
}

/** A route that renders a page, as opposed to the root and the `{-$locale}` layout. */
const isPageRoute = (id: string) => id !== '__root__' && id !== '/{-$locale}';

// R-ROOTLOCALE-22: the layout route resolves the optional Locale segment.
describe('the route table under {-$locale}', () => {
  it('serves the English landing page at / and the other landing pages under their prefix', async () => {
    for (const path of ['/', '/fr', '/es']) {
      expect(await matchedRouteIds(path), path).toEqual([
        '/{-$locale}',
        '/{-$locale}/',
      ]);
    }
  });

  it('hands every route the resolved Locale, English when the segment is absent', async () => {
    const at = async (path: string) => {
      const router = clientRouterAt(path);
      await router.load();
      return router.state.matches.at(-1)?.params;
    };

    expect(await at('/')).toMatchObject({ locale: 'en' });
    expect(await at('/articles/c/web')).toMatchObject({
      locale: 'en',
      category: 'web',
    });
    expect(await at('/fr/articles/c/theory')).toMatchObject({
      locale: 'fr',
      category: 'theory',
    });
  });

  it('matches no page under the marked default Locale nor under an undeclared Locale, the router rendering its not-found page', async () => {
    for (const path of [
      '/en',
      '/en/articles',
      '/en/articles/c/blockchain',
      '/de',
      '/de/articles',
      '/FR',
    ]) {
      const router = clientRouterAt(path);
      await router.load();
      const { matches } = router.state;

      expect(
        matches.map((match) => match.routeId as string).filter(isPageRoute),
        path,
      ).toEqual([]);
      expect(
        matches.some((match) => (match as { _notFound?: boolean })._notFound),
        path,
      ).toBe(true);
    }
  });
});

describe('the landing route', () => {
  it('gives each landing page the title and the description of its Locale’s landing copy', async () => {
    for (const locale of LOCALES)
      expect(
        await headOf(LandingRoute.options.head, { params: { locale } }),
      ).toEqual(getPageCopy(locale).landing.head);
  });

  // R-SEOEXCELLENCE-01 and 44.
  it('takes its whole head from landingHead', async () => {
    for (const locale of LOCALES)
      expect(
        await LandingRoute.options.head?.({ params: { locale } } as never),
      ).toEqual(landingHead(locale));
  });

  it('loads the NOTES_FEED_SIZE newest notes of its Locale', async () => {
    const loader = LandingRoute.options.loader as unknown as (
      context: never,
    ) => unknown;
    await loader({ params: { locale: 'fr' } } as never);

    expect(getNotesFeed).toHaveBeenLastCalledWith({
      data: { locale: 'fr', limit: NOTES_FEED_SIZE },
    });
  });
});

// R-LEAVELIST-24: the two routes of the privacy package take their head from it.
describe('the privacy and leave routes', () => {
  it('take their whole head from privacyHead and leaveHead', async () => {
    for (const locale of LOCALES) {
      expect(
        await PrivacyRoute.options.head?.({ params: { locale } } as never),
      ).toEqual(privacyHead(locale));
      expect(
        await LeaveRoute.options.head?.({ params: { locale } } as never),
      ).toEqual(leaveHead(locale));
    }
  });

  it('serve the leave and privacy pages at their path in each Locale, the Locale resolved', async () => {
    const at = async (path: string) => {
      const router = clientRouterAt(path);
      await router.load();
      return [await matchedRouteIds(path), router.state.matches.at(-1)?.params];
    };

    expect(await at('/leave')).toEqual([
      ['/{-$locale}', '/{-$locale}/leave'],
      { locale: 'en' },
    ]);
    expect(await at('/fr/privacy')).toEqual([
      ['/{-$locale}', '/{-$locale}/privacy'],
      { locale: 'fr' },
    ]);
  });

  it('read the Locale and the counterparts of the page from its address in the root loader', async () => {
    expect(await loadedAt('/fr/privacy')).toMatchObject({
      locale: 'fr',
      counterparts: [
        { kind: 'site-page', locale: 'en', name: 'privacy' },
        { kind: 'site-page', locale: 'es', name: 'privacy' },
      ],
    });
    expect(await loadedAt('/es/leave')).toMatchObject({ locale: 'es' });
  });
});

// R-SEOEXCELLENCE-01: the two article routes declare their page by articleHead.
describe('the two article routes', () => {
  it('take their head from articleHead on the payload their loader gives', async () => {
    const page = await articlePage({ locale: 'fr', slug: 'quitter-gmail' });

    for (const route of [ArticleRoute, CategorisedArticleRoute]) {
      expect(await route.options.head?.({ loaderData: page } as never)).toEqual(
        articleHead(page),
      );
      expect(
        await route.options.head?.({ loaderData: undefined } as never),
      ).toEqual({ meta: [], links: [], scripts: [] });
    }
  });
});

const LISTING_ROUTES = [
  {
    route: BlogHomeRoute,
    params: { locale: 'fr' },
    url: { kind: 'blog-home', locale: 'fr', page: 1 },
  },
  {
    route: BlogRollRoute,
    params: { locale: 'en', n: '2' },
    url: { kind: 'blog-home', locale: 'en', page: 2 },
  },
  {
    route: CategoryRoute,
    params: { locale: 'fr', category: 'theory' },
    url: { kind: 'category', locale: 'fr', category: 'theory', page: 1 },
  },
  {
    route: CategoryRollRoute,
    params: { locale: 'en', category: 'web', n: '3' },
    url: { kind: 'category', locale: 'en', category: 'web', page: 3 },
  },
] as const;

describe('the four listing routes', () => {
  it('take their head from listingHead, on the roll page their params name', async () => {
    for (const { route, params, url } of LISTING_ROUTES) {
      const [title, description] = listingHead(url).meta as [
        { title: string },
        { content: string },
      ];

      expect(await headOf(route.options.head, { params })).toEqual({
        title: title.title,
        description: description.content,
      });
    }
  });

  it('declare their roll page from the payload their loader gives', async () => {
    for (const { route, params, url } of LISTING_ROUTES) {
      const roll = {
        locale: url.locale,
        indexable: true,
        versions: [],
        posts: [],
        rolls: [],
        ...(url.kind === 'category' ? { category: url.category } : {}),
      };

      expect(
        await route.options.head?.({ params, loaderData: roll } as never),
      ).toEqual(listingHead(url, roll));
    }
  });

  it('load the roll page their params name through getRollPage', async () => {
    getRollPage.mockImplementation(async () => ({ locale: 'en', posts: [] }));

    for (const { route, params, url } of LISTING_ROUTES) {
      const loader = route.options.loader as unknown as (
        context: never,
      ) => unknown;
      await loader({ params } as never);

      expect(getRollPage).toHaveBeenLastCalledWith({ data: url });
    }
  });

  it('render the roll of the French blog home reached by a client navigation, its posts and no placeholder', async () => {
    const router = clientRouterAt('/fr');
    await router.load();
    await router.navigate({ href: '/fr/articles' });
    const match = router.state.matches.at(-1);

    expect(match?.routeId).toBe('/{-$locale}/articles/');
    expect(
      (match?.loaderData as unknown as { posts: unknown[] }).posts,
    ).toHaveLength(9);
  });
});

interface HeadLink {
  rel: string;
  href?: string;
}

/** The stylesheet links of the root route, then those of the page route, as HeadContent concatenates them. */
async function stylesheetsOf(
  pageHead: ((context: never) => unknown) | undefined,
  pageContext: object,
  locale: string,
): Promise<string[]> {
  const linksOf = async (
    head: ((context: never) => unknown) | undefined,
    context: object,
  ) =>
    (((await head?.(context as never)) ?? {}) as { links?: HeadLink[] })
      .links ?? [];
  const links = [
    ...(await linksOf(RootRoute.options.head, { loaderData: { locale } })),
    ...(await linksOf(pageHead, pageContext)),
  ];
  return links
    .filter((link) => link.rel === 'stylesheet')
    .map((link) => link.href ?? '');
}

const SECTIONS_SHEET = /rb-compound-sections/;
const COMMON_SHEET = /rb-compound-[A-Za-z0-9_-]{8}\.css/;

// R-CSSJSWEIGHT-25
describe('the stylesheets of each route', () => {
  it('link no rb-compound-sections.css on an article, a listing or the 404 page, in every Locale', async () => {
    for (const locale of LOCALES) {
      const page = await articlePage({ locale, slug: 'quitter-gmail' }).catch(
        () => undefined,
      );
      const checked = [
        await stylesheetsOf(
          ArticleRoute.options.head,
          { loaderData: page },
          locale,
        ),
        await stylesheetsOf(
          BlogHomeRoute.options.head,
          { params: { locale } },
          locale,
        ),
        await stylesheetsOf(NotFoundRoute.options.head, {}, locale),
      ];

      for (const sheets of checked) {
        expect(sheets.join(' | ')).toMatch(COMMON_SHEET);
        expect(sheets.some((href) => SECTIONS_SHEET.test(href))).toBe(false);
      }
    }
  });

  // R-CSSJSWEIGHT-62 turns it on once the canvas answer is copied.
  it.skip('link rb-compound.css then rb-compound-sections.css on the Landing page and the RB Compound page, in every Locale', async () => {
    for (const locale of LOCALES)
      for (const route of [LandingRoute, RbCompoundRoute]) {
        const sheets = await stylesheetsOf(
          route.options.head,
          { params: { locale } },
          locale,
        );
        const common = sheets.findIndex((href) => COMMON_SHEET.test(href));
        const sections = sheets.findIndex((href) => SECTIONS_SHEET.test(href));

        expect(common).toBeGreaterThan(-1);
        expect(sections).toBeGreaterThan(common);
        expect(sheets.filter((href) => SECTIONS_SHEET.test(href))).toHaveLength(
          1,
        );
      }
  });
});
