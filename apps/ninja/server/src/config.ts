import type { AuthMode } from './auth/index.ts';

/** The environment of the app, read once at start: the variable, never its value, is named when it is refused. */

export interface Config {
  databaseUrl: string;
  port: number;
  host: string;
  longPollTimeoutMs: number;
  serveUi: boolean;
  auth: AuthMode;
}

export class ConfigError extends Error {}

const MIN_SECRET_LENGTH = 16;

/** The config of an environment, or a ConfigError that names every refused variable. */
export function loadConfig(env: Record<string, string | undefined>): Config {
  const problems: string[] = [];
  const databaseUrl = env.DATABASE_URL;
  if (databaseUrl === undefined || databaseUrl === '') {
    problems.push('DATABASE_URL is required');
  }
  const port = integer(env.PORT, 8080);
  if (port === undefined || port < 0 || port > 65535) {
    problems.push('PORT must be a port number');
  }
  const longPollTimeoutMs = integer(env.LONG_POLL_TIMEOUT_MS, 25000);
  if (longPollTimeoutMs === undefined || longPollTimeoutMs <= 0) {
    problems.push('LONG_POLL_TIMEOUT_MS must be a positive integer');
  }
  const sessionDays = integer(env.SESSION_DAYS, 7);
  if (sessionDays === undefined || sessionDays < 1 || sessionDays > 30) {
    problems.push('SESSION_DAYS must be an integer from 1 to 30');
  }
  const auth = loadAuth(env, sessionDays ?? 7, problems);
  if (problems.length > 0) {
    throw new ConfigError(problems.join('; '));
  }
  return {
    databaseUrl: databaseUrl as string,
    port: port as number,
    host: env.HOST === undefined || env.HOST === '' ? '127.0.0.1' : env.HOST,
    longPollTimeoutMs: longPollTimeoutMs as number,
    serveUi: env.NODE_ENV === 'production',
    auth,
  };
}

function loadAuth(env: Record<string, string | undefined>, sessionDays: number, problems: string[]): AuthMode {
  const disabled = env.AUTH_DISABLED;
  if (env.NODE_ENV === 'production' && disabled !== undefined) {
    problems.push('AUTH_DISABLED is refused in production');
    return 'disabled';
  }
  if (disabled === 'true') {
    return 'disabled';
  }
  if (disabled !== undefined && disabled !== '') {
    problems.push('AUTH_DISABLED must be true or absent');
    return 'disabled';
  }
  const password = env.AUTH_PASSWORD ?? '';
  const apiToken = env.AUTH_TOKEN ?? '';
  for (const [name, secret] of [['AUTH_PASSWORD', password], ['AUTH_TOKEN', apiToken]] as const) {
    if (secret === '') {
      problems.push(`${name} is required`);
    } else if (secret.length < MIN_SECRET_LENGTH) {
      problems.push(`${name} must hold at least ${MIN_SECRET_LENGTH} characters`);
    }
  }
  if (password !== '' && password === apiToken) {
    problems.push('AUTH_PASSWORD and AUTH_TOKEN must differ');
  }
  return { password, apiToken, sessionDays };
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
