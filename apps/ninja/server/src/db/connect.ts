import { Pool } from 'pg';

const CONNECTION_TIMEOUT_MS = 2000;

/** The database did not answer; the message never carries the URL, which holds the password. */
export class DatabaseUnreachableError extends Error {}

/** A pool whose first `SELECT 1` answered, else DatabaseUnreachableError. */
export async function connectDatabase(databaseUrl: string): Promise<Pool> {
  const pool = new Pool({
    connectionString: databaseUrl,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
  });
  pool.on('error', () => undefined);
  try {
    await pool.query('SELECT 1');
  } catch {
    await pool.end().catch(() => undefined);
    throw new DatabaseUnreachableError(
      'cannot reach the database of DATABASE_URL',
    );
  }
  return pool;
}
