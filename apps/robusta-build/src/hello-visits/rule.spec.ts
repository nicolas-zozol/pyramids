import { describe, expect, it } from 'vitest';
import { decide } from './rule.ts';

const VISITS = (n: number) =>
  `rb_visits=${n}; Path=/; Max-Age=15552000; Secure; HttpOnly; SameSite=Lax`;
const SEEN = 'rb_seen=1; Path=/; Max-Age=1800; Secure; HttpOnly; SameSite=Lax';

describe('decide, the table of the story', () => {
  it.each([
    ['no Cookie header', null],
    ['an empty Cookie header', ''],
    ['an unrelated cookie', 'theme=dark'],
    ['rb_seen alone', 'rb_seen=1'],
    ['rb_visits=abc', 'rb_visits=abc'],
  ])('%s: with band, rb_visits=1 and rb_seen=1', (_name, header) => {
    expect(decide(header)).toEqual({
      version: 'with-band',
      setCookies: [VISITS(1), SEEN],
    });
  });

  it.each([
    [1, 2],
    [2, 3],
  ])(
    'rb_visits=%i and no rb_seen: with band, rb_visits=%i and rb_seen=1',
    (received, written) => {
      expect(decide(`rb_visits=${received}`)).toEqual({
        version: 'with-band',
        setCookies: [VISITS(written), SEEN],
      });
    },
  );

  it.each([1, 2, 3])(
    'rb_visits=%i and rb_seen: with band, no Set-Cookie',
    (n) => {
      expect(decide(`rb_visits=${n}; rb_seen=1`)).toEqual({
        version: 'with-band',
        setCookies: [],
      });
    },
  );

  it('rb_visits=3 and no rb_seen: without band, rb_visits=4 alone', () => {
    expect(decide('rb_visits=3')).toEqual({
      version: 'without-band',
      setCookies: [VISITS(4)],
    });
  });

  it.each(['rb_visits=4', 'rb_visits=4; rb_seen=1', 'rb_seen=0; rb_visits=4'])(
    '%s: without band, no Set-Cookie',
    (header) => {
      expect(decide(header)).toEqual({
        version: 'without-band',
        setCookies: [],
      });
    },
  );
});

describe('decide, reading the Cookie header', () => {
  it.each(['0', '5', '04', ' 4', '4 ', '+3', '3.0', '', '0x3', '٣'])(
    'reads rb_visits=%j as absent',
    (value) => {
      expect(decide(`rb_visits=${value}`).setCookies).toEqual([
        VISITS(1),
        SEEN,
      ]);
    },
  );

  it('counts rb_seen as present whatever its value, even with no value', () => {
    expect(decide('rb_visits=3; rb_seen=').setCookies).toEqual([]);
    expect(decide('rb_visits=3; rb_seen').setCookies).toEqual([]);
    expect(decide('rb_visits=3; rb_seen=nope').setCookies).toEqual([]);
  });

  it('takes the first occurrence of a repeated name', () => {
    expect(decide('rb_visits=4; rb_visits=1').version).toBe('without-band');
    expect(decide('rb_visits=abc; rb_visits=4').version).toBe('with-band');
  });

  it('does not take a name that only ends or starts like the cookie', () => {
    expect(decide('xrb_visits=4; rb_visits_x=4').version).toBe('with-band');
    expect(decide('rb_visits=3; xrb_seen=1').setCookies).toEqual([VISITS(4)]);
  });

  it('never throws and never echoes a received value', () => {
    for (const header of [
      '=',
      ';;;',
      'rb_visits',
      '\u0000',
      'a'.repeat(10_000),
      'rb_visits=4;rb_seen=1;;',
    ]) {
      const { setCookies } = decide(header);
      expect(setCookies.join('|')).not.toContain('a'.repeat(20));
    }
    expect(decide('rb_visits=<script>').setCookies).toEqual([VISITS(1), SEEN]);
  });
});

describe('the Set-Cookie values', () => {
  it('carry exactly the attributes of the story: no Domain, SameSite=Lax', () => {
    for (const header of [null, 'rb_visits=1', 'rb_visits=3']) {
      for (const cookie of decide(header).setCookies) {
        expect(cookie).toMatch(
          /^rb_(visits=[1-4]; Path=\/; Max-Age=15552000|seen=1; Path=\/; Max-Age=1800); Secure; HttpOnly; SameSite=Lax$/,
        );
        expect(cookie).not.toMatch(/Domain|Strict/i);
      }
    }
  });
});
