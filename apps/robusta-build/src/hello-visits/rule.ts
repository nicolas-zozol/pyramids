import {
  SEEN_COOKIE,
  VISITS_COOKIE,
  VISITS_COOKIE_SECONDS,
  VISITS_WITH_BAND,
  VISIT_SECONDS,
} from './constants.ts';

export type HelloVersion = 'with-band' | 'without-band';

export interface HelloDecision {
  version: HelloVersion;
  setCookies: string[];
}

const ATTRIBUTES = 'Secure; HttpOnly; SameSite=Lax';
const LAST_COUNT = VISITS_WITH_BAND + 1;

/** The story's table applied to the received Cookie header; never throws, never echoes a received value. */
export function decide(cookieHeader: string | null): HelloDecision {
  const received = cookiesOf(cookieHeader);
  const visits = visitsOf(received.get(VISITS_COOKIE));
  const seen = received.has(SEEN_COOKIE);

  if (visits === undefined) {
    return withBand([visitsCookie(1), seenCookie()]);
  }
  if (visits === LAST_COUNT) {
    return { version: 'without-band', setCookies: [] };
  }
  if (seen) {
    return withBand([]);
  }
  if (visits === VISITS_WITH_BAND) {
    return { version: 'without-band', setCookies: [visitsCookie(LAST_COUNT)] };
  }
  return withBand([visitsCookie(visits + 1), seenCookie()]);
}

function withBand(setCookies: string[]): HelloDecision {
  return { version: 'with-band', setCookies };
}

function visitsOf(value: string | undefined): number | undefined {
  return value !== undefined && /^[1-4]$/.test(value)
    ? Number(value)
    : undefined;
}

function visitsCookie(count: number): string {
  return `${VISITS_COOKIE}=${count}; Path=/; Max-Age=${VISITS_COOKIE_SECONDS}; ${ATTRIBUTES}`;
}

function seenCookie(): string {
  return `${SEEN_COOKIE}=1; Path=/; Max-Age=${VISIT_SECONDS}; ${ATTRIBUTES}`;
}

function cookiesOf(header: string | null): Map<string, string> {
  const cookies = new Map<string, string>();
  for (const pair of (header ?? '').split(';')) {
    const equals = pair.indexOf('=');
    const name = (equals === -1 ? pair : pair.slice(0, equals)).trim();
    if (name !== '' && !cookies.has(name)) {
      cookies.set(name, equals === -1 ? '' : pair.slice(equals + 1));
    }
  }
  return cookies;
}
