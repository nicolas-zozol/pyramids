import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const APP = process.cwd();
const read = (path: string) => readFile(resolve(APP, path), 'utf8');

describe('the declaration of the edge function', () => {
  it('names its folder and the five paths, with no cache key', async () => {
    const toml = await read('netlify.toml');
    const blocks = toml.split('[[edge_functions]]').slice(1);

    expect(toml).toContain(
      'edge_functions = "apps/robusta-build/netlify/edge-functions"',
    );
    expect(blocks.map((block) => /path = "([^"]*)"/.exec(block)?.[1])).toEqual([
      '/',
      '/fr',
      '/fr/',
      '/es',
      '/es/',
    ]);
    for (const block of blocks) {
      expect(block.split('\n\n')[0]).toContain('function = "hello-visits"');
      expect(block.split('\n\n')[0]).not.toMatch(/cache/);
    }
  });

  it('marks the three internal addresses noindex', async () => {
    const toml = await read('netlify.toml');

    for (const address of ['/no-hello', '/fr/no-hello', '/es/no-hello']) {
      expect(toml).toMatch(
        new RegExp(
          `for = "${address}"\\n\\s+\\[headers.values\\]\\n\\s+X-Robots-Tag = "noindex"`,
        ),
      );
    }
  });

  it('holds one file in the folder, which only wires serveLanding on context.next', async () => {
    const file = await read('netlify/edge-functions/hello-visits.ts');

    expect(file).toContain('src/hello-visits/index.ts');
    expect(file).toContain('serveLanding(request');
    expect(file).not.toMatch(/Set-Cookie|rb_visits|decide\(/i);
  });
});
