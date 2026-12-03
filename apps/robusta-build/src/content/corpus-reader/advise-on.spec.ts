import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { article, writeCorpus } from '../../test-support/corpus-fixture.ts';
import { adviseOn } from './advise-on.ts';
import type { CorpusSpec } from './contract.ts';
import { readCorpus } from './read-corpus.ts';

/** The signature and the header chunk of a PNG: all `image-size` reads. */
function png(width: number, height: number): Buffer {
  const header = Buffer.alloc(25);
  Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(header);
  header.writeUInt32BE(width, 16);
  header.writeUInt32BE(height, 20);
  return header;
}

const FRONT = (name: string, extra = '') =>
  `title: '${name}'\nlocale: 'en'\ndate: '2022-01-20'\nauthor: 'Nina'\npublished: true\n${extra}`;

async function corpusOf(
  files: Record<string, string>,
  images: Record<string, Buffer> = {},
): Promise<CorpusSpec> {
  const root = await writeCorpus(files);
  for (const [path, bytes] of Object.entries(images)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), bytes);
  }
  return { root, localeFrom: 'frontmatter' };
}

async function advice(corpus: CorpusSpec) {
  const { articles } = await readCorpus(corpus);
  return adviseOn(corpus, articles);
}

describe('adviseOn', () => {
  it('advises nothing on an article with a short summary and a large enough image', async () => {
    const corpus = await corpusOf(
      { 'a.md': article(FRONT('A', 'image: ./a.png')) },
      { 'a.png': png(1024, 640) },
    );

    expect(await advice(corpus)).toEqual([]);
  });

  it('advises a missing summary on an article without a separator', async () => {
    const corpus = await corpusOf(
      { 'a.md': article(FRONT('A', 'image: ./a.png'), { excerpt: null }) },
      { 'a.png': png(2000, 1000) },
    );

    expect(await advice(corpus)).toEqual([
      { code: 'missing-summary', path: 'a.md' },
    ]);
  });

  it('measures the summary as plain text, advising over 160 characters and not at 160', async () => {
    const corpus = await corpusOf(
      {
        'long.md': article(FRONT('Long', 'image: ./a.png'), {
          excerpt: `*${'a'.repeat(160)}*b`,
        }),
        'exact.md': article(FRONT('Exact', 'image: ./a.png'), {
          excerpt: `**${'a'.repeat(160)}**`,
        }),
      },
      { 'a.png': png(1024, 640) },
    );

    expect(await advice(corpus)).toEqual([
      { code: 'long-summary', path: 'long.md', length: 161 },
    ]);
  });

  it('advises a missing image, and a small one by its dimensions', async () => {
    const corpus = await corpusOf(
      {
        'none.md': article(FRONT('None')),
        'narrow.md': article(FRONT('Narrow', 'image: ./n.png')),
        'flat.md': article(FRONT('Flat', 'image: ./f.png')),
      },
      { 'n.png': png(1023, 900), 'f.png': png(2000, 639) },
    );

    expect(await advice(corpus)).toEqual(
      expect.arrayContaining([
        { code: 'missing-image', path: 'none.md' },
        { code: 'small-image', path: 'narrow.md', width: 1023, height: 900 },
        { code: 'small-image', path: 'flat.md', width: 2000, height: 639 },
      ]),
    );
  });

  it('advises a small image without dimensions when the file cannot be read, and never throws', async () => {
    const corpus = await corpusOf(
      {
        'junk.md': article(FRONT('Junk', 'image: ./junk.png')),
        'gone.md': article(FRONT('Gone', 'image: ./gone.png')),
      },
      { 'junk.png': Buffer.from('not an image') },
    );

    expect(await advice(corpus)).toEqual(
      expect.arrayContaining([
        { code: 'small-image', path: 'junk.md' },
        { code: 'small-image', path: 'gone.md' },
      ]),
    );
  });

  it('does not measure an external image', async () => {
    const corpus = await corpusOf({
      'a.md': article(FRONT('A', 'image: https://example.com/a.png')),
    });

    expect(await advice(corpus)).toEqual([]);
  });

  it('answers in the order of the articles given', async () => {
    const corpus = await corpusOf({
      'a.md': article(FRONT('A'), { excerpt: null }),
      'b.md': article(FRONT('B'), { excerpt: null }),
    });
    const { articles } = await readCorpus(corpus);

    const reversed = await adviseOn(corpus, [...articles].reverse());

    expect(reversed.map((item) => item.path)).toEqual([
      ...[...articles].reverse().flatMap(({ path }) => [path, path]),
    ]);
  });
});
