import { describe, expect, it } from 'vitest';
import { excerptText } from './excerpt-text.ts';

describe('excerptText', () => {
  it('drops the marks and keeps their text', () => {
    expect(
      excerptText('Only invest your *fun money* with [a host](https://x.io).'),
    ).toBe('Only invest your fun money with a host.');
  });

  it('joins lines and paragraphs by one space, and never cuts', () => {
    const long = 'word '.repeat(60);

    expect(excerptText('A first line\nand a second.\n\nA paragraph.')).toBe(
      'A first line and a second. A paragraph.',
    );
    expect(excerptText(long)).toBe(long.trim());
  });
});
