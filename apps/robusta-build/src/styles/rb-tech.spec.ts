import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { designSystemClassNames } from '../test-support/design-system-css.ts';

const css = (name: string) => readFile(`src/styles/${name}`, 'utf8');

// R-JOINLIST-66: one class, off the screen by position alone; the canvas's stylesheet is not touched.
describe('rb-tech.css', () => {
  it('defines .rb-offscreen alone', async () => {
    const classes = [
      ...(await css('rb-tech.css')).matchAll(/\.([a-zA-Z][\w-]*)\s*[{,]/g),
    ].map(([, name]) => name);

    expect(new Set(classes)).toEqual(new Set(['rb-offscreen']));
  });

  it('puts it out of the screen by an absolute position and a negative offset, hidden by no display, visibility or width', async () => {
    const rules = (await css('rb-tech.css')).replace(/\/\*[\s\S]*?\*\//g, '');

    expect(rules).toMatch(/position:\s*absolute/);
    expect(rules).toMatch(/(left|top|inset-inline-start):\s*-\d+/);
    expect(rules).not.toMatch(
      /display\s*:|visibility\s*:|hidden\b(?!\s*;)|honeypot/i,
    );
    expect(rules).not.toMatch(/width:\s*\d{3,}/);
  });

  it('is known to the class check of the guardrails', async () => {
    expect(await designSystemClassNames()).toContain('rb-offscreen');
  });
});

describe('rb-compound.css', () => {
  it('stays the canvas copy at the fingerprint a349bfce4066', async () => {
    const digest = createHash('sha256')
      .update(await readFile('src/styles/rb-compound.css'))
      .digest('hex');

    expect(digest.slice(0, 12)).toBe('a349bfce4066');
  });
});
