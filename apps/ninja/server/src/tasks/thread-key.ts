import { TaskError } from './types.ts';

const TRACKING = /^(utm_.*|fbclid|gclid|sid|phpsessid)$/i;
const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;

/** The key of a thread or place URL: host without www., non-default port, path without final slash, the other parameters sorted; the scheme is not part of it. */
export function threadKey(input: string): string {
  const url = parse(SCHEME.test(input) ? input : `https://${input}`);
  const host = url.hostname.replace(/^www\./, '');
  const port = url.port === '' ? '' : `:${url.port}`;
  const path = url.pathname.replace(/\/+$/, '');
  const kept = [...url.searchParams].filter(([name]) => !TRACKING.test(name));
  kept.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const query = new URLSearchParams(kept).toString();
  return `${host}${port}${path}${query === '' ? '' : `?${query}`}`;
}

/** Whether a thread key lies inside a place key: the place key followed by `/`, `?` or nothing. */
export function isInsidePlace(placeKey: string, key: string): boolean {
  return key.startsWith(placeKey) && ['', '/', '?'].includes(key.charAt(placeKey.length));
}

/** The URL pasted, without its fragment and its tracking parameters; the other parameters keep their order. */
export function cleanThreadUrl(input: string): string {
  const url = parse(input);
  url.hash = '';
  for (const name of [...new Set([...url.searchParams.keys()])]) {
    if (TRACKING.test(name)) {
      url.searchParams.delete(name);
    }
  }
  return url.toString();
}

function parse(text: string): URL {
  try {
    const url = new URL(text);
    if (url.hostname === '') {
      throw new Error('no host');
    }
    return url;
  } catch {
    throw new TaskError('invalid-url');
  }
}
