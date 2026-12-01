import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInRouter } from '../test-support/render-in-router.tsx';
import { LandingPage } from './index.ts';
import { landingVersionMarker } from './landing-version.ts';

const BAND = /<aside[^>]*class="rb-band rb-hello"/;
const BAND_BLOCK = '<div class="rb-sec"><aside class="rb-band rb-hello"';

describe('landingVersionMarker', () => {
  it('marks <html> of the version without band alone', () => {
    expect(landingVersionMarker('without-band')).toEqual({
      'data-hello': 'off',
    });
    expect(landingVersionMarker('with-band')).toEqual({});
  });
});

describe('the hello band on the server', () => {
  it('renders the block and the band when the router search has no hello', async () => {
    const html = await renderInRouter(
      <LandingPage locale="en" posts={[]} />,
      '/',
    );
    expect(html).toMatch(BAND);
    expect(html).toContain(BAND_BLOCK);
  });

  it('renders neither the block nor the band with hello=off, the rest being the same', async () => {
    const withBand = await renderInRouter(
      <LandingPage locale="fr" posts={[]} />,
      '/',
    );
    const without = await renderInRouter(
      <LandingPage locale="fr" posts={[]} />,
      '/?hello=off',
    );

    expect(without).not.toMatch(BAND);
    expect(without).not.toContain('rb-hello');
    expect(without).toContain('<main>');
    expect(
      withBand.replace(
        /<div class="rb-sec"><aside class="rb-band rb-hello".*?<\/aside><\/div>/s,
        '',
      ),
    ).toBe(without);
  });

  it('keeps the band for any other value of hello', async () => {
    const html = await renderInRouter(
      <LandingPage locale="en" posts={[]} />,
      '/?hello=on',
    );
    expect(html).toMatch(BAND);
  });
});

describe('the hello band in the browser', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  async function inBrowser(marker: string | null) {
    vi.resetModules();
    const router = await import('@tanstack/react-router');
    const { renderToString } = await import('react-dom/server');
    const { LandingPage: Page } = await import('./index.ts');
    const attribute = vi.fn(() => marker);

    return {
      attribute,
      renderIn: async (path: string) => {
        const root = router.createRootRoute();
        const home = router.createRoute({
          getParentRoute: () => root,
          path: '/',
          component: () => <Page locale="en" posts={[]} />,
        });
        const created = router.createRouter({
          routeTree: root.addChildren([home]),
          history: router.createMemoryHistory({ initialEntries: [path] }),
          isServer: true,
        });
        await created.load();
        vi.stubGlobal('document', {
          documentElement: { getAttribute: attribute },
        });
        try {
          return renderToString(<router.RouterProvider router={created} />);
        } finally {
          vi.unstubAllGlobals();
        }
      },
    };
  }

  it('hides the band when <html> carries data-hello="off", whatever the router location says', async () => {
    const { renderIn } = await inBrowser('off');
    expect(await renderIn('/')).not.toMatch(BAND);
  });

  it('shows the band when <html> carries no mark', async () => {
    const { renderIn } = await inBrowser(null);
    expect(await renderIn('/?hello=off')).toMatch(BAND);
  });

  it('reads the mark once and holds it for the life of the document', async () => {
    const { attribute, renderIn } = await inBrowser('off');
    await renderIn('/');
    await renderIn('/');
    expect(attribute).toHaveBeenCalledTimes(1);
  });
});
