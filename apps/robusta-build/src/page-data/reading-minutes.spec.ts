import { describe, expect, it } from 'vitest';
import { readingMinutes } from './reading-minutes.ts';

const words = (count: number) => Array(count).fill('word').join(' ');

describe('readingMinutes', () => {
  it('is the number of words over 200, rounded up', () => {
    expect(readingMinutes(`<p>${words(200)}</p>`)).toBe(1);
    expect(readingMinutes(`<p>${words(201)}</p>`)).toBe(2);
    expect(readingMinutes(`<p>${words(3000)}</p>`)).toBe(15);
  });

  it('counts words after the tags are dropped, code included', () => {
    const html = `<p><strong>${words(100)}</strong></p>\n<pre class="sk-console"><code>${words(101)}</code></pre>`;

    expect(readingMinutes(html)).toBe(2);
  });

  it('is one minute for a text with no word, an image alone included', () => {
    expect(readingMinutes('')).toBe(1);
    expect(
      readingMinutes('<p><img src="/a.png" alt="a long alt text"></p>'),
    ).toBe(1);
  });
});
