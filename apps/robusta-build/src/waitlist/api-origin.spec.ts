import { describe, expect, it } from 'vitest';
import { apiOriginOf, PRODUCTION_API_ORIGIN } from './api-origin.ts';

// R-JOINLIST-62: an empty value, or none, is the production API.
describe('apiOriginOf', () => {
  it('reads the origin the build wrote', () => {
    expect(apiOriginOf('https://api.recette.robusta.build')).toBe(
      'https://api.recette.robusta.build',
    );
  });

  it.each([undefined, '', '   '])(
    'falls back to the production API for %j',
    (value) => {
      expect(apiOriginOf(value)).toBe(PRODUCTION_API_ORIGIN);
      expect(PRODUCTION_API_ORIGIN).toBe('https://api.robusta.build');
    },
  );
});
