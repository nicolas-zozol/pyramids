import { join, resolve } from 'node:path';
import { imageSizeFromFile } from 'image-size/fromFile';
import { corpusAssetPath } from './asset-reference.ts';
import type { ArticleEntry, CorpusAdvice, CorpusSpec } from './contract.ts';
import { excerptText } from './excerpt-text.ts';

const MAX_SUMMARY_LENGTH = 160;
const MIN_IMAGE_WIDTH = 1024;
const MIN_IMAGE_HEIGHT = 640;

/** What the build advises on the published `articles`, in the order given: summaries and covers; an unreadable image is advice, never a throw. */
export async function adviseOn(
  corpus: CorpusSpec,
  articles: readonly ArticleEntry[],
): Promise<CorpusAdvice[]> {
  const advice = await Promise.all(
    articles.map((article) => adviceOn(corpus, article)),
  );
  return advice.flat();
}

async function adviceOn(
  corpus: CorpusSpec,
  article: ArticleEntry,
): Promise<CorpusAdvice[]> {
  return [...summaryAdvice(article), ...(await imageAdvice(corpus, article))];
}

function summaryAdvice(article: ArticleEntry): CorpusAdvice[] {
  const { path, excerpt } = article;
  if (excerpt === undefined) {
    return [{ code: 'missing-summary', path }];
  }
  const length = excerptText(excerpt).length;
  return length > MAX_SUMMARY_LENGTH
    ? [{ code: 'long-summary', path, length }]
    : [];
}

async function imageAdvice(
  corpus: CorpusSpec,
  article: ArticleEntry,
): Promise<CorpusAdvice[]> {
  const { path, image } = article;
  if (image === undefined) {
    return [{ code: 'missing-image', path }];
  }
  const relative = corpusAssetPath(path, image);
  if (relative === undefined) {
    return [];
  }
  const file = join(resolve(process.cwd(), corpus.root), relative);
  try {
    const { width, height } = await imageSizeFromFile(file);
    return width >= MIN_IMAGE_WIDTH && height >= MIN_IMAGE_HEIGHT
      ? []
      : [{ code: 'small-image', path, width, height }];
  } catch {
    return [{ code: 'small-image', path }];
  }
}
