import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(process.cwd(), 'src');
const LITERALS = ['no-hello', 'hello=off', '15552000', '1800'];

describe('the constants of hello-visits', () => {
  it('are written in the package alone, outside the specs', async () => {
    const entries = await readdir(SRC, {
      recursive: true,
      withFileTypes: true,
    });
    const offenders: string[] = [];
    for (const entry of entries) {
      const path = join(entry.parentPath, entry.name);
      const relative = path.slice(SRC.length + 1);
      if (
        !entry.isFile() ||
        !/\.tsx?$/.test(entry.name) ||
        /\.spec\.tsx?$/.test(entry.name) ||
        relative.startsWith('hello-visits/') ||
        relative.endsWith('.gen.ts')
      ) {
        continue;
      }
      const text = await readFile(path, 'utf8');
      for (const literal of LITERALS) {
        if (text.includes(literal)) {
          offenders.push(`${relative}: ${literal}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
