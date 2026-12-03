import type { Pool, PoolClient } from 'pg';
import { createPlaceBook } from '../places/index.ts';
import { createReddit } from '../reddit/index.ts';
import { createSiteBook } from '../sites/index.ts';
import { createStyleExamples } from '../style-examples/index.ts';
import { createPublicationLog, createTasks } from '../tasks/index.ts';
import { createClock, createVisits, type Clock } from '../visits/index.ts';

/** The packages of the app on one pool, as start.ts wires them; the sitemap deadline is short, the auth disabled. */
export function wiring(pool: Pool, clock: Clock = createClock()) {
  const reddit = createReddit({ pool, publications: createPublicationLog(pool), today: clock.today });
  const placesOn = (db: Pool | PoolClient) => createPlaceBook({ db, rules: { reddit: reddit.verdictRule } });
  const tasks = createTasks({ pool, places: placesOn, pauses: reddit.pauses });
  const visits = createVisits({ pool, tasks, places: placesOn });
  const places = placesOn(pool);
  const sites = createSiteBook({ db: pool, places, sitemapTimeoutMs: 300 });
  return { tasks, visits, places, sites, reddit, clock, auth: 'disabled' as const, styleExamples: createStyleExamples({ pool, tasks }) };
}

/** No place is ever paused. */
export const noPauses = { pausedPlaceIds: async () => [], of: async () => undefined };

/** A reddit rule that forbids everything: for specs that only deal with forums. */
export const noRules = { reddit: { verdict: async () => ({ allowed: false }) } };
