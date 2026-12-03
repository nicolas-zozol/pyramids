import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from './config.ts';

// R-ACTIONLOOP-61, R-ACTIONLOOP-62
describe('loadConfig', () => {
  it('defaults', () => {
    expect(loadConfig({})).toEqual({ port: 8080, longPollTimeoutMs: 25000 });
  });

  it('reads both variables', () => {
    expect(loadConfig({ PORT: '0', LONG_POLL_TIMEOUT_MS: '50' })).toEqual({
      port: 0,
      longPollTimeoutMs: 50,
    });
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
      loadConfig(env);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      const message = (error as Error).message;
      expect(message).toContain(name);
      expect(message).not.toContain(Object.values(env)[0]);
    }
  });
});
