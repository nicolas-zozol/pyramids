import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from './config.ts';

const url = 'postgres://ninja:secret@127.0.0.1:5443/ninja';

// R-NINJASKELETON-45
describe('loadConfig', () => {
  it('defaults', () => {
    expect(loadConfig({ DATABASE_URL: url })).toEqual({
      databaseUrl: url,
      port: 8080,
      host: '127.0.0.1',
      longPollTimeoutMs: 25000,
      serveUi: false,
    });
  });

  it('reads every variable', () => {
    expect(
      loadConfig({
        DATABASE_URL: url,
        PORT: '0',
        HOST: '0.0.0.0',
        LONG_POLL_TIMEOUT_MS: '50',
        NODE_ENV: 'production',
      }),
    ).toEqual({
      databaseUrl: url,
      port: 0,
      host: '0.0.0.0',
      longPollTimeoutMs: 50,
      serveUi: true,
    });
  });

  it.each([{}, { DATABASE_URL: '' }])('requires DATABASE_URL: %j', (env) => {
    expect(() => loadConfig(env)).toThrow(ConfigError);
    expect(() => loadConfig(env)).toThrow('DATABASE_URL is required');
  });

  it.each([
    ['PORT', { PORT: 'abc' }],
    ['PORT', { PORT: '70000' }],
    ['PORT', { PORT: '-1' }],
    ['LONG_POLL_TIMEOUT_MS', { LONG_POLL_TIMEOUT_MS: '0' }],
    ['LONG_POLL_TIMEOUT_MS', { LONG_POLL_TIMEOUT_MS: '1.5' }],
    ['LONG_POLL_TIMEOUT_MS', { LONG_POLL_TIMEOUT_MS: 'x' }],
  ])('refuses %s, naming it and never the value', (name, env) => {
    try {
      loadConfig({ DATABASE_URL: url, ...env });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      const message = (error as Error).message;
      expect(message).toContain(name);
      expect(message).not.toContain(Object.values(env)[0]);
      expect(message).not.toContain('secret');
    }
  });
});
