import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import { migrate } from '../db/index.ts';

const ADMIN_URL =
  process.env.NINJA_ADMIN_DATABASE_URL ??
  'postgres://ninja:ninja@127.0.0.1:5443/ninja';
const TEST_DATABASE = 'ninja_test';

export const MIGRATIONS_DIR = fileURLToPath(
  new URL('../../migrations', import.meta.url),
);

function withDatabase(url: string, database: string): string {
  const parsed = new URL(url);
  parsed.pathname = `/${database}`;
  return parsed.toString();
}

/** The URL of the test database `ninja_test`, never the one of the real work. */
export const TEST_DATABASE_URL = withDatabase(ADMIN_URL, TEST_DATABASE);

let created = false;

async function ensureTestDatabase(): Promise<void> {
  if (created) {
    return;
  }
  const admin = new Pool({ connectionString: ADMIN_URL });
  try {
    const { rowCount } = await admin.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [TEST_DATABASE],
    );
    if (rowCount === 0) {
      await admin.query(`CREATE DATABASE ${TEST_DATABASE}`);
    }
  } finally {
    await admin.end();
  }
  created = true;
}

/** A pool on `ninja_test`, created if absent, migrated and emptied: the state every spec starts from. */
export async function freshPool(): Promise<Pool> {
  await ensureTestDatabase();
  const pool = new Pool({ connectionString: TEST_DATABASE_URL });
  await migrate(pool, MIGRATIONS_DIR);
  await pool.query('TRUNCATE action_result, action RESTART IDENTITY CASCADE');
  return pool;
}
