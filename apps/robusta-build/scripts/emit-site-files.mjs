/**
 * Writes `dist/client/sitemap.xml` and `dist/client/robots.txt`, after
 * `vite build`, which empties that directory. Loads the `.ts` seams under `src`
 * through Node type stripping; a corpus or scheme violation, thrown by
 * `contentUrls`, fails it.
 *
 * Design: features/__done/pyramid-v2-epic/__done/seo-excellence/seo-excellence.design.md
 * Requirements: R-SEOEXCELLENCE-41, R-SEOEXCELLENCE-42, R-SEOEXCELLENCE-43
 * Design: features/leavelist/leavelist.design.md
 * Requirements: R-LEAVELIST-23
 * Design: features/__done/pyramid-v2-epic/pyramid-v2.fix.md
 * Requirements: FIX-PYRAMID-3
 */
import { writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const LISTING_KINDS = ['blog-home', 'category'];

/** The content of deploy-commit.txt, the built commit, or undefined when COMMIT_REF is unset. */
export function deployCommitFile(commitRef) {
  const sha = commitRef?.trim();
  return sha ? `${sha}\n` : undefined;
}

/** The sitemap of the indexable pages, landing pages, product pages, site pages then content URLs, robots.txt, and the summary line counting the pages by kind. */
export function siteFiles({
  landings,
  products = [],
  sitePages = /** @type {unknown[]} */ ([]),
  content,
  articles,
  seo,
}) {
  const pages = [...landings, ...products, ...sitePages, ...content];
  const indexable = pages.filter((page) => seo.isIndexable(page, articles));
  const count = (kinds) =>
    indexable.filter((page) => kinds.includes(page.kind)).length;

  return {
    sitemap: seo.sitemapXml(seo.sitemapEntries(pages, articles)),
    robots: seo.robotsTxt(),
    summary: `site files: sitemap.xml lists ${indexable.length} indexable pages (${count(['landing'])} landing pages, ${count(['product'])} product pages, ${count(['site-page'])} site pages, ${count(LISTING_KINDS)} listing pages, ${count(['article'])} articles), robots.txt names it`,
  };
}

async function main() {
  const app = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const source = join(app, 'src');
  const client = join(app, 'dist/client');

  const { landingPages, productPages, sitePages } = await import(
    join(source, 'routing/url-scheme/index.ts')
  );
  const { urlScheme } = await import(join(source, 'routing/scheme.ts'));
  const { contentUrls } = await import(join(source, 'routing/content-urls.ts'));
  const { getArticleIndex } = await import(
    join(source, 'content/article-index.ts')
  );
  const seo = await import(join(source, 'seo/index.ts'));

  const { sitemap, robots, summary } = siteFiles({
    landings: landingPages(urlScheme),
    products: productPages(urlScheme),
    sitePages: sitePages(urlScheme),
    content: await contentUrls(),
    articles: await getArticleIndex(),
    seo,
  });
  await writeFile(join(client, 'sitemap.xml'), sitemap, 'utf8');
  await writeFile(join(client, 'robots.txt'), robots, 'utf8');
  const deployCommit = deployCommitFile(process.env.COMMIT_REF);
  if (deployCommit !== undefined)
    await writeFile(join(client, 'deploy-commit.txt'), deployCommit, 'utf8');
  console.log(summary);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await main();
}
