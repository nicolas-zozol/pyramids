import { describe, expect, it } from 'vitest';
import type { CorpusAdvice } from './contract.ts';
import { describeCorpusAdvice } from './describe-corpus-advice.ts';

const CASES: [CorpusAdvice, string[]][] = [
  [{ code: 'missing-summary', path: 'a.md' }, ['a.md']],
  [{ code: 'long-summary', path: 'b.md', length: 200 }, ['b.md', '200', '160']],
  [{ code: 'missing-image', path: 'c.md' }, ['c.md']],
  [
    { code: 'small-image', path: 'd.md', width: 800, height: 500 },
    ['d.md', '800 x 500', '1024 x 640'],
  ],
  [{ code: 'small-image', path: 'e.md' }, ['e.md', 'cannot be read']],
];

describe('describeCorpusAdvice', () => {
  for (const [advice, named] of CASES) {
    it(`names the file and the size or length at fault for ${advice.code} on ${advice.path}`, () => {
      const line = describeCorpusAdvice(advice);

      for (const text of named) {
        expect(line).toContain(text);
      }
      expect(line).not.toContain('\n');
    });
  }
});
