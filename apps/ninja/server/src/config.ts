/** The environment of the app, read once at start: the variable, never its value, is named when it is refused. */

export interface Config {
  databaseUrl: string;
  port: number;
  host: string;
  longPollTimeoutMs: number;
  serveUi: boolean;
}

export class ConfigError extends Error {}

/** The config of an environment, or a ConfigError that names the refused variable. */
export function loadConfig(env: Record<string, string | undefined>): Config {
  const databaseUrl = env.DATABASE_URL;
  if (databaseUrl === undefined || databaseUrl === '') {
    throw new ConfigError('DATABASE_URL is required');
  }
  const port = integer(env.PORT, 8080);
  if (port === undefined || port < 0 || port > 65535) {
    throw new ConfigError('PORT must be a port number');
  }
  const longPollTimeoutMs = integer(env.LONG_POLL_TIMEOUT_MS, 25000);
  if (longPollTimeoutMs === undefined || longPollTimeoutMs <= 0) {
    throw new ConfigError('LONG_POLL_TIMEOUT_MS must be a positive integer');
  }
  return {
    databaseUrl,
    port,
    host: env.HOST === undefined || env.HOST === '' ? '127.0.0.1' : env.HOST,
    longPollTimeoutMs,
    serveUi: env.NODE_ENV === 'production',
  };
}

function integer(
  raw: string | undefined,
  fallback: number,
): number | undefined {
  if (raw === undefined || raw === '') {
    return fallback;
  }
  return /^-?\d+$/.test(raw) ? Number(raw) : undefined;
}
