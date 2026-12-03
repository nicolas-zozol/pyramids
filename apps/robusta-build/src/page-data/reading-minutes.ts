const WORDS_PER_MINUTE = 200;

/** `max(1, ceil(words / 200))`, the words being the blank-free runs of the html once its tags are dropped, code included. */
export function readingMinutes(html: string): number {
  const text = html.replace(/<[^>]*>/g, '');
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
