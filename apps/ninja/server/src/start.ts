import { access } from 'node:fs/promises';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { Pool, PoolClient } from 'pg';
import { createActionLoop, createPostgresActionStore } from './actions/index.ts';
import { ConfigError, loadConfig } from './config.ts';
import {
  connectDatabase,
  DatabaseUnreachableError,
  migrate,
  MigrationError,
} from './db/index.ts';
import { buildServer } from './http/index.ts';
import { createPlaceBook } from './places/index.ts';
import { createSiteBook, SeedError } from './sites/index.ts';
import { createStyleExamples } from './style-examples/index.ts';
import { createReddit } from './reddit/index.ts';
import { createPublicationLog, createTasks } from './tasks/index.ts';
import { createClock, createVisits } from './visits/index.ts';

/** A startup failure whose message is safe to print: it names the cause, never a secret. */
export class StartError extends Error {}

export interface Directories {
  migrations: string;
  ui: string;
  /** The JSON file of the sites and the places, loaded after the migrations. */
  seed: string;
}

export interface Running {
  app: FastifyInstance;
  pool: Pool;
}

/** Config, connection, migrations, UI check, seed, listen, in that order; any failure is a known error with its one-line message. */
export async function start(
  env: Record<string, string | undefined>,
  directories: Directories,
): Promise<Running> {
  const config = loadConfig(env);
  const pool = await connectDatabase(config.databaseUrl);
  try {
    await migrate(pool, directories.migrations);
    if (config.serveUi) {
      await access(join(directories.ui, 'index.html')).catch(() => {
        throw new StartError(
          `UI build missing: ${join(directories.ui, 'index.html')}, run yarn build:ninja`,
        );
      });
    }
    const reddit = createReddit({
      pool,
      publications: createPublicationLog(pool),
      today: createClock().today,
    });
    const placesOn = (db: Pool | PoolClient) => createPlaceBook({ db, rules: { reddit: reddit.verdictRule } });
    const places = placesOn(pool);
    const tasks = createTasks({ pool, places: placesOn, pauses: reddit.pauses });
    const sites = createSiteBook({ db: pool, places });
    const visits = createVisits({ pool, tasks, places: placesOn });
    await sites.loadSeed(directories.seed);
    await visits.schedule.loadSeed(directories.seed);
    const loop = createActionLoop(createPostgresActionStore(pool));
    const app = buildServer({
      tasks,
      visits,
      places,
      reddit,
      sites,
      styleExamples: createStyleExamples({ pool, tasks }),
      loop,
      auth: config.auth,
      pool,
      longPollTimeoutMs: config.longPollTimeoutMs,
      uiDirectory: config.serveUi ? directories.ui : undefined,
    });
    await app.listen({ host: config.host, port: config.port });
    return { app, pool };
  } catch (error) {
    await pool.end().catch(() => undefined);
    throw error;
  }
}

/** The message of a known startup failure, `start failed` otherwise. */
export function startupMessage(error: unknown): string {
  const known =
    error instanceof ConfigError ||
    error instanceof DatabaseUnreachableError ||
    error instanceof MigrationError ||
    error instanceof SeedError ||
    error instanceof StartError;
  return known ? error.message : 'start failed';
}
