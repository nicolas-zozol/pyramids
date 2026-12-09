import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkCorpus } from './check-corpus.mjs';

const ADVICE = [
  { code: 'missing-summary', path: 'a.md' },
  { code: 'small-image', path: 'b.md', width: 800, height: 500 },
];

function contentOf(advice: { path: string }[]) {
  return {
    getCorpusAdvice: async () => advice,
    describeCorpusAdvice: (item: { path: string }) => `advice on ${item.path}`,
  };
}

describe('checkCorpus', () => {
  it('prints one line per advice, then their count, and exits 0', async () => {
    expect(await checkCorpus(contentOf(ADVICE))).toEqual({
      exitCode: 0,
      out: ['advice on a.md', 'advice on b.md', 'corpus: 2 advice'],
      err: [],
    });
  });

  it('says there is no advice, and exits 0', async () => {
    expect(await checkCorpus(contentOf([]))).toEqual({
      exitCode: 0,
      out: ['corpus: no advice'],
      err: [],
    });
  });

  it('exits 1 on a corpus violation, printing what the content seam threw', async () => {
    const result = await checkCorpus({
      ...contentOf(ADVICE),
      getCorpusAdvice: async () => {
        throw new Error('The article corpus breaks its schema:\n  - a.md: x');
      },
    });

    expect(result.exitCode).toBe(1);
    expect(result.out).toEqual([]);
    expect(result.err.join('\n')).toContain('a.md: x');
  });
});

describe('the build', () => {
  it('runs check:corpus once, right after check:translations', async () => {
    const manifest = JSON.parse(
      await readFile(resolve(process.cwd(), 'package.json'), 'utf8'),
    ) as { scripts: Record<string, string> };
    const steps = manifest.scripts.build.split('&&').map((step) => step.trim());

    expect(manifest.scripts['check:corpus']).toBe(
      'node scripts/check-corpus.mjs',
    );
    expect(steps.filter((step) => step === 'yarn check:corpus')).toHaveLength(
      1,
    );
    expect(steps.indexOf('yarn check:corpus')).toBe(
      steps.indexOf('yarn check:translations') + 1,
    );
  });

  it('declares image-size among its dependencies', async () => {
    const manifest = JSON.parse(
      await readFile(resolve(process.cwd(), 'package.json'), 'utf8'),
    ) as { dependencies: Record<string, string> };

    expect(manifest.dependencies['image-size']).toBe('^2.3.0');
  });
});
