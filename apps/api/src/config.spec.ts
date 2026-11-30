import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from './config.ts';

const VALID = {
  DATABASE_URL: 'postgres://u:secret@localhost:5432/db',
  CORS_ORIGINS: 'https://www.robusta.build, https://robusta.build',
};

// R-JOINLIST-43: a missing variable or a wildcard stops the start, naming the variable and never its value.
describe('loadConfig', () => {
  it('reads the database URL, the exact origins and the default port', () => {
    expect(loadConfig(VALID)).toEqual({
      databaseUrl: VALID.DATABASE_URL,
      corsOrigins: ['https://www.robusta.build', 'https://robusta.build'],
      port: 8080,
    });
  });

  it('reads the port when given', () => {
    expect(loadConfig({ ...VALID, PORT: '9001' }).port).toBe(9001);
  });

  it.each([
    ['DATABASE_URL', { ...VALID, DATABASE_URL: undefined }],
    ['CORS_ORIGINS', { ...VALID, CORS_ORIGINS: undefined }],
    ['CORS_ORIGINS', { ...VALID, CORS_ORIGINS: ' , ' }],
    ['CORS_ORIGINS', { ...VALID, CORS_ORIGINS: 'https://a.example,*' }],
    ['CORS_ORIGINS', { ...VALID, CORS_ORIGINS: 'https://*.example' }],
  ])('refuses %s when %j', (name, env) => {
    expect(() => loadConfig(env)).toThrow(ConfigError);
    expect(() => loadConfig(env)).toThrow(name);
  });

  it('never repeats a value in its message', () => {
    const message = (() => {
      try {
        loadConfig({ ...VALID, CORS_ORIGINS: 'https://a.example,*' });
      } catch (error) {
        return (error as Error).message;
      }
      return '';
    })();

    expect(message).not.toContain('a.example');
  });
});

describe('node src/main.ts', () => {
  it('exits 1 with one line on stderr naming the variable, without its value', () => {
    const result = spawnSync('node', ['src/main.ts'], {
      env: { PATH: process.env.PATH, CORS_ORIGINS: 'https://x.example,*' },
      encoding: 'utf8',
    });

    expect(result.status).toBe(1);
    expect(result.stderr.trim().split('\n')).toHaveLength(1);
    expect(result.stderr).toContain('DATABASE_URL');
    expect(result.stderr).not.toContain('x.example');
  });
});
