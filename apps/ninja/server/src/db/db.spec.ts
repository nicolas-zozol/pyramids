import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  connectDatabase,
  DatabaseUnreachableError,
  migrate,
  MigrationError,
} from './index.ts';
import {
  freshPool,
  MIGRATIONS_DIR,
  TEST_DATABASE_URL,
} from '../test-support/database.ts';

let pool: Pool;

beforeAll(async () => {
  pool = await freshPool();
});

afterAll(async () => {
  await pool.query('DROP TABLE IF EXISTS migration_probe');
  await pool.query("DELETE FROM schema_migration WHERE name LIKE '90%'");
  await pool.end();
});

// R-NINJASKELETON-21, 22
describe('migrate', () => {
  it('creates schema_migration, action and action_result', async () => {
    const { rows } = await pool.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`,
    );
    expect(rows.map((row) => row.table_name)).toEqual(
      expect.arrayContaining(['schema_migration', 'action', 'action_result']),
    );
  });

  it('reapplies nothing on a second run', async () => {
    const before = await pool.query('SELECT name, applied_at FROM schema_migration ORDER BY name');
    await migrate(pool, MIGRATIONS_DIR);
    const after = await pool.query('SELECT name, applied_at FROM schema_migration ORDER BY name');
    expect(after.rows).toEqual(before.rows);
  });

  it('applies a migration once when two instances start together', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'migrations-'));
    await writeFile(
      join(dir, '9001_probe.sql'),
      'CREATE TABLE migration_probe (id serial PRIMARY KEY); INSERT INTO migration_probe DEFAULT VALUES;',
    );
    const other = new Pool({ connectionString: TEST_DATABASE_URL });
    await Promise.all([migrate(pool, dir), migrate(other, dir)]);
    await other.end();
    const { rows } = await pool.query('SELECT count(*)::int AS n FROM migration_probe');
    expect(rows[0].n).toBe(1);
  });

  it('names the failing migration', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'migrations-'));
    await writeFile(join(dir, '9002_broken.sql'), 'NOT SQL AT ALL;');
    await expect(migrate(pool, dir)).rejects.toThrow(MigrationError);
    await expect(migrate(pool, dir)).rejects.toThrow('migration 9002_broken failed');
  });
});

// R-NINJASKELETON-44
describe('connectDatabase', () => {
  it('returns a pool whose first query answered', async () => {
    const connected = await connectDatabase(TEST_DATABASE_URL);
    expect((await connected.query('SELECT 1 AS one')).rows[0].one).toBe(1);
    await connected.end();
  });

  it('refuses an unreachable database without leaking the url', async () => {
    const url = 'postgres://ninja:secret@127.0.0.1:1/ninja';
    const error = await connectDatabase(url).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DatabaseUnreachableError);
    expect((error as Error).message).not.toContain('secret');
  });
});
