import type { Ratio } from '../places/index.ts';
import type { PlacePublication } from '../tasks/index.ts';

export const REQUIRED = 15;

/** The publications without link since the last one with a link, capped at 15. */
export function ratioOf(publications: PlacePublication[]): Ratio {
  const lastLink = publications.map((publication) => publication.hasLink).lastIndexOf(true);
  const count = publications.length - (lastLink + 1);
  return { count: Math.min(count, REQUIRED), required: REQUIRED };
}
