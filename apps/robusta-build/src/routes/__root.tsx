import colorsAndTypeCss from '@robusta/pyramids-design-system/colors_and_type.css?url';
import sketchCss from '@robusta/pyramids-design-system/sketch.css?url';
import {
  createRootRoute,
  HeadContent,
  Scripts,
  useMatches,
} from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { Footer, Header } from '@/chrome/index.ts';
import { landingVersionMarker, useLandingVersion } from '@/landing/index.ts';
import { getCounterparts, getLocaleRolls } from '@/page-data/index.ts';
import { urlScheme } from '@/routing/scheme.ts';
import { parseUrl } from '@/routing/url-scheme/index.ts';
import { getPageCopy } from '@/seopyramids.config.ts';
import plexSansNormalWoff2 from '@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2?url';
import fontsCss from '@/styles/fonts.css?url';
import globalsCss from '@/styles/globals.css?url';
import rbCompoundCss from '@/styles/rb-compound.css?url';
import rbTechCss from '@/styles/rb-tech.css?url';

// Load order is a contract: Tailwind's preflight sits in `@layer base`, the
// design system's element rules are unlayered and win, `sketch.css` reads
// the tokens `colors_and_type.css` defines, and `rb-compound.css`, the
// canvas's stylesheet copied verbatim, comes as it does in the canvas; the
// site's own technical rules follow it.
const STYLESHEETS = [
  fontsCss,
  globalsCss,
  colorsAndTypeCss,
  sketchCss,
  rbCompoundCss,
  rbTechCss,
];

// The one font file the top of every page renders; the italic, Caveat and Plex
// Mono files stay discovered by the stylesheet.
const FONT_PRELOADS = [plexSansNormalWoff2];

export const Route = createRootRoute({
  // The root match stays across client navigations and would keep the first
  // page's Locale and counterparts: it reloads, and the new page waits for it.
  shouldReload: true,
  loader: {
    staleReloadMode: 'blocking',
    handler: async ({ location }) => {
      const page = parseUrl(urlScheme, location.pathname);
      const locale = page?.locale ?? urlScheme.defaultLocale;
      const [counterparts, rolls] = await Promise.all([
        page === undefined ? [] : getCounterparts({ data: page }),
        getLocaleRolls({ data: { locale } }),
      ]);
      return { locale, counterparts, rolls, page };
    },
  },
  head: ({ loaderData }) => {
    const { title, description } = getPageCopy(
      loaderData?.locale ?? urlScheme.defaultLocale,
    ).head;
    return {
      meta: [
        { charSet: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { title },
        { name: 'description', content: description },
        { name: 'robots', content: 'noindex, nofollow' },
      ],
      links: [
        ...STYLESHEETS.map((href) => ({ rel: 'stylesheet', href })),
        ...FONT_PRELOADS.map((href) => ({
          rel: 'preload',
          as: 'font',
          type: 'font/woff2',
          crossOrigin: 'anonymous' as const,
          href,
        })),
      ],
    };
  },
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  const { locale, counterparts, rolls, page } = Route.useLoaderData();
  const version = useLandingVersion();
  const isNotFoundDocument = useMatches({
    select: (matches) => matches.some((match) => match.routeId === '/404'),
  });

  return (
    <html lang={locale} {...landingVersionMarker(version)}>
      <head>
        <HeadContent />
      </head>
      <body>
        <Header
          locale={locale}
          counterparts={counterparts}
          rolls={rolls}
          page={page}
        />
        {children}
        <Footer locale={locale} rolls={rolls} />
        {isNotFoundDocument ? null : <Scripts />}
      </body>
    </html>
  );
}
