import { describe, expect, it } from 'vitest';
import { getRouter } from './router.tsx';

const rewrite = () => {
  const options = getRouter().options.rewrite;
  if (options?.input === undefined || options.output === undefined) {
    throw new Error('the router has no rewrite pair');
  }
  return { input: options.input, output: options.output };
};
const at = (path: string) => ({
  url: new URL(path, 'https://www.robusta.build'),
});
const show = (url: unknown) =>
  url instanceof URL ? url.pathname + url.search : String(url);

describe('the router rewrite pair', () => {
  it('reads each internal address as its landing page with hello=off', () => {
    const { input } = rewrite();

    expect(show(input(at('/no-hello')))).toBe('/?hello=off');
    expect(show(input(at('/fr/no-hello/')))).toBe('/fr?hello=off');
    expect(input(at('/fr'))).toBeUndefined();
  });

  it('writes the landing page with hello=off back as its internal address', () => {
    const { output } = rewrite();

    expect(show(output(at('/es?hello=off')))).toBe('/es/no-hello');
    expect(output(at('/es'))).toBeUndefined();
  });
});
