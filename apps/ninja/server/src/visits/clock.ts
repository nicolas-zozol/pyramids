import type { Clock, Day } from './types.ts';

const PARIS = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The Paris day of an instant. */
export const parisDay = (at: Date): Day => PARIS.format(at);

/** The clock of the app: today in Europe/Paris. */
export function createClock(now: () => Date = () => new Date()): Clock {
  return { today: () => parisDay(now()) };
}
