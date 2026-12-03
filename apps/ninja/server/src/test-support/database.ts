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
    'TRUNCATE reddit_removal, reddit_account, visit_thread, visit, source_thread, source, style_example, action_result, action, task, place, site RESTART IDENTITY CASCADE',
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

let publicationCount = 0;

/** A published task of a place, its first found version inserted by SQL; returns the task id. */
export async function insertPublication(pool: Pool, placeKey: string, text: string): Promise<number> {
  await pool.query(
    `INSERT INTO site (id, name, profile, sitemap_url, utm_campaign)
     VALUES ('robusta', 'Robusta', 'profile', 'http://127.0.0.1:1/sitemap.xml', 'ninja')
     ON CONFLICT (id) DO NOTHING`,
  );
  await pool.query('INSERT INTO place (key, platform) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING', [
    placeKey,
    placeKey.startsWith('reddit.com/r/') ? 'reddit' : 'forum',
  ]);
  publicationCount += 1;
  const threadUrl = `https://${placeKey}/t/${publicationCount}`;
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO task (thread_url, thread_key, site_id, place_id, state)
     VALUES ($1, $2, 'robusta', (SELECT id FROM place WHERE key = $3), 'published') RETURNING id`,
    [threadUrl, `${placeKey}/t/${publicationCount}`, placeKey],
  );
  await insertPublishedRead(pool, rows[0].id, text, true);
  return rows[0].id;
}

/** Another published read of a task, a version found or not. */
export async function insertPublishedRead(
  pool: Pool,
  taskId: number,
  text: string,
  found: boolean,
): Promise<void> {
  const { rows } = await pool.query<{ id: number }>(
    "INSERT INTO action (type, task_id) VALUES ('published', $1) RETURNING id",
    [taskId],
  );
  await pool.query(
    'INSERT INTO action_result (action_id, task_id, body) VALUES ($1, $2, $3::jsonb)',
    [rows[0].id, taskId, JSON.stringify({ kind: 'published', found, text })],
  );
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
