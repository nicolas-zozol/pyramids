import { describe, expect, it } from 'vitest';
import { createAttemptLimit } from './attempt-limit.ts';
import { loginPage } from './login-page.ts';
import { createSessions } from './session.ts';

// R-NINJADEPLOY-101, 102
describe('the session cookie value', () => {
  const now = () => 1_000_000_000_000;

  it('is `<expiresAt in seconds>.<base64url HMAC>` and verifies until its expiry', () => {
    const sessions = createSessions('a-password-of-16-chars', 7, now);
    const value = sessions.issue();
    expect(value).toMatch(/^1000604800\.[A-Za-z0-9_-]{43}$/);
    expect(sessions.verify(value)).toBe(true);
    expect(createSessions('a-password-of-16-chars', 7, () => 1_000_604_799_000).verify(value)).toBe(true);
    expect(createSessions('a-password-of-16-chars', 7, () => 1_000_604_800_000).verify(value)).toBe(false);
  });

  it('is refused under another password', () => {
    const value = createSessions('a-password-of-16-chars', 7, now).issue();
    expect(createSessions('another-password-16ch', 7, now).verify(value)).toBe(false);
  });

  it.each(['', 'x', '.', '123.', '.abc', 'a.b', '1.2.3', '-1.AAAA', '1e9.AAAA', ' 1000604800.AAAA'])(
    'refuses the malformed value %j',
    (value) => {
      expect(createSessions('a-password-of-16-chars', 7, now).verify(value)).toBe(false);
    },
  );

  it('reads the cookie among others in a Cookie header', () => {
    const sessions = createSessions('a-password-of-16-chars', 7, now);
    expect(sessions.fromHeader('a=1; ninja_session=abc; b=2')).toBe('abc');
    expect(sessions.fromHeader('xninja_session=abc')).toBeUndefined();
    expect(sessions.fromHeader(undefined)).toBeUndefined();
  });
});

// R-NINJADEPLOY-104
describe('the attempt limit', () => {
  it('opens after 10 failures in 15 minutes and closes 15 minutes after the tenth', () => {
    let t = 0;
    const limit = createAttemptLimit(() => t);
    for (let i = 0; i < 9; i += 1) {
      expect(limit.retryAfterSeconds()).toBeUndefined();
      limit.fail();
    }
    limit.fail();
    expect(limit.retryAfterSeconds()).toBe(900);
    t = 899_000;
    expect(limit.retryAfterSeconds()).toBe(1);
    t = 900_000;
    expect(limit.retryAfterSeconds()).toBeUndefined();
  });
});

// R-NINJADEPLOY-105
describe('the login page', () => {
  it('is self-contained: no external asset', () => {
    const page = loginPage();
    expect(page).not.toMatch(/(src|href)=["']?(https?:)?\/\//);
    expect(page).not.toContain('/assets/');
  });
});
