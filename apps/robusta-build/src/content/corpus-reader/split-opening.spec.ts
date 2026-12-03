import { describe, expect, it } from 'vitest';
import { splitOpening } from './split-opening.ts';

describe('splitOpening', () => {
  it('cuts the content at its first separator, the opening block on one side and the text on the other', () => {
    expect(splitOpening('\nThe lede.\n\n---\n\nThe text.\n')).toEqual({
      excerpt: '\nThe lede.\n\n',
      text: '\n\nThe text.\n',
    });
  });

  it('has no opening block and keeps the whole content as its text when there is no separator', () => {
    expect(splitOpening('\nThe text.\n')).toEqual({ text: '\nThe text.\n' });
  });

  it('keeps the separators after the first in the text', () => {
    const { text } = splitOpening('Lede.\n\n---\n\nOne.\n\n---\n\nTwo.');

    expect(text).toBe('\n\nOne.\n\n---\n\nTwo.');
  });

  it('cuts in the middle of a line, as gray-matter does', () => {
    expect(splitOpening('Lede --- text')).toEqual({
      excerpt: 'Lede ',
      text: ' text',
    });
  });
});
