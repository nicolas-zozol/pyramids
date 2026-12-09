/**
 * The page list the prerender walks: the landing page of every Locale, `/`
 * first, written as `index.html`, then the internal address of each landing
 * page (the home without its hello band), then `/404`, then every URL the
 * corpus derives, built with the scheme's single builder. It loads the `.ts` seams
 * under `src` through Node type stripping, and refuses a route tree that does
 * not follow the configured content root.
 *
 * Design: features/__done/pyramid-v2-epic/__done/default-locale-at-root/default-locale-at-root.design.md
 * Requirements: R-ROOTLOCALE-24
 * Design: features/__done/pyramid-v2-epic/__done/tanstack-start-migration/tanstack-start-migration.design.md
 * Requirements: R-TANSTACK-21, R-TANSTACK-23, R-TANSTACK-26
 * Design: features/__done/pyramid-v2-epic/__done/multilingual-site/multilingual-site.design.md
 * Requirements: R-MULTILINGUAL-04
 * Design: features/leavelist/leavelist.design.md
 * Requirements: R-LEAVELIST-23
 * Design: features/micro-intro-visits/micro-intro-visits.design.md
 * Requirements: R-HELLOVISITS-41, R-HELLOVISITS-44
 */
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(app, 'src');

const LOCALE_SEGMENT = '{-$locale}';
const LAYOUT_ROUTE = `${LOCALE_SEGMENT}/route.tsx`;
const LANDING_ROUTE = `${LOCALE_SEGMENT}/index.tsx`;
const CONTENT_SHAPES = [
  'index.tsx',
  'p/$n.tsx',
  '$slug.tsx',
  'c/$category/index.tsx',
  'c/$category/p/$n.tsx',
  'c/$category/$slug.tsx',
];

/** The landing pages, `/` first, the product pages, the site pages, the internal addresses, `/404`, then the content URLs; route files checked first. */
export async function prerenderPages() {
  const { buildUrl, landingPages, productPages, sitePages } = await import(
    join(source, 'routing/url-scheme/index.ts')
  );
  const { urlScheme } = await import(join(source, 'routing/scheme.ts'));
  const { internalAddressOf } = await import(
    join(source, 'hello-visits/index.ts')
  );
  const { contentUrls } = await import(join(source, 'routing/content-urls.ts'));

  assertRouteFilesFollow(join(app, 'src/routes'), urlScheme.contentRoot);

  const landings = [
    ...landingPages(urlScheme),
    ...productPages(urlScheme),
    ...sitePages(urlScheme),
  ].map((page) => buildUrl(urlScheme, page));
  const content = (await contentUrls()).map((page) =>
    buildUrl(urlScheme, page),
  );
  const internal = landingPages(urlScheme).map((page) =>
    internalAddressOf(buildUrl(urlScheme, page)),
  );
  return pageList(landings, content, internal);
}

/** The landing pages, the internal addresses, the not-found page, then the content URLs, in order; throws when an internal address is already another page. */
export function pageList(
  landingUrls,
  contentUrls,
  internalUrls = /** @type {string[]} */ ([]),
) {
  const others = new Set([...landingUrls, '/404', ...contentUrls]);
  for (const path of internalUrls) {
    if (others.has(path)) {
      throw new Error(
        `internal address ${path} collides with a page of the site`,
      );
    }
  }
  return [...landingUrls, ...internalUrls, '/404', ...contentUrls].map(
    (path) => ({ path }),
  );
}

/** The layout route and the seven route files under `{-$locale}` that `routesDirectory` lacks. */
export function missingRouteFiles(routesDirectory, contentRoot) {
  const expected = [
    LAYOUT_ROUTE,
    LANDING_ROUTE,
    ...CONTENT_SHAPES.map(
      (shape) => `${LOCALE_SEGMENT}/${contentRoot}/${shape}`,
    ),
  ];
  return expected.filter((file) => !existsSync(join(routesDirectory, file)));
}

/** Throws naming the content root and the missing route files when they diverge. */
export function assertRouteFilesFollow(routesDirectory, contentRoot) {
  const missing = missingRouteFiles(routesDirectory, contentRoot);
  if (missing.length > 0) {
    throw new Error(
      `The configured content root '${contentRoot}' has no route file at: ${missing.join(', ')} (under ${routesDirectory})`,
    );
  }
}
