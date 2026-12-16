import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import {
  packageFile,
  shippedStylesheets,
} from './test-support/package-files.ts';

const stylesheets = shippedStylesheets();
const foundations = stylesheets['colors_and_type.css'];
const sketch = stylesheets['sketch.css'];
const allCss = Object.values(stylesheets).join('\n');

function customProperties(css: string, prefix: string): Map<string, string> {
  const pattern = new RegExp(`(${prefix}[a-z0-9-]*)\\s*:\\s*([^;]+);`, 'g');
  return new Map(
    [...css.matchAll(pattern)].map(([, name, value]) => [name, value.trim()]),
  );
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = (hex.match(/[0-9a-f]{2}/gi) ?? []).map((pair) => {
    const channel = parseInt(pair, 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [
    relativeLuminance(first),
    relativeLuminance(second),
  ].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('type scale', () => {
  const scale = customProperties(foundations, '--t-');
  const FLUID_STEP =
    /^clamp\(\s*([\d.]+)px\s*,[^,]*vw[^,]*,\s*([\d.]+)px\s*\)$/;
  const floorOf = (step: string) =>
    Number(FLUID_STEP.exec(scale.get(step) ?? '')?.[1]);

  it('keeps its eight step names and gains display and lead', () => {
    assert.deepEqual([...scale.keys()].sort(), [
      '--t-body',
      '--t-code',
      '--t-display',
      '--t-h1',
      '--t-h2',
      '--t-h3',
      '--t-h4',
      '--t-lead',
      '--t-small',
      '--t-tiny',
    ]);
  });

  it('makes every step a clamp whose value moves with the viewport', () => {
    for (const [step, value] of scale) {
      const match = FLUID_STEP.exec(value);
      assert.ok(match, `${step} is a fluid clamp: ${value}`);
      assert.ok(
        Number(match[1]) < Number(match[2]),
        `${step} grows with the viewport`,
      );
    }
  });

  it('floors no step below 12px and the body at 16px or above', () => {
    for (const step of scale.keys())
      assert.ok(floorOf(step) >= 12, `${step} floors at ${floorOf(step)}px`);
    assert.ok(floorOf('--t-body') >= 16);
  });

  it('keeps the measure, the line heights and the spacing at their values', () => {
    assert.equal(
      customProperties(foundations, '--measure').get('--measure'),
      '68ch',
    );
    assert.deepEqual(
      Object.fromEntries(customProperties(foundations, '--lh-')),
      {
        '--lh-display': '1.0',
        '--lh-tight': '1.15',
        '--lh-body': '1.45',
      },
    );
    assert.deepEqual(
      [...customProperties(foundations, '--sp-').values()],
      ['4px', '8px', '12px', '16px', '24px', '32px', '48px', '64px', '96px'],
    );
  });

  it('is what every font size of the shipped stylesheets reads, but an article’s own sizes and the relative ones', () => {
    const sizes = [...allCss.matchAll(/font-size\s*:\s*([^;]+);/g)].map(
      ([, value]) => value.trim(),
    );
    assert.ok(sizes.length > 0);
    assert.deepEqual(
      sizes.filter(
        (value) =>
          !/^var\(--(t-[a-z0-9]+|article-[a-z0-9-]+-size)\)$/.test(value) &&
          !/^(inherit|[\d.]+em)$/.test(value),
      ),
      [],
    );
    const shorthands = [
      ...allCss.matchAll(/(?:^|[\s;{])font\s*:\s*([^;]+);/g),
    ].map(([, value]) => value.trim());
    assert.deepEqual(
      shorthands.filter((value) => value !== 'inherit'),
      [],
    );
  });
});

describe('article tokens', () => {
  const rules = [
    ...sketch
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .matchAll(/([^{}]+)\{([^{}]*)\}/g),
  ];

  it('are read by .sk-article rules only', () => {
    const readers = rules.filter(([, , body]) => /var\(--article-/.test(body));
    assert.ok(readers.length > 0);
    assert.deepEqual(
      readers
        .map(([, selectors]) => selectors.trim())
        .filter((selectors) =>
          selectors
            .split(',')
            .some((selector) => !selector.includes('.sk-article')),
        ),
      [],
    );
  });
});

describe('breakpoints', () => {
  it('are the five Tailwind default widths, each written once, and no other', () => {
    const preludes = [...allCss.matchAll(/@media\s*([^{]+)\{/g)].map(
      ([, prelude]) => prelude.trim(),
    );
    assert.deepEqual(preludes, [
      '(min-width: 40rem)',
      '(min-width: 48rem)',
      '(min-width: 64rem)',
      '(min-width: 80rem)',
      '(min-width: 96rem)',
    ]);
  });
});

describe('layout overrides', () => {
  const SECTION_BLOCKS = [
    'sk-hero',
    'sk-site-header',
    'sk-site-footer',
    'sk-services-grid',
    'sk-flow-diagram',
    'sk-principles-list',
    'sk-questions-list',
    'sk-notes-preview',
    'sk-home-hero',
    'sk-product-doors',
    'sk-product-hero',
    'sk-library-showcase',
    'sk-workshop',
    'sk-cta',
    'sk-run-chart',
    'sk-pmf-band',
    'sk-brand-logo',
  ];
  const selectors = [...sketch.matchAll(/([^{}]+)\{[^{}]*\}/g)]
    .flatMap(([, list]) => list.split(','))
    .map((selector) => selector.trim());
  const sectionSelectors = selectors.filter((selector) =>
    SECTION_BLOCKS.some((block) =>
      new RegExp(`\\.${block}(?![a-z-])`).test(selector),
    ),
  );

  it('writes every section rule at single-class specificity', () => {
    assert.ok(sectionSelectors.length > 0);
    assert.deepEqual(
      sectionSelectors.filter((selector) => !/^\.[a-z0-9_-]+$/.test(selector)),
      [],
    );
  });

  it('carries no !important', () => {
    assert.doesNotMatch(allCss, /!important/);
  });
});

describe('error ramp', () => {
  const ramp = customProperties(foundations, '--brand-error');
  const paper = customProperties(foundations, '--paper').get('--paper') ?? '';

  it('is three tokens in the shape of the brand ramps', () => {
    assert.deepEqual(
      [...ramp.keys()],
      ['--brand-error', '--brand-error-soft', '--brand-error-deep'],
    );
    for (const value of ramp.values()) assert.match(value, /^#[0-9a-f]{6}$/i);
  });

  it('reads at 4.5:1 or better against the paper, both ways', () => {
    assert.ok(contrastRatio(ramp.get('--brand-error') ?? '', paper) >= 4.5);
  });

  it('is consumed by no rule of the package', () => {
    assert.doesNotMatch(sketch, /--brand-error/);
  });
});

describe('hand-drawn edges', () => {
  it('have their three bands as tokens', () => {
    assert.deepEqual(
      [...customProperties(foundations, '--edge-')],
      [
        ['--edge-sm', '6px'],
        ['--edge-md', '8px'],
        ['--edge-lg', '12px'],
      ],
    );
  });

  it('are the block tools/gen_edges.py writes, byte for byte: no drawing is edited by hand', () => {
    const sheet = packageFile('sketch.css');
    const last = '.sk-edge-lg { --sk-edge-size: var(--edge-lg, 12px); }\n';
    const block = sheet.slice(
      sheet.indexOf('/* ---------- hand-drawn edges ----------'),
      sheet.indexOf(last) + last.length,
    );
    assert.equal(
      createHash('sha256').update(block).digest('hex'),
      '9b2a33d90a33926f49717b560ac9f537cf1c0202528a49c6abacd21fcb827035',
    );
  });
});
