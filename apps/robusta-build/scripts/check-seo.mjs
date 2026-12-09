/**
 * The audit of AC-SEOEXCELLENCE-6 on the pages the prerender wrote under
 * `dist/client` and the sitemap beside them, and of the raw NUL bytes in
 * those pages: one line per defect, naming the page, and exit 1 on any. Reads
 * the markup by tag patterns, as `check-route-table.mjs` does. Runs after
 * `emit-site-files.mjs`.
 *
 * Design: features/__done/pyramid-v2-epic/__done/seo-excellence/seo-excellence.design.md
 * Requirements: R-SEOEXCELLENCE-141, R-SEOEXCELLENCE-142, R-SEOEXCELLENCE-143
 * Design: features/__done/pyramid-v2-epic/__done/go-live/go-live.design.md
 * Requirements: R-GOLIVE-03
 * Design: features/__done/pyramid-v2-epic/pyramid-v2.fix.md
 * Requirements: FIX-PYRAMID-2
 * Design: features/joinlist/joinlist.design.md
 * Requirements: R-JOINLIST-69
 * Design: features/leavelist/leavelist.design.md
 * Requirements: R-LEAVELIST-31
 * Design: features/micro-intro-visits/micro-intro-visits.design.md
 * Requirements: R-HELLOVISITS-46
 */
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { urlOfHtmlFile } from './check-route-table.mjs';

const X_DEFAULT = 'x-default';
const HELLO_BAND =
  /<div class="rb-sec"><aside class="rb-band rb-hello"[\s\S]*?<\/aside><\/div>/;
const HELLO_MARKER = ' data-hello="off"';

const MATCH_TIMESTAMP = /\bu:\d{13}\b/g;

/** A page of the build with its hello band block and the marker of <html> taken off. */
export function withoutHelloBand(html) {
  return html.replace(HELLO_BAND, '').replace(HELLO_MARKER, '');
}

/** The page without its band and marker, and without the update time of each dehydrated match, which the prerender reads from its clock. */
function comparable(html) {
  return withoutHelloBand(html).replace(MATCH_TIMESTAMP, 'u:0');
}

/**
 * The pages a link may lead to before they are built: none now that the
 * privacy notice exists. The mechanism stays for the next link written ahead of
 * its page; any other link to a page not built is a defect.
 */
export const EXPECTED_PAGES = [];

/**
 * The paths `netlify.toml` relays to another site, each the prefix of its
 * rule: the math site under `/math/`. A link to one of them, or under it,
 * leads to a page this build does not make.
 */
export const PROXIED_PATHS = ['/math/'];

const proxied = (path) =>
  PROXIED_PATHS.some(
    (prefix) => path === prefix.slice(0, -1) || path.startsWith(prefix),
  );

/** The defects of a build, each `{page}: {defect}`, the count of pages checked and of indexable ones, and the summary line. */
export function seoReport({
  pages,
  sitemap,
  files,
  robotsOf,
  indexingOpen,
  origin,
  internalAddresses = /** @type {{ landing: string; internal: string }[]} */ ([]),
}) {
  const internalPaths = new Set(
    internalAddresses.map(({ internal }) => internal),
  );
  const audited = pages.filter(
    ({ file }) => !internalPaths.has(urlOfHtmlFile(file)),
  );
  const read = audited.map(({ file, html }) =>
    readPage(urlOfHtmlFile(file), html),
  );
  const built = new Map(read.map((page) => [page.url, page]));
  const fileSet = new Set(files);
  const sitemapLocs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(
    ([, loc]) => unescapeXml(loc),
  );
  const inSitemap = new Set(sitemapLocs);
  const pathOf = (href) =>
    href.startsWith(origin) ? href.slice(origin.length) || '/' : undefined;

  const defects = [
    ...sharedTextDefects(read, 'title'),
    ...sharedTextDefects(read, 'description'),
    ...read.flatMap((page) => [
      ...canonicalDefects(page, inSitemap, pathOf),
      ...linkDefects(page, built, fileSet, internalPaths),
      ...alternateDefects(page, built, pathOf),
      ...(page.h1Count === 1
        ? []
        : [`${page.url}: ${page.h1Count} h1 headings, one expected`]),
      ...robotsDefects(page, robotsOf),
      ...(page.nulBytes === 0
        ? []
        : [
            `${page.url}: ${page.nulBytes} raw NUL bytes, read as U+FFFD by the HTML parser`,
          ]),
    ]),
    ...internalAddressDefects({
      internalAddresses,
      internalPaths,
      pages,
      read,
      sitemapLocs,
      origin,
    }),
    ...sitemapLocs
      .filter((loc) => !internalPaths.has(pathOfLoc(loc, origin)))
      .filter((loc) => !read.some((page) => page.canonical === loc))
      .map(
        (loc) =>
          `${loc}: in the sitemap, but no built page declares it canonical`,
      ),
  ];
  const indexable = read.filter((page) => page.canonical !== undefined).length;

  return {
    defects,
    checked: read.length,
    indexable,
    summary: `seo: ${read.length} pages checked, ${indexable} indexable and all in the sitemap; indexing ${indexingOpen ? 'open' : 'closed'}`,
  };
}

