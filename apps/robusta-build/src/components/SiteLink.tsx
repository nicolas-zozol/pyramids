import type { SkLinkProps } from '@robusta/pyramids-design-system';
import { Link, useRouterState } from '@tanstack/react-router';
import { urlScheme } from '../routing/scheme.ts';
import { parseUrl } from '../routing/url-scheme/index.ts';

const CURRENT_PAGE_ONLY = { exact: true, includeSearch: false };
const NO_ACTIVE_CLASS = {};

/** True when a link to `href` loads the document from the server: its path is a landing page, unless it is a fragment of the landing page it stands on. */
export function reloadsDocument(href: string, currentPath: string): boolean {
  const hashAt = href.indexOf('#');
  const path = hashAt === -1 ? href : href.slice(0, hashAt);
  const target = parseUrl(urlScheme, path);
  if (target?.kind !== 'landing') {
    return false;
  }
  const current = parseUrl(urlScheme, currentPath);
  const sameLanding =
    current?.kind === 'landing' && current.locale === target.locale;
  return !(hashAt !== -1 && sameLanding);
}

/** The one place a built URL becomes a router link, and the link component the site hands the design system; a landing page is a full navigation, so the server counts the visit and chooses the version. */
export function SiteLink({ href, children, ...anchor }: SkLinkProps) {
  const currentPath = useRouterState({
    select: (state) => state.location.pathname,
  });

  return (
    <Link
      {...anchor}
      reloadDocument={reloadsDocument(href, currentPath)}
      to={href}
      activeOptions={CURRENT_PAGE_ONLY}
      activeProps={NO_ACTIVE_CLASS}
    >
      {children}
    </Link>
  );
}
