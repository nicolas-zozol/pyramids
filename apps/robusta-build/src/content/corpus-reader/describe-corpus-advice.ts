import type { CorpusAdvice } from './contract.ts';

/** One line naming the file to open, and the size or the length at fault. */
export function describeCorpusAdvice(advice: CorpusAdvice): string {
  switch (advice.code) {
    case 'missing-summary':
      return `${advice.path}: the article has no summary: write one before the first --- of its content`;
    case 'long-summary':
      return `${advice.path}: the summary is ${advice.length} characters, over the 160 it asks for`;
    case 'missing-image':
      return `${advice.path}: the article declares no image`;
    case 'small-image':
      return advice.width === undefined || advice.height === undefined
        ? `${advice.path}: the dimensions of its image cannot be read, and it asks for 1024 x 640 at least`
        : `${advice.path}: its image is ${advice.width} x ${advice.height}, under the 1024 x 640 it asks for`;
  }
}