function pathOfLoc(loc, origin) {
  return loc.startsWith(origin) ? loc.slice(origin.length) || '/' : undefined;
}

function internalAddressDefects({
  internalAddresses,
  internalPaths,
  pages,
  read,
  sitemapLocs,
  origin,
}) {
  const htmlOf = (url) =>
    pages.find(({ file }) => urlOfHtmlFile(file) === url)?.html;
  const keepsOnlyTheBand = ({ landing, internal }) => {
    const html = htmlOf(internal);
    return (
      html !== undefined &&
      !HELLO_BAND.test(html) &&
      html.includes(HELLO_MARKER) &&
      comparable(html) === comparable(htmlOf(landing))
    );
  };

  return [
    ...internalAddresses
      .filter((address) => !keepsOnlyTheBand(address))
      .map(
        ({ landing, internal }) =>
          `${internal}: differs from ${landing} beyond the hello band and its marker`,
      ),
    ...read.flatMap((page) =>
      page.hrefs
        .map((href) => href.replace(/[?#].*$/, '') || '/')
        .filter((path) => internalPaths.has(path))
        .map((path) => `${page.url}: link to internal address ${path}`),
    ),
    ...sitemapLocs
      .filter((loc) => internalPaths.has(pathOfLoc(loc, origin)))
      .map((loc) => `${loc}: internal address in the sitemap`),
  ];
}

function readPage(url, html) {
  const headEnd = html.indexOf('</head>');
  const head = headEnd === -1 ? html : html.slice(0, headEnd);
  const metas = tagsOf(head, 'meta');
  const links = tagsOf(head, 'link');
  const metaNamed = (name) =>
    metas.find((attrs) => attrs.name === name)?.content;
  const title = /<title>([^<]*)<\/title>/.exec(head)?.[1];

  return {
    url,
    lang: /<html\b[^>]*\slang="([^"]*)"/.exec(html)?.[1],
    title: nonEmpty(title),
    description: nonEmpty(metaNamed('description')),
    robots: metaNamed('robots'),
    canonical: links.find((attrs) => attrs.rel === 'canonical')?.href,
    alternates: links
      .filter(
        (attrs) => attrs.rel === 'alternate' && attrs.hreflang !== undefined,
      )
      .map((attrs) => ({ lang: attrs.hreflang, href: attrs.href })),
    hrefs: [
      ...tagsOf(html, 'a').map((attrs) => attrs.href),
      ...links.map((attrs) => attrs.href),
    ].filter((href) => href !== undefined),
    h1Count: [...html.matchAll(/<h1[\s>]/g)].length,
    nulBytes: html.split('\0').length - 1,
  };
}

/** Each opening tag of `name`, its attributes keyed in lowercase, values unescaped. */
function tagsOf(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map(([tag]) =>
    Object.fromEntries(
      [...tag.matchAll(/\s([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [
        key.toLowerCase(),
        unescapeHtml(value),
      ]),
    ),
  );
}

function sharedTextDefects(pages, field) {
  return pages.flatMap((page, index) => {
    if (page[field] === undefined) {
      return [`${page.url}: no ${field}`];
    }
    const first = pages.find(
      (other) => other.lang === page.lang && other[field] === page[field],
    );
    return pages.indexOf(first) < index
      ? [`${page.url}: ${field} shared with ${first.url}`]
      : [];
  });
}

function canonicalDefects(page, inSitemap, pathOf) {
  if (page.canonical === undefined) {
    return [];
  }
  return [
    ...(inSitemap.has(page.canonical)
      ? []
      : [`${page.url}: canonical URL ${page.canonical} is not in the sitemap`]),
    ...(pathOf(page.canonical) === page.url
      ? []
      : [`${page.url}: canonical URL ${page.canonical} names another page`]),
  ];
}

function linkDefects(page, built, files, internalPaths) {
  return page.hrefs
    .filter((href) => href.startsWith('/') && !href.startsWith('//'))
    .map((href) => href.replace(/[?#].*$/, '') || '/')
    .filter(
      (path) =>
        !built.has(path) &&
        !internalPaths.has(path) &&
        !files.has(path.slice(1)) &&
        !EXPECTED_PAGES.includes(path) &&
        !proxied(path),
    )
    .map(
      (path) => `${page.url}: link to ${path} leads to no built page or file`,
    );
}

function alternateDefects(page, built, pathOf) {
  return page.alternates.flatMap(({ lang, href }) => {
    const target = built.get(pathOf(href));
    if (target === undefined) {
      return [`${page.url}: alternate ${lang} ${href} leads to no built page`];
    }
    const linksBack = target.alternates.some(
      (alternate) =>
        alternate.lang !== X_DEFAULT && pathOf(alternate.href) === page.url,
    );
    return lang === X_DEFAULT || linksBack
      ? []
      : [`${page.url}: alternate ${lang} ${href} does not link back`];
  });
}

function robotsDefects(page, robotsOf) {
  const expected = robotsOf(page.canonical !== undefined);
  return page.robots === expected
    ? []
    : [`${page.url}: robots '${page.robots}', expected '${expected}'`];
}

function nonEmpty(text) {
  return text === undefined || text.trim() === '' ? undefined : text;
}

function unescapeHtml(text) {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function unescapeXml(text) {
  return unescapeHtml(text.replace(/&apos;/g, "'"));
}

async function filesUnder(directory) {
  if (!existsSync(directory)) {
    return [];
  }
  const entries = await readdir(directory, {
    recursive: true,
    withFileTypes: true,
  });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      relative(directory, join(entry.parentPath, entry.name))
        .split(sep)
        .join('/'),
    );
}

async function main() {
  const app = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const source = join(app, 'src');
  const client = join(app, 'dist/client');

  const { INDEXING_OPEN, robotsOf } = await import(
    join(source, 'seo/index.ts')
  );
  const { SITE_ORIGIN, urlScheme } = await import(
    join(source, 'routing/scheme.ts')
  );
  const { buildUrl, landingPages } = await import(
    join(source, 'routing/url-scheme/index.ts')
  );
  const { internalAddressOf } = await import(
    join(source, 'hello-visits/index.ts')
  );

  const files = await filesUnder(client);
  const pages = await Promise.all(
    files
      .filter((file) => file.endsWith('.html'))
      .map(async (file) => ({
        file,
        html: await readFile(join(client, file), 'utf8'),
      })),
  );
  const report = seoReport({
    pages,
    sitemap: await readFile(join(client, 'sitemap.xml'), 'utf8'),
    files,
    robotsOf: (indexable) => robotsOf(indexable),
    indexingOpen: INDEXING_OPEN,
    origin: SITE_ORIGIN,
    internalAddresses: landingPages(urlScheme)
      .map((page) => buildUrl(urlScheme, page))
      .map((landing) => ({ landing, internal: internalAddressOf(landing) })),
  });

  if (report.defects.length > 0) {
    for (const defect of report.defects) {
      console.error(defect);
    }
    process.exit(1);
  }
  console.log(report.summary);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await main();
}
