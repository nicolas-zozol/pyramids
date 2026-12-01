/**
 * The audit of AC-CSSJSWEIGHT-1 and AC-CSSJSWEIGHT-4 on the pages the prerender
 * wrote under `dist/client`: a page other than the Landing pages and the RB
 * Compound pages must not link the sections sheet, and a script a page
 * downloads over 100 KB raw must be cited in `### Scripts over 100 KB` of the
 * README. One line per defect, exit 1 on any. Runs after `check-seo.mjs`.
 *
 * Design: features/performance-epic/css-js-weight/css-js-weight.design.md
 * Requirements: R-CSSJSWEIGHT-21, R-CSSJSWEIGHT-22, R-CSSJSWEIGHT-23
 * Design: features/micro-intro-visits/micro-intro-visits.design.md
 * Requirements: R-HELLOVISITS-45
 */
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { internalAddressOf } from '../src/hello-visits/index.ts';
import { urlOfHtmlFile } from './check-route-table.mjs';

const HEAVY_SCRIPT_BYTES = 100_000;
const SECTIONS_SHEET = /\/rb-compound-sections-[A-Za-z0-9_-]{8}\.css/;
const SECTIONS_PAGES = new Set([
  '/',
  '/fr',
  '/es',
  '/rb-compound',
  '/fr/rb-compound',
  '/es/rb-compound',
  ...['/', '/fr', '/es'].map(internalAddressOf),
]);
const KEPT_HEADING = '### Scripts over 100 KB';

/** The defects of the pages and scripts, and the scripts over 100 KB raw. */
export function pageAssetsReport({ pages, scripts, keptScripts }) {
  const heavyScripts = scripts.filter(
    ({ rawBytes }) => rawBytes > HEAVY_SCRIPT_BYTES,
  );
  const defects = [
    ...pages
      .filter(
        ({ url, html }) =>
          !SECTIONS_PAGES.has(url) && SECTIONS_SHEET.test(html),
      )
      .map(({ url }) => `${url}: links rb-compound-sections.css`),
    ...heavyScripts
      .filter(({ name }) => !keptScripts.includes(name))
      .map(
        ({ name, rawBytes }) =>
          `${name}.js: ${rawBytes} bytes raw, no cause in README`,
      ),
  ];
  return { defects, heavyScripts };
}

/** The JS files a page names by `<script src>` and `<link rel="modulepreload">`, relative to `dist/client`. */
export function scriptsOfPage(html) {
  const hrefs = [...html.matchAll(/<(script|link)\b[^>]*>/g)]
    .filter(([tag, name]) =>
      name === 'script' ? true : /\brel="modulepreload"/.test(tag),
    )
    .map(([tag, name]) =>
      tag.match(
        new RegExp(`\\b${name === 'script' ? 'src' : 'href'}="([^"]*)"`),
      ),
    )
    .filter((found) => found !== null)
    .map((found) => found[1].replace(/^\//, ''));
  return [...new Set(hrefs.filter((href) => href.endsWith('.js')))];
}

/** The names cited between backticks in `### Scripts over 100 KB`, a `.js` suffix dropped. */
export function keptScriptsOf(readme) {
  const start = readme.indexOf(KEPT_HEADING);
  if (start === -1) {
    return [];
  }
  const body = readme.slice(start + KEPT_HEADING.length);
  const end = body.search(/^#{1,3} /m);
  const section = end === -1 ? body : body.slice(0, end);
  return [...section.matchAll(/`([^`]+)`/g)].map(([, name]) =>
    name.replace(/\.js$/, ''),
  );
}

/** `assets/index-ZqNySrtn.js` as `index`: the 8-character hash comes off, never a cut at the first dash. */
function chunkName(file) {
  return file
    .split('/')
    .at(-1)
    .replace(/-[A-Za-z0-9_-]{8}\.js$/, '');
}

async function htmlFilesUnder(directory) {
  const entries = await readdir(directory, {
    recursive: true,
    withFileTypes: true,
  });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .map((entry) =>
      relative(directory, join(entry.parentPath, entry.name))
        .split(sep)
        .join('/'),
    );
}

async function main() {
  const app = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const client = join(app, 'dist/client');

  const pages = await Promise.all(
    (await htmlFilesUnder(client)).map(async (file) => ({
      url: urlOfHtmlFile(file),
      html: await readFile(join(client, file), 'utf8'),
    })),
  );
  const files = [...new Set(pages.flatMap(({ html }) => scriptsOfPage(html)))];
  const scripts = await Promise.all(
    files.map(async (file) => {
      const bytes = await readFile(join(client, file));
      return {
        name: chunkName(file),
        rawBytes: bytes.length,
        gzipBytes: gzipSync(bytes).length,
      };
    }),
  );
  const report = pageAssetsReport({
    pages,
    scripts,
    keptScripts: keptScriptsOf(await readFile(join(app, 'README.md'), 'utf8')),
  });

  if (report.defects.length > 0) {
    for (const defect of report.defects) {
      console.error(defect);
    }
    process.exit(1);
  }
  const heavy = report.heavyScripts.map(
    ({ name, rawBytes, gzipBytes }) =>
      `${name} ${rawBytes} raw ${gzipBytes} gzip`,
  );
  console.log(
    `page-assets: ${pages.length} pages, ${heavy.length} scripts over 100 KB (${heavy.join(', ')})`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await main();
}
