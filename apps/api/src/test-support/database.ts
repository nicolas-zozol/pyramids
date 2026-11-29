import { Pool } from 'pg';
import { migrate } from '../db/index.ts';

export const TEST_DATABASE_URL =
  process.env.DATABASE_URL ??
  'postgres://robusta:robusta@127.0.0.1:5442/robusta_build';

export const MIGRATIONS_DIR = new URL('../../migrations', import.meta.url)
  .pathname;

/** A pool on the local database, migrated and emptied: the state every spec starts from. */
export async function freshPool(): Promise<Pool> {
  const pool = new Pool({ connectionString: TEST_DATABASE_URL });
  await migrate(pool, MIGRATIONS_DIR);
  await pool.query('TRUNCATE waitlist_entry, waitlist_quarantine');
  return pool;
}
