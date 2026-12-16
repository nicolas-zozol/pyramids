/**
 * Writes `dist/client/llms.txt`, the site in one short Markdown file for a
 * language model (https://llmstxt.org), and `dist/client/llms-full.txt`, the
 * same file followed by the documentation of RB Compound, read from the `main`
 * branch of its repository. The short file is `content/llms.md`, its articles
 * filled in from the corpus. Runs last in the build, the only step that needs
 * the network: a document that does not answer fails it.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPOSITORY = 'robusta-build/rb-compound';
const DOCUMENTS = ['README.md', 'docs/agents.md', 'docs/boss.md'];
const ARTICLES = '{articles}';
const IMAGE = /\.(png|jpe?g|webp|gif|svg)$/i;
/** Fenced blocks and inline code, whose brackets are not links. */
const CODE = /(```[\s\S]*?```|`[^`\n]*`)/;

/** The address of a document of RB Compound, as its repository shows it and as raw Markdown. */
export const pageOf = (path) =>
  `https://github.com/${REPOSITORY}/blob/main/${path}`;
export const rawOf = (path) =>
  `https://raw.githubusercontent.com/${REPOSITORY}/main/${path}`;

/** The short file: the template with one line per article, `{ title, url, summary }`, in place of `{articles}`. */
export function llmsTxt(template, articles) {
  if (!template.includes(ARTICLES))
    throw new Error(`content/llms.md has no ${ARTICLES} line`);
  const lines = articles.map(
    ({ title, url, summary }) =>
      `- [${title}](${url})${summary ? `: ${summary}` : ''}`,
  );
  return template.replace(ARTICLES, () => lines.join('\n'));
}

/** The document with every link relative to `page` made absolute, code left as it is, an image served raw. */
export function absoluteLinks(markdown, page) {
  return markdown
    .split(CODE)
    .map((part, i) =>
      i % 2 === 1
        ? part
        : part.replace(/\]\(([^)\s]+)\)/g, (_, target) => {
            const { href } = new URL(target, page);
            return `](${IMAGE.test(href) ? href.replace('/blob/', '/raw/') : href})`;
          }),
    )
    .join('');
}

/** The long file: the short one, then each document, `{ path, markdown }`, under the address it comes from. */
export function llmsFullTxt(short, documents) {
  return [
    short.trimEnd(),
    ...documents.map(
      ({ path, markdown }) =>
        `Source: ${pageOf(path)}\n\n${absoluteLinks(markdown, pageOf(path)).trim()}`,
    ),
  ]
    .join('\n\n---\n\n')
    .concat('\n');
}

/** The Markdown at `url`, asked `attempts` times before it fails with the last cause. */
export async function readMarkdown(
  url,
  { fetchImpl = globalThis.fetch, attempts = 3, pauseMs = 2_000 } = {},
) {
  let cause = '';
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (attempt > 1) await wait(pauseMs);
    try {
      const response = await fetchImpl(url, {
        signal: AbortSignal.timeout(10_000),
      });
      const text = await response.text();
      if (response.status === 200 && text.startsWith('# ')) return text;
      cause =
        response.status === 200
          ? 'the answer does not open on a title'
          : `status ${response.status}`;
    } catch (error) {
      cause = error instanceof Error ? error.message : String(error);
    }
  }
  throw new Error(`llms-full.txt: ${url} did not answer: ${cause}`);
}

async function main() {
  const app = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const source = join(app, 'src');
  const client = join(app, 'dist/client');

  const { buildUrl } = await import(
    join(source, 'routing/url-scheme/index.ts')
  );
  const { urlScheme } = await import(join(source, 'routing/scheme.ts'));
  const { getArticleIndex, getExcerptText } = await import(
    join(source, 'content/article-index.ts')
  );
  const { absoluteUrl } = await import(join(source, 'seo/index.ts'));

  const articles = (await getArticleIndex())
    .filter(({ locale }) => locale === urlScheme.defaultLocale)
    .map((article) => ({
      title: article.title,
      url: absoluteUrl(buildUrl(urlScheme, { kind: 'article', ...article })),
      summary: getExcerptText(article),
    }));
  const short = llmsTxt(
    await readFile(join(app, 'content/llms.md'), 'utf8'),
    articles,
  );
  await writeFile(join(client, 'llms.txt'), short, 'utf8');

  const documents = await Promise.all(
    DOCUMENTS.map(async (path) => ({
      path,
      markdown: await readMarkdown(rawOf(path)),
    })),
  );
  const full = llmsFullTxt(short, documents);
  await writeFile(join(client, 'llms-full.txt'), full, 'utf8');
  console.log(
    `llms files: llms.txt lists ${articles.length} articles, ${Buffer.byteLength(short)} bytes; llms-full.txt adds ${documents.length} documents of ${REPOSITORY}, ${Buffer.byteLength(full)} bytes`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await main();
}
