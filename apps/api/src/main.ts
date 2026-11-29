/**
 * App api — starts the server of Robusta Build's API: reads the environment, migrates the database, listens.
 *
 * Design: features/joinlist/joinlist.design.md
 * Requirements: R-JOINLIST-01, R-JOINLIST-43, R-JOINLIST-44
 */
import { Pool } from 'pg';
import { ConfigError, loadConfig } from './config.ts';
import { migrate, MigrationError } from './db/index.ts';
import { buildServer } from './http/index.ts';

const MIGRATIONS_DIRECTORY = new URL('../migrations', import.meta.url).pathname;

async function main(): Promise<void> {
  const config = loadConfig(process.env);
  const pool = new Pool({ connectionString: config.databaseUrl });
  await migrate(pool, MIGRATIONS_DIRECTORY);
  const app = buildServer({ pool, corsOrigins: config.corsOrigins });
  await app.listen({ host: '0.0.0.0', port: config.port });
}

main().catch((error: unknown) => {
  const known = error instanceof ConfigError || error instanceof MigrationError;
  process.stderr.write(`${known ? error.message : 'start failed'}\n`);
  process.exit(1);
});
