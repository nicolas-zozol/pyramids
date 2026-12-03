import type { Pool, PoolClient } from 'pg';
import { createPlaceBook } from '../places/index.ts';
import { createSiteBook } from '../sites/index.ts';
import { createStyleExamples } from '../style-examples/index.ts';
import { createTasks } from '../tasks/index.ts';

/** The packages of the app on one pool, as start.ts wires them; the sitemap deadline is short. */
export function wiring(pool: Pool) {
  const placesOn = (db: Pool | PoolClient) => createPlaceBook({ db, rules: {} });
  const tasks = createTasks({ pool, places: placesOn });
  const places = placesOn(pool);
  const sites = createSiteBook({ db: pool, places, sitemapTimeoutMs: 300 });
  return { tasks, places, sites, styleExamples: createStyleExamples({ pool, tasks }) };
}
