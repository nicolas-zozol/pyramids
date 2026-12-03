import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from './config.ts';

const url = 'postgres://ninja:secret@127.0.0.1:5443/ninja';
const password = 'a-long-password-123';
const token = 'a-long-api-token-456';
const active = { DATABASE_URL: url, AUTH_PASSWORD: password, AUTH_TOKEN: token };
const dev = { DATABASE_URL: url, AUTH_DISABLED: 'true' };

function refusal(env: Record<string, string>): string {
  try {
    loadConfig(env);
  } catch (error) {
    expect(error).toBeInstanceOf(ConfigError);
    return (error as Error).message;
  }
  throw new Error('loadConfig accepted the environment');
}

// R-NINJASKELETON-45, R-NINJADEPLOY-61
describe('loadConfig', () => {
  it('defaults', () => {
    expect(loadConfig(dev)).toEqual({
      databaseUrl: url,
      port: 8080,
      host: '127.0.0.1',
      longPollTimeoutMs: 25000,
      serveUi: false,
      auth: 'disabled',
    });
  });

  it('reads every variable', () => {
    expect(
      loadConfig({
        ...active,
        PORT: '0',
        HOST: '0.0.0.0',
        LONG_POLL_TIMEOUT_MS: '50',
        NODE_ENV: 'production',
        SESSION_DAYS: '30',
      }),
    ).toEqual({
      databaseUrl: url,
      port: 0,
      host: '0.0.0.0',
      longPollTimeoutMs: 50,
      serveUi: true,
      auth: { password, apiToken: token, sessionDays: 30 },
    });
  });

  it('keeps the session 7 days by default', () => {
    expect(loadConfig(active).auth).toEqual({ password, apiToken: token, sessionDays: 7 });
  });

  it.each([{}, { DATABASE_URL: '' }])('requires DATABASE_URL: %j', (env) => {
    expect(() => loadConfig({ ...dev, ...env, DATABASE_URL: env.DATABASE_URL })).toThrow(ConfigError);
    expect(() => loadConfig({ AUTH_DISABLED: 'true', ...env })).toThrow('DATABASE_URL is required');
  });

  it.each([
    ['PORT', { PORT: 'abc' }],
    ['PORT', { PORT: '70000' }],
    ['PORT', { PORT: '-1' }],
    ['LONG_POLL_TIMEOUT_MS', { LONG_POLL_TIMEOUT_MS: '0' }],
    ['LONG_POLL_TIMEOUT_MS', { LONG_POLL_TIMEOUT_MS: '1.5' }],
    ['LONG_POLL_TIMEOUT_MS', { LONG_POLL_TIMEOUT_MS: 'x' }],
    ['SESSION_DAYS', { SESSION_DAYS: '00' }],
    ['SESSION_DAYS', { SESSION_DAYS: '31' }],
    ['SESSION_DAYS', { SESSION_DAYS: '1.5' }],
    ['SESSION_DAYS', { SESSION_DAYS: 'week' }],
  ])('refuses %s, naming it and never the value', (name, env) => {
    const message = refusal({ ...active, ...env });
    expect(message).toContain(name);
    expect(message).not.toContain(Object.values(env)[0]!);
    expect(message).not.toContain('secret');
  });
});

// R-NINJADEPLOY-62
describe('loadConfig, the auth', () => {
  it.each([
    ['AUTH_PASSWORD', { AUTH_PASSWORD: undefined }],
    ['AUTH_PASSWORD', { AUTH_PASSWORD: '' }],
    ['AUTH_TOKEN', { AUTH_TOKEN: undefined }],
    ['AUTH_TOKEN', { AUTH_TOKEN: '' }],
    ['AUTH_PASSWORD', { AUTH_PASSWORD: 'short-one-15chrs'.slice(0, 15) }],
    ['AUTH_TOKEN', { AUTH_TOKEN: 'tiny' }],
  ])('refuses a missing or short secret: names %s, no value', (name, change) => {
    const env = { ...active, ...change } as Record<string, string>;
    const message = refusal(env);
    expect(message).toContain(name);
    for (const value of Object.values(env).filter((v) => v !== '' && v !== undefined)) {
      expect(message).not.toContain(value);
    }
  });

  it('refuses the same password and token, naming both', () => {
    const message = refusal({ ...active, AUTH_TOKEN: password });
    expect(message).toContain('AUTH_PASSWORD');
    expect(message).toContain('AUTH_TOKEN');
    expect(message).not.toContain(password);
  });

  it('accepts secrets of exactly 16 characters', () => {
    expect(loadConfig({ ...active, AUTH_PASSWORD: '1234567890123456', AUTH_TOKEN: 'abcdefghijklmnop' }).auth).not.toBe(
      'disabled',
    );
  });

  it('is on when AUTH_DISABLED is empty, off only with `true`', () => {
    expect(loadConfig({ ...active, AUTH_DISABLED: '' }).auth).not.toBe('disabled');
    expect(loadConfig({ DATABASE_URL: url, AUTH_DISABLED: 'true' }).auth).toBe('disabled');
  });

  it.each(['false', '1', 'TRUE', 'yes', ' true'])('refuses AUTH_DISABLED=%j, naming it', (value) => {
    const message = refusal({ ...active, AUTH_DISABLED: value });
    expect(message).toContain('AUTH_DISABLED');
  });
});

// R-NINJADEPLOY-63
describe('loadConfig, the production', () => {
  it.each(['true', 'false', '1', ''])('refuses AUTH_DISABLED=%j with NODE_ENV=production', (value) => {
    const message = refusal({ ...active, NODE_ENV: 'production', AUTH_DISABLED: value });
    expect(message).toContain('AUTH_DISABLED');
  });

  it('accepts a production with its two secrets', () => {
    expect(loadConfig({ ...active, NODE_ENV: 'production' }).serveUi).toBe(true);
  });
});

// R-NINJADEPLOY-64
describe('loadConfig, one message', () => {
  it('names every refused variable at once, never a value', () => {
    const env = { DATABASE_URL: '', PORT: 'abc', AUTH_PASSWORD: 'tiny', AUTH_TOKEN: 'tiny', SESSION_DAYS: '99' };
    const message = refusal(env);
    for (const name of ['DATABASE_URL', 'PORT', 'AUTH_PASSWORD', 'AUTH_TOKEN', 'SESSION_DAYS']) {
      expect(message).toContain(name);
    }
    expect(message).not.toContain('abc');
    expect(message).not.toContain('99');
  });

  it('names AUTH_DISABLED beside the others in production', () => {
    const message = refusal({ NODE_ENV: 'production', AUTH_DISABLED: 'true', PORT: 'x' });
    expect(message).toContain('AUTH_DISABLED');
    expect(message).toContain('PORT');
    expect(message).toContain('DATABASE_URL');
  });
});
