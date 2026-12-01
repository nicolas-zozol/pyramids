import {
  HELLO_OFF,
  HELLO_PARAM,
  INTERNAL_SEGMENT,
  LANDING_PATHS,
} from './constants.ts';
import type { HelloVersion } from './rule.ts';

/** '/' → '/no-hello', '/fr' → '/fr/no-hello'. */
export function internalAddressOf(landingPath: string): string {
  return landingPath === '/'
    ? `/${INTERNAL_SEGMENT}`
    : `${landingPath}/${INTERNAL_SEGMENT}`;
}

/** The landing path an internal address, final '/' or not, stands for; undefined for any other path. */
export function landingPathOfInternal(pathname: string): string | undefined {
  const bare = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  return LANDING_PATHS.find((landing) => internalAddressOf(landing) === bare);
}

/** Router rewrite in: an internal address becomes its landing path with `?hello=off`. */
export function rewriteIn(url: URL): URL | undefined {
  const landing = landingPathOfInternal(url.pathname);
  if (landing === undefined) {
    return undefined;
  }
  const rewritten = new URL(url);
  rewritten.pathname = landing;
  rewritten.searchParams.set(HELLO_PARAM, HELLO_OFF);
  return rewritten;
}

/** Router rewrite out: a landing path with `?hello=off` becomes its internal address. */
export function rewriteOut(url: URL): URL | undefined {
  if (
    !LANDING_PATHS.includes(url.pathname) ||
    url.searchParams.get(HELLO_PARAM) !== HELLO_OFF
  ) {
    return undefined;
  }
  const rewritten = new URL(url);
  rewritten.pathname = internalAddressOf(url.pathname);
  rewritten.searchParams.delete(HELLO_PARAM);
  return rewritten;
}

/** 'without-band' when the router search carries hello=off. */
export function versionOfSearch(search: Record<string, unknown>): HelloVersion {
  return search[HELLO_PARAM] === HELLO_OFF ? 'without-band' : 'with-band';
}
