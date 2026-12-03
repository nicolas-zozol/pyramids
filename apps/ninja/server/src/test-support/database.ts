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
  await resetDatabase(pool);
  return pool;
}

/** Empties every table of the app and restarts the identities; migrations stay applied. */
export async function resetDatabase(pool: Pool): Promise<void> {
  await pool.query(
    'TRUNCATE visit_thread, visit, source_thread, source, style_example, action_result, action, task, place, site RESTART IDENTITY CASCADE',
  );
}

/** A site, a place and an open reply task inserted by SQL; returns the task id. */
export async function insertTask(
  pool: Pool,
  threadUrl = 'https://forum.example/forum/t/1',
): Promise<number> {
  await pool.query(
    `INSERT INTO site (id, name, profile, sitemap_url, utm_campaign)
     VALUES ('robusta', 'Robusta', 'profile', 'http://127.0.0.1:1/sitemap.xml', 'ninja')
     ON CONFLICT (id) DO NOTHING`,
  );
  await pool.query(
    "INSERT INTO place (key) VALUES ('forum.example/forum') ON CONFLICT (key) DO NOTHING",
  );
  const { rows } = await pool.query(
    `INSERT INTO task (thread_url, thread_key, site_id, place_id)
     VALUES ($1, $2, 'robusta', (SELECT id FROM place WHERE key = 'forum.example/forum'))
     RETURNING id`,
    [threadUrl, threadUrl.replace(/^https?:\/\//, '')],
  );
  return rows[0].id;
}

/** A pool on an empty database of that name, dropped and created again: for specs that replay migrations. */
export async function emptyDatabase(name: string): Promise<Pool> {
  const admin = new Pool({ connectionString: ADMIN_URL });
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${name}`);
  } finally {
    await admin.end();
  }
  return new Pool({ connectionString: withDatabase(ADMIN_URL, name) });
}
