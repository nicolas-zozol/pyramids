import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
// @ts-expect-error the script is plain JavaScript
import { checkCss, checkStyle, checkTsx } from './check-style.mjs';

// R-NINJASKELETON-64
describe('check:style on CSS', () => {
  it.each([
    'color: #fff;',
    'color: #ff00aa;',
    'background: rgb(1, 2, 3);',
    'background-color: hsl(10 20% 30%);',
    'color: red;',
    'border: 1px solid var(--border);',
    'font-size: 1.2rem;',
    'border-radius: var(--r-md, 6px);',
    'margin: 0 1em;',
    'padding-left: 12px;',
    'gap: 8px;',
    'border-radius: 4px;',
    'box-shadow: 2px 2px 0 var(--ink);',
    'letter-spacing: 0.05em;',
    'line-height: 20px;',
  ])('refuses %s', (declaration) => {
    expect(checkCss(`.a { ${declaration} }`)).toHaveLength(1);
  });

  it.each([
    'color: inherit;',
    'color: currentColor;',
    'background: transparent;',
    'border: none;',
    'margin: 0;',
    'padding: var(--sp-2) var(--sp-4);',
    'border: var(--stroke) solid var(--border);',
    'font-size: var(--t-small);',
    'box-shadow: var(--shadow-soft);',
    'margin: calc(var(--sp-2) * 2);',
    'width: 100px;',
    'min-height: 100vh;',
  ])('accepts %s', (declaration) => {
    expect(checkCss(`.a { ${declaration} }`)).toEqual([]);
  });

  it('reports the line of the declaration', () => {
    expect(checkCss('.a {\n  margin: 0;\n  color: #fff;\n}')).toEqual([
      [3, expect.stringContaining('color')],
    ]);
  });

  it('ignores comments', () => {
    expect(checkCss('/* color: #fff; */ .a { margin: 0; }')).toEqual([]);
  });
});

describe('check:style on TSX', () => {
  it('refuses a style prop', () => {
    expect(checkTsx('const a = <div style={{ color: 1 }} />;')).toHaveLength(1);
    expect(checkTsx('const a = <div className="x" />;')).toEqual([]);
  });
});

describe('check:style on a directory', () => {
  it('lists `path:line reason` per offense, skips specs', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'style-'));
    await mkdir(join(dir, 'styles'));
    await writeFile(join(dir, 'styles', 'a.css'), '.a {\n  color: #fff;\n}\n');
    await writeFile(join(dir, 'b.tsx'), 'const b = <p style={{}} />;\n');
    await writeFile(join(dir, 'c.spec.tsx'), "const c = 'style=';\n");
    const offenses = await checkStyle(dir, dir);
    expect(offenses).toHaveLength(2);
    expect(offenses[0]).toMatch(/^b\.tsx:1 /);
    expect(offenses[1]).toMatch(/^styles\/a\.css:2 /);
  });

  it('the real ui/src is clean', async () => {
    const real = fileURLToPath(new URL('../ui/src', import.meta.url));
    expect(await checkStyle(real)).toEqual([]);
  });
});
