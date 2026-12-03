/**
 * Prints the advice on the corpus, once per build: one line per article that has
 * no summary, a summary over 160 characters, no image or a small one, then their
 * count. Advice fails nothing; a corpus violation, thrown by the article index,
 * does. Loads the `.ts` seams under `src` through Node type stripping.
 *
 * Design: features/article-pages/article-pages.design.md
 * Requirements: R-ARTICLECOVER-06
 */
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/**
 * The lines to print and the exit code, from the site's content API.
 * @template Advice
 * @param {{
 *   getCorpusAdvice: () => Promise<readonly Advice[]>,
 *   describeCorpusAdvice: (advice: Advice) => string,
 * }} content
 * @returns {Promise<{ exitCode: 0 | 1, out: string[], err: string[] }>}
 */
export async function checkCorpus(content) {
  let advice;
  try {
    advice = await content.getCorpusAdvice();
  } catch (error) {
    return {
      exitCode: 1,
      out: [],
      err: [error instanceof Error ? error.message : String(error)],
    };
  }

  return {
    exitCode: 0,
    out: [
      ...advice.map((item) => content.describeCorpusAdvice(item)),
      countOf(advice.length),
    ],
    err: [],
  };
}

/** @param {number} count */
function countOf(count) {
  return count === 0 ? 'corpus: no advice' : `corpus: ${count} advice`;
}

async function main() {
  const app = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const source = join(app, 'src');

  const { getCorpusAdvice } = await import(
    join(source, 'content/article-index.ts')
  );
  const { describeCorpusAdvice } = await import(
    join(source, 'content/corpus-reader/index.ts')
  );

  const { exitCode, out, err } = await checkCorpus({
    getCorpusAdvice,
    describeCorpusAdvice,
  });

  for (const line of out) {
    console.log(line);
  }
  for (const line of err) {
    console.error(line);
  }
  process.exit(exitCode);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await main();
}
