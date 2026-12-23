import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';

const COOKIE_NAME = 'ninja_session';
const SALT = 'ninja-session-v1';
const VALUE = /^(\d{1,15})\.([A-Za-z0-9_-]{43})$/;

export interface Sessions {
  /** The cookie value of a session opened now. */
  issue(): string;
  /** True when the signature matches and the expiry is in the future. */
  verify(value: string): boolean;
  /** The value of the session cookie in a Cookie header, if any. */
  fromHeader(header: string | undefined): string | undefined;
  readonly cookieName: string;
  readonly maxAgeSeconds: number;
}

/** Stateless sessions signed by a key derived from the password: another password refuses every older cookie. */
export function createSessions(password: string, sessionDays: number, now: () => number): Sessions {
  const key = scryptSync(password, SALT, 32);
  const maxAgeSeconds = sessionDays * 86400;
  const sign = (expiresAt: string) => createHmac('sha256', key).update(expiresAt).digest('base64url');
  return {
    cookieName: COOKIE_NAME,
    maxAgeSeconds,
    issue() {
      const expiresAt = String(Math.floor(now() / 1000) + maxAgeSeconds);
      return `${expiresAt}.${sign(expiresAt)}`;
    },
    verify(value) {
      const parts = VALUE.exec(value);
      if (parts === null) {
        return false;
      }
      const [, expiresAt, signature] = parts as unknown as [string, string, string];
      const expected = Buffer.from(sign(expiresAt));
      const given = Buffer.from(signature);
      return timingSafeEqual(expected, given) && Number(expiresAt) * 1000 > now();
    },
    fromHeader(header) {
      for (const part of (header ?? '').split(';')) {
        const separator = part.indexOf('=');
        if (separator !== -1 && part.slice(0, separator).trim() === COOKIE_NAME) {
          return part.slice(separator + 1).trim();
        }
      }
      return undefined;
    },
  };
}
