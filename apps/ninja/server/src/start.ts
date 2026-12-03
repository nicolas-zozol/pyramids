import { access } from 'node:fs/promises';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { Pool } from 'pg';
import { createActionLoop, createPostgresActionStore } from './actions/index.ts';
import { ConfigError, loadConfig } from './config.ts';
import {
  connectDatabase,
  DatabaseUnreachableError,
  migrate,
  MigrationError,
} from './db/index.ts';
import { buildServer } from './http/index.ts';

/** A startup failure whose message is safe to print: it names the cause, never a secret. */
export class StartError extends Error {}

export interface Directories {
  migrations: string;
  ui: string;
}

export interface Running {
  app: FastifyInstance;
  pool: Pool;
}

/** Config, connection, migrations, UI check, listen, in that order; any failure is a known error with its one-line message. */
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
    const loop = createActionLoop(createPostgresActionStore(pool));
    const app = buildServer({
      loop,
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
    error instanceof StartError;
  return known ? error.message : 'start failed';
}
