import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Pool } from 'pg';

const ADVISORY_LOCK_KEY = 4_870_001;

/** The migration that failed, named by its file. */
export class MigrationError extends Error {}

/** Applies once each numbered `.sql` file of `directory`, in order, under a Postgres advisory lock. */
export async function migrate(pool: Pool, directory: string): Promise<void> {
  const files = (await readdir(directory))
    .filter((file) => file.endsWith('.sql'))
    .sort();
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [ADVISORY_LOCK_KEY]);
    const applied = await appliedMigrations(client);
    for (const file of files) {
      const name = file.slice(0, -'.sql'.length);
      if (applied.has(name)) {
        continue;
      }
      const sql = await readFile(join(directory, file), 'utf8');
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO schema_migration (name) VALUES ($1)', [
          name,
        ]);
        await client.query('COMMIT');
      } catch {
        await client.query('ROLLBACK').catch(() => undefined);
        throw new MigrationError(`migration ${name} failed`);
      }
    }
  } finally {
    await client
      .query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY])
      .catch(() => undefined);
    client.release();
  }
}

async function appliedMigrations(client: {
  query: Pool['query'];
}): Promise<Set<string>> {
  const { rows: found } = await client.query(
    "SELECT to_regclass('schema_migration') AS table_name",
  );
  if (found[0].table_name === null) {
    return new Set();
  }
  const { rows } = await client.query('SELECT name FROM schema_migration');
  return new Set(rows.map((row: { name: string }) => row.name));
}
