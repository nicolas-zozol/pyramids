import { describe, expect, it } from 'vitest';
import {
  keptScriptsOf,
  pageAssetsReport,
  scriptsOfPage,
} from './check-page-assets.mjs';

const SECTIONS = '/assets/rb-compound-sections-AbCd_-12.css';
const COMMON = '/assets/rb-compound-BBdZ4QAh.css';

const pageWith = (...hrefs: string[]) =>
  `<html><head>${hrefs
    .map((href) => `<link rel="stylesheet" href="${href}"/>`)
    .join('')}</head><body></body></html>`;

const script = (name: string, rawBytes: number) => ({
  name,
  rawBytes,
  gzipBytes: Math.round(rawBytes / 3),
});

const SIX_PAGES = [
  '/',
  '/fr',
  '/es',
  '/rb-compound',
  '/fr/rb-compound',
  '/es/rb-compound',
];

describe('pageAssetsReport', () => {
  it('has no defect on pages that link no sections sheet and scripts under 100 KB', () => {
    const report = pageAssetsReport({
      pages: [
        { url: '/articles/leaving-gmail', html: pageWith(COMMON) },
        { url: '/404', html: pageWith(COMMON) },
      ],
      scripts: [script('index', 99_999)],
      keptScripts: [],
    });

    expect(report).toEqual({ defects: [], heavyScripts: [] });
  });

  it('names a page that is neither a Landing page nor a RB Compound page and links the sections sheet', () => {
    const { defects } = pageAssetsReport({
      pages: [
        { url: '/articles/leaving-gmail', html: pageWith(COMMON, SECTIONS) },
        { url: '/fr/articles', html: pageWith(COMMON, SECTIONS) },
      ],
      scripts: [],
      keptScripts: [],
    });

    expect(defects).toEqual([
      '/articles/leaving-gmail: links rb-compound-sections.css',
      '/fr/articles: links rb-compound-sections.css',
    ]);
  });

  it('lets the three Landing pages and the three RB Compound pages link the sections sheet', () => {
    const { defects } = pageAssetsReport({
      pages: SIX_PAGES.map((url) => ({
        url,
        html: pageWith(COMMON, SECTIONS),
      })),
      scripts: [],
      keptScripts: [],
    });

    expect(defects).toEqual([]);
  });

  // R-HELLOVISITS-45
  it('lets the three internal addresses link the sections sheet, as the landing pages do', () => {
    const { defects } = pageAssetsReport({
      pages: ['/no-hello', '/fr/no-hello', '/es/no-hello'].map((url) => ({
        url,
        html: pageWith(COMMON, SECTIONS),
      })),
      scripts: [],
      keptScripts: [],
    });

    expect(defects).toEqual([]);
  });

  it('does not take rb-compound.css for the sections sheet', () => {
    const { defects } = pageAssetsReport({
      pages: [{ url: '/fr/articles', html: pageWith(COMMON) }],
      scripts: [],
      keptScripts: [],
    });

    expect(defects).toEqual([]);
  });

  it('names a script over 100 000 raw bytes that the README does not cite', () => {
    const { defects, heavyScripts } = pageAssetsReport({
      pages: [],
      scripts: [script('index', 233_925), script('page-data', 40_670)],
      keptScripts: ['preload-helper'],
    });

    expect(defects).toEqual(['index.js: 233925 bytes raw, no cause in README']);
    expect(heavyScripts).toEqual([script('index', 233_925)]);
  });

  it('keeps a heavy script the README cites, and lists it', () => {
    const { defects, heavyScripts } = pageAssetsReport({
      pages: [],
      scripts: [script('index', 233_925), script('preload-helper', 127_854)],
      keptScripts: ['index', 'preload-helper'],
    });

    expect(defects).toEqual([]);
    expect(heavyScripts.map(({ name }: { name: string }) => name)).toEqual([
      'index',
      'preload-helper',
    ]);
  });

  it('counts exactly 100 000 raw bytes as not over', () => {
    const { heavyScripts } = pageAssetsReport({
      pages: [],
      scripts: [script('index', 100_000)],
      keptScripts: [],
    });

    expect(heavyScripts).toEqual([]);
  });
});

describe('scriptsOfPage', () => {
  it('reads the files named by script src and modulepreload links, whatever the attribute order', () => {
    const html = [
      '<link rel="modulepreload" href="/assets/index-ZqNySrtn.js"/>',
      '<link href="/assets/page-data-Da_oOL64.js" rel="modulepreload"/>',
      '<link rel="stylesheet" href="/assets/rb-compound-BBdZ4QAh.css"/>',
      '<script type="module" async="" src="/assets/index-ZqNySrtn.js"></script>',
    ].join('');

    expect(scriptsOfPage(html)).toEqual([
      'assets/index-ZqNySrtn.js',
      'assets/page-data-Da_oOL64.js',
    ]);
  });
});

describe('keptScriptsOf', () => {
  const readme = [
    '## Performance',
    'Some `index` in the text above.',
    '### Scripts over 100 KB',
    '- `index`: 234089 raw, 70 gzip.',
    '- `preload-helper.js`: 127854 raw.',
    '### Baseline',
    '- `other`: not a kept script.',
  ].join('\n');

  it('reads the backticked names of the subsection only', () => {
    expect(keptScriptsOf(readme)).toEqual(['index', 'preload-helper']);
  });

  it('reads none when the subsection is missing', () => {
    expect(keptScriptsOf('## Performance\n- `index`')).toEqual([]);
  });
});
