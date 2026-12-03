import { copyFile, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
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
  emptyDatabase,
  freshPool,
  insertTask,
  MIGRATIONS_DIR,
  resetDatabase,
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

  it('creates the tables of the reply tasks', async () => {
    const { rows } = await pool.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`,
    );
    expect(rows.map((row) => row.table_name)).toEqual(
      expect.arrayContaining(['site', 'place', 'task', 'style_example']),
    );
  });

  // R-FORUMREPLY-08
  it('0003 deletes the results of the spike and keeps the open-url actions', async () => {
    const scratch = await emptyDatabase('ninja_migration_test');
    try {
      const before = await mkdtemp(join(tmpdir(), 'migrations-'));
      for (const file of ['0001_schema_migration.sql', '0002_action.sql']) {
        await copyFile(join(MIGRATIONS_DIR, file), join(before, file));
      }
      await migrate(scratch, before);
      await scratch.query("INSERT INTO action (type, url) VALUES ('open-url', 'https://a.example')");
      await scratch.query("INSERT INTO action_result (action_id, body) VALUES (1, '{\"ok\":true}')");
      await migrate(scratch, MIGRATIONS_DIR);
      expect((await scratch.query('SELECT count(*)::int AS n FROM action_result')).rows[0].n).toBe(0);
      const actions = await scratch.query('SELECT type, url, task_id FROM action');
      expect(actions.rows).toEqual([{ type: 'open-url', url: 'https://a.example', task_id: null }]);
    } finally {
      await scratch.end();
    }
  });

  it('the database refuses a result whose action belongs to another task', async () => {
    const taskA = await insertTask(pool, 'https://forum.example/a/t/1');
    const taskB = await insertTask(pool, 'https://forum.example/a/t/2');
    const { rows } = await pool.query(
      "INSERT INTO action (type, task_id) VALUES ('task-open', $1) RETURNING id",
      [taskA],
    );
    await expect(
      pool.query("INSERT INTO action_result (action_id, task_id, body) VALUES ($1, $2, '{}')", [rows[0].id, taskB]),
    ).rejects.toThrow();
    await resetDatabase(pool);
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

  // R-NINJADEPLOY-122
  it('ignores an applied migration it does not know, as the previous tag meets a newer schema', async () => {
    await pool.query("INSERT INTO schema_migration (name) VALUES ('9003_from_a_newer_tag')");
    await expect(migrate(pool, MIGRATIONS_DIR)).resolves.toBeUndefined();
  });

  // R-NINJADEPLOY-122
  it('keeps the migrations since 0006 additive', async () => {
    const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql') && f >= '0006');
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const sql = await readFile(join(MIGRATIONS_DIR, file), 'utf8');
      expect(sql, file).not.toMatch(/\bDROP\b|\bRENAME\b/i);
      for (const column of sql.match(/ADD COLUMN[^,;]*/gi) ?? []) {
        if (/NOT NULL/i.test(column)) {
          expect(column, file).toMatch(/DEFAULT/i);
        }
      }
    }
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
