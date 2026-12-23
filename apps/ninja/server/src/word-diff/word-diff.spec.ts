import { describe, expect, it } from 'vitest';
import { createWordDiffer } from './index.ts';

const differ = createWordDiffer();

// R-FORUMREPLY-85, R-FORUMREPLY-86
describe('WordDiffer.compare', () => {
  it('gives 0 and one same op for identical texts', () => {
    const diff = differ.compare('un deux  trois', 'un deux trois');
    expect(diff.retouchedPct).toBe(0);
    expect(diff.ops).toEqual([{ op: 'same', text: 'un deux trois' }]);
  });

  it('keeps case and punctuation: a word with a comma is another word', () => {
    const diff = differ.compare('Bonjour tout le monde', 'Bonjour, tout le monde');
    expect(diff.ops).toEqual([
      { op: 'removed', text: 'Bonjour' },
      { op: 'added', text: 'Bonjour,' },
      { op: 'same', text: 'tout le monde' },
    ]);
  });

  it('computes 100 x (removed + added) / (draft words + added), rounded', () => {
    // draft 4 words, one replaced: removed 1, added 1 -> 100 * 2 / 5 = 40
    const diff = differ.compare('a b c d', 'a x c d');
    expect(diff.retouchedPct).toBe(40);
    expect(diff.ops).toEqual([
      { op: 'same', text: 'a' },
      { op: 'removed', text: 'b' },
      { op: 'added', text: 'x' },
      { op: 'same', text: 'c d' },
    ]);
  });

  it('rounds to the nearest integer', () => {
    // draft 3 words, one removed: 100 * 1 / 3 = 33.33
    expect(differ.compare('a b c', 'a c').retouchedPct).toBe(33);
    // draft 6 words, one added: 100 * 1 / 7 = 14.28
    expect(differ.compare('a b c d e f', 'a b c d e f g').retouchedPct).toBe(14);
  });

  it('is 0 for two empty texts, 100 for an empty draft and a published text', () => {
    expect(differ.compare('', '   ').retouchedPct).toBe(0);
    expect(differ.compare('', '').ops).toEqual([]);
    const fromEmpty = differ.compare('', 'hello there');
    expect(fromEmpty.retouchedPct).toBe(100);
    expect(fromEmpty.ops).toEqual([{ op: 'added', text: 'hello there' }]);
  });

  it('is 100 when nothing is kept and the draft is replaced word for word', () => {
    expect(differ.compare('a b', 'c d').retouchedPct).toBe(Math.round((100 * 4) / 4));
  });
});
