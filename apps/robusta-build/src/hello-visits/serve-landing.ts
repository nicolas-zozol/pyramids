import { LANDING_PATHS } from './constants.ts';
import {
  internalAddressOf,
  landingPathOfInternal,
} from './internal-addresses.ts';
import { decide, type HelloVersion } from './rule.ts';

export interface PassThrough {
  (
    request: Request,
    options: { sendConditionalRequest: boolean },
  ): Promise<Response>;
}

const PRIVATE_NO_CACHE = 'private, no-cache';

/** Serves the version decide() chooses; anything but a GET of /, /fr or /es passes through untouched. */
export async function serveLanding(
  request: Request,
  next: PassThrough,
): Promise<Response> {
  const url = new URL(request.url);
  if (request.method !== 'GET' || !LANDING_PATHS.includes(url.pathname)) {
    return next(request, { sendConditionalRequest: true });
  }

  const { version, setCookies } = decide(request.headers.get('cookie'));
  const response = await next(targetOf(request, url, version), {
    sendConditionalRequest: setCookies.length === 0,
  });

  if (response.status === 200 || response.status === 304) {
    return withCookies(response, setCookies);
  }
  return withLandingLocation(response);
}

function targetOf(request: Request, url: URL, version: HelloVersion): Request {
  if (version === 'with-band') {
    return request;
  }
  const internal = new URL(url);
  internal.pathname = internalAddressOf(url.pathname);
  return new Request(internal, request);
}

function withCookies(response: Response, setCookies: string[]): Response {
  const headers = new Headers(response.headers);
  headers.delete('x-robots-tag');
  headers.set('cache-control', PRIVATE_NO_CACHE);
  for (const cookie of setCookies) {
    headers.append('set-cookie', cookie);
  }
  return new Response(response.body, { status: response.status, headers });
}

function withLandingLocation(response: Response): Response {
  const location = response.headers.get('location');
  if (location === null) {
    return response;
  }
  const base = 'http://placeholder.invalid';
  const target = new URL(location, base);
  const landing = landingPathOfInternal(target.pathname);
  if (landing === undefined) {
    return response;
  }
  target.pathname = landing;
  const headers = new Headers(response.headers);
  headers.set(
    'location',
    target.origin === base
      ? `${target.pathname}${target.search}${target.hash}`
      : target.href,
  );
  return new Response(response.body, { status: response.status, headers });
}
