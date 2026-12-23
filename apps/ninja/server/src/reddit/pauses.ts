import type { Pool } from 'pg';
import { addDays } from './days.ts';
import { RemovalRejected, type Pause, type Pauses } from './types.ts';

interface RemovalRow {
  removed_on: string;
  reason: string;
  resume_on: string;
}

const ACTIVE = `SELECT removed_on::text, reason, resume_on::text FROM reddit_removal
  WHERE place_id = $1 AND resume_on > $2::date ORDER BY removed_on DESC, id DESC`;

/** The pauses of the places after a moderation removal, derived at each read from the removals and the day. */
export function createPauses(pool: Pool, today: () => string): Pauses {
  async function of(placeId: number): Promise<Pause | undefined> {
    const { rows } = await pool.query<RemovalRow>(ACTIVE, [placeId, today()]);
    if (rows.length === 0) {
      return undefined;
    }
    const until = rows.map((row) => row.resume_on).reduce((a, b) => (a > b ? a : b));
    return { until, reason: rows[0].reason, removedOn: rows[0].removed_on };
  }
  return {
    async pausedPlaceIds() {
      const { rows } = await pool.query<{ place_id: number }>(
        'SELECT DISTINCT place_id FROM reddit_removal WHERE resume_on > $1::date ORDER BY place_id',
        [today()],
      );
      return rows.map((row) => row.place_id);
    },
    of,
    async report(place, removal) {
      if (place.platform !== 'reddit') {
        throw new RemovalRejected('not-a-subreddit');
      }
      const day = today();
      if (removal.removedOn > day) {
        throw new RemovalRejected('removal-date-in-future');
      }
      const until = removal.until ?? addDays(removal.removedOn, 14);
      if (until < day) {
        throw new RemovalRejected('resume-date-in-past');
      }
      await pool.query(
        'INSERT INTO reddit_removal (place_id, removed_on, reason, resume_on) VALUES ($1, $2::date, $3, $4::date)',
        [place.id, removal.removedOn, removal.reason, until],
      );
      return (await of(place.id)) ?? { until, reason: removal.reason, removedOn: removal.removedOn };
    },
  };
}
