import { LOCALES } from '../routing/scheme.ts';
import { pageHead, type RouteHead } from '../seo/index.ts';
import { getPageCopy } from '../seopyramids.config.ts';
import { leaveUrl, privacyUrl } from './privacy-urls.ts';

/** privacy.head of the Locale, indexable, the page in the two other Locales as versions. */
export function privacyHead(locale: string): RouteHead {
  const { title, description } = getPageCopy(locale).privacy.head;

  return pageHead({
    locale,
    url: privacyUrl(locale),
    title,
    description,
    indexable: true,
    versions: LOCALES.filter((other) => other !== locale).map((other) => ({
      locale: other,
      url: privacyUrl(other),
    })),
    structuredData: [],
  });
}

/** leave.head of the Locale: title and description only, the root route keeps the page out of the index. */
export function leaveHead(locale: string): RouteHead {
  const { title, description } = getPageCopy(locale).leave.head;

  return pageHead({
    locale,
    url: leaveUrl(locale),
    title,
    description,
    indexable: false,
    versions: [],
    structuredData: [],
  });
}
