/** The environment of the app, read once at start: the variable, never its value, is named when it is refused. */

export interface Config {
  databaseUrl: string;
  corsOrigins: string[];
  port: number;
}

export class ConfigError extends Error {}

/** The config of an environment, or a ConfigError that names the refused variable. */
export function loadConfig(env: Record<string, string | undefined>): Config {
  const databaseUrl = env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new ConfigError('DATABASE_URL is required');
  }
  const corsOrigins = (env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');
  if (corsOrigins.length === 0) {
    throw new ConfigError('CORS_ORIGINS is required');
  }
  if (corsOrigins.some((origin) => origin.includes('*'))) {
    throw new ConfigError('CORS_ORIGINS must hold exact origins, no wildcard');
  }
  const port =
    env.PORT === undefined || env.PORT === '' ? 8080 : Number(env.PORT);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new ConfigError('PORT must be a port number');
  }
  return { databaseUrl, corsOrigins, port };
}
