import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { CSSProperties, ReactNode } from 'react';
import * as designSystem from './index.ts';
import {
  BrandLogo,
  CTA,
  FlowDiagram,
  Hero,
  NotesPreview,
  PmfBand,
  PrinciplesList,
  RunChart,
  ServicesGrid,
  SiteFooter,
  SiteHeader,
  SkArrowRight,
  SkButton,
  SkCallout,
  SkInput,
  SkTag,
} from './index.ts';
import { componentSources, packageFile } from './test-support/package-files.ts';
import {
  hostElements,
  renderStatic,
  textNodes,
} from './test-support/render-static.ts';

const MASCOT = '/assets/crystal-tux.svg';
const LOCKUP_GLYPHS = ['💪', '🏗'];

const EVERY_COMPONENT: ReactNode[] = [
  <BrandLogo key="full" size="full" tagline="x" />,
  <BrandLogo key="compact" size="compact" />,
  <BrandLogo key="mark" size="mark" />,
  <SkButton key="button">x</SkButton>,
  <SkCallout key="callout">x</SkCallout>,
  <SkTag key="tag">x</SkTag>,
  <SkInput key="input" />,
  <SkArrowRight key="arrow" />,
  <Hero key="hero" mascotSrc={MASCOT} />,
  <SiteHeader key="header" />,
  <SiteFooter key="footer" />,
  <ServicesGrid key="services" />,
  <FlowDiagram key="flow" mascotSrc={MASCOT} />,
  <PrinciplesList key="principles" />,
  <NotesPreview key="notes" />,
  <CTA key="cta" mascotSrc={MASCOT} />,
  <RunChart key="runs" />,
  <PmfBand key="pmf" mascotSrc={MASCOT} />,
];

describe('the package', () => {
  it('exports the six primitives and the sixteen sections, and no other component', () => {
    assert.deepEqual(Object.keys(designSystem).sort(), [
      'BrandLogo',
      'CTA',
      'FlowDiagram',
      'Hero',
      'HomeHero',
      'LibraryShowcase',
      'NotesPreview',
      'PmfBand',
      'PrinciplesList',
      'ProductDoors',
      'ProductHero',
      'QuestionsList',
      'RunChart',
      'ServicesGrid',
      'SiteFooter',
      'SiteHeader',
      'SkArrowRight',
      'SkButton',
      'SkCallout',
      'SkInput',
      'SkTag',
      'Workshop',
    ]);
  });

  it('renders no inline font size, the emoji glyphs of the logo lockup aside', () => {
    const sized = hostElements(renderStatic(EVERY_COMPONENT)).filter(
      (element) =>
        (element.props.style as CSSProperties | undefined)?.fontSize !==
        undefined,
    );
    assert.deepEqual(
      sized
        .filter(
          (element) => !LOCKUP_GLYPHS.includes(textNodes([element]).join('')),
        )
        .map((element) => `${element.tag}.${String(element.props.className)}`),
      [],
    );
  });

  it('carries no client or server directive and reads no viewport in JavaScript', () => {
    for (const [path, source] of Object.entries(componentSources())) {
      assert.doesNotMatch(source, /['"]use (client|server)['"]/, path);
      assert.doesNotMatch(
        source,
        /\bwindow\b|matchMedia|innerWidth|visualViewport/,
        path,
      );
    }
  });

  it('imports no router and creates no React context, its links injected by prop alone', () => {
    for (const [path, source] of Object.entries(componentSources())) {
      assert.doesNotMatch(source, /createContext|useContext/, path);
      assert.doesNotMatch(
        source,
        /from ['"](@tanstack\/|next\/|react-router)/,
        path,
      );
    }
  });

  it('consumes the error ramp in no component', () => {
    for (const [path, source] of Object.entries(componentSources())) {
      assert.doesNotMatch(source, /--brand-error/, path);
    }
  });

  it('depends on react alone, as a peer', () => {
    const manifest = JSON.parse(packageFile('package.json')) as Record<
      string,
      unknown
    >;
    assert.equal(manifest.dependencies, undefined);
    assert.deepEqual(manifest.peerDependencies, { react: '^19.1.1' });
  });
});
