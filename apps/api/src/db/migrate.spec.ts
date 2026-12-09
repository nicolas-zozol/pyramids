import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR, TEST_DATABASE_URL } from '../test-support/database.ts';
import { migrate } from './index.ts';

let pool: Pool;

beforeAll(async () => {
  pool = new Pool({ connectionString: TEST_DATABASE_URL });
});

afterAll(async () => {
  await pool.query('DROP TABLE IF EXISTS migration_probe');
  await pool.end();
});

// R-JOINLIST-44: numbered SQL migrations, each applied once, under an advisory lock.
describe('migrate', () => {
  it('creates the three tables of the design', async () => {
    await migrate(pool, MIGRATIONS_DIR);

    const { rows } = await pool.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' ORDER BY table_name`,
    );
    const names = rows.map((row) => row.table_name);
    expect(names).toEqual(
      expect.arrayContaining([
        'schema_migration',
        'waitlist_entry',
        'waitlist_quarantine',
      ]),
    );
  });

  it('applies a migration once, even when two instances start together', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'migrations-'));
    await writeFile(
      join(dir, '9001_probe.sql'),
      'CREATE TABLE migration_probe (id serial PRIMARY KEY); INSERT INTO migration_probe DEFAULT VALUES;',
    );
    await pool.query('DROP TABLE IF EXISTS migration_probe');
    await pool.query("DELETE FROM schema_migration WHERE name = '9001_probe'");
    const other = new Pool({ connectionString: TEST_DATABASE_URL });

    await Promise.all([migrate(pool, dir), migrate(other, dir)]);
    await other.end();

    const { rows } = await pool.query(
      'SELECT count(*)::int AS n FROM migration_probe',
    );
    expect(rows[0].n).toBe(1);
    const applied = await pool.query(
      "SELECT count(*)::int AS n FROM schema_migration WHERE name = '9001_probe'",
    );
    expect(applied.rows[0].n).toBe(1);
  });

  it('names the migration that fails, and rolls it back', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'migrations-'));
    await writeFile(
      join(dir, '9002_broken.sql'),
      'SELECT * FROM table_that_does_not_exist;',
    );

    await expect(migrate(pool, dir)).rejects.toThrow('9002_broken');
    const { rows } = await pool.query(
      "SELECT 1 FROM schema_migration WHERE name = '9002_broken'",
    );
    expect(rows).toHaveLength(0);
  });
});
