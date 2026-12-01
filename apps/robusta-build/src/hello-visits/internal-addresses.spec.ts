import { describe, expect, it } from 'vitest';
import {
  internalAddressOf,
  rewriteIn,
  rewriteOut,
  versionOfSearch,
} from './internal-addresses.ts';

const url = (path: string) => new URL(path, 'https://www.robusta.build');

describe('internalAddressOf', () => {
  it.each([
    ['/', '/no-hello'],
    ['/fr', '/fr/no-hello'],
    ['/es', '/es/no-hello'],
  ])('%s becomes %s', (landing, internal) => {
    expect(internalAddressOf(landing)).toBe(internal);
  });
});

describe('rewriteIn', () => {
  it.each([
    ['/no-hello', '/?hello=off'],
    ['/no-hello/', '/?hello=off'],
    ['/fr/no-hello', '/fr?hello=off'],
    ['/fr/no-hello/', '/fr?hello=off'],
    ['/es/no-hello', '/es?hello=off'],
  ])('reads %s as the landing page %s', (internal, landing) => {
    const rewritten = rewriteIn(url(internal));
    expect(rewritten).toBeDefined();
    expect((rewritten as URL).pathname + (rewritten as URL).search).toBe(
      landing,
    );
  });

  it.each([
    '/',
    '/fr',
    '/articles',
    '/fr/articles',
    '/no-hello/x',
    '/de/no-hello',
    '/en/no-hello',
  ])('leaves %s alone', (path) => {
    expect(rewriteIn(url(path))).toBeUndefined();
  });
});

describe('rewriteOut', () => {
  it.each([
    ['/?hello=off', '/no-hello'],
    ['/fr?hello=off', '/fr/no-hello'],
    ['/es?hello=off', '/es/no-hello'],
  ])('writes %s as %s', (landing, internal) => {
    const rewritten = rewriteOut(url(landing));
    expect(rewritten?.pathname).toBe(internal);
    expect(rewritten?.search).toBe('');
  });

  it.each([
    '/',
    '/fr',
    '/?hello=on',
    '/articles?hello=off',
    '/fr/articles?hello=off',
  ])('leaves %s alone', (path) => {
    expect(rewriteOut(url(path))).toBeUndefined();
  });

  it('is the inverse of rewriteIn', () => {
    for (const internal of ['/no-hello', '/fr/no-hello', '/es/no-hello']) {
      const landing = rewriteIn(url(internal));
      expect(landing).toBeDefined();
      expect(rewriteOut(landing as URL)?.pathname).toBe(internal);
    }
  });
});

describe('versionOfSearch', () => {
  it('reads hello=off as the version without band', () => {
    expect(versionOfSearch({ hello: 'off' })).toBe('without-band');
  });

  it.each([{}, { hello: 'on' }, { hello: 1 }, { other: 'off' }])(
    'reads %j as the version with band',
    (search) => {
      expect(versionOfSearch(search)).toBe('with-band');
    },
  );
});
