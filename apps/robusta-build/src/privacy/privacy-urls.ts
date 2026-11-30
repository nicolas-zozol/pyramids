import { urlScheme } from '../routing/scheme.ts';
import { buildUrl } from '../routing/url-scheme/index.ts';

/** The path of the privacy page in a Locale. */
export function privacyUrl(locale: string): string {
  return buildUrl(urlScheme, { kind: 'site-page', locale, name: 'privacy' });
}

/** The path of the leave page in a Locale. */
export function leaveUrl(locale: string): string {
  return buildUrl(urlScheme, { kind: 'site-page', locale, name: 'leave' });
}
