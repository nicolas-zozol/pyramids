const SEPARATOR = '---';

/**
 * The one cut of an article's content: the opening block before the first
 * `---`, and the text after it. The cut is made wherever the separator is
 * found, even in the middle of a line, as `gray-matter` does. Without a `---`
 * there is no opening block and the text is the whole content.
 */
export function splitOpening(content: string): {
  excerpt?: string;
  text: string;
} {
  const index = content.indexOf(SEPARATOR);
  if (index === -1) {
    return { text: content };
  }
  return {
    excerpt: content.slice(0, index),
    text: content.slice(index + SEPARATOR.length),
  };
}
