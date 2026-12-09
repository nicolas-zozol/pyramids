export interface UrlScheme {
  contentRoot: string;
  defaultLocale: string;
  otherLocales: readonly string[];
  /** The site supplies its constant; the parameter keeps the derivation testable at any value. */
  rollSize: number;
  /** The products the site gives a page of their own, each the one segment under the root of every Locale; none when absent. */
  products?: readonly string[];
  /** The pages of the site that belong to no content section and no product, each the one segment under the root of every Locale; none when absent. */
  sitePages?: readonly string[];
}

export type PageUrl =
  | { kind: 'landing'; locale: string }
  | { kind: 'product'; locale: string; product: string }
  | { kind: 'site-page'; locale: string; name: string }
  | { kind: 'blog-home'; locale: string; page: number }
  | { kind: 'category'; locale: string; category: string; page: number }
  | { kind: 'tag'; locale: string; tag: string; page: number }
  | { kind: 'article'; locale: string; category?: string; slug: string };

/** A page of a roll: a blog home or a Category page. */
export type RollUrl = Extract<
  PageUrl,
  { kind: 'blog-home' } | { kind: 'category' }
>;

/** BR-PYRAMID-9 stated in the type: one category at most, never a list. */
export interface AddressableArticle {
  slug: string;
  locale: string;
  category?: string;
}

export type SchemeViolation =
  | { code: 'reserved-segment'; segment: string; slug: string }
  | { code: 'duplicate-slug'; slug: string; locale: string }
  | { code: 'nested-category'; category: string; slug: string }
  | { code: 'unknown-locale'; locale: string; slug: string }
  | { code: 'non-canonical-segment'; segment: string; slug: string };

/** Every Locale of the scheme, the default one first. */
export function knownLocales(scheme: UrlScheme): readonly string[] {
  return [scheme.defaultLocale, ...scheme.otherLocales];
}
