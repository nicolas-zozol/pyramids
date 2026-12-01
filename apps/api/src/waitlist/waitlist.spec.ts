import type { Pool } from 'pg';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { freshPool } from '../test-support/database.ts';
import { createWaitlist } from './index.ts';

let pool: Pool;

afterAll(async () => {
  await pool.end();
});

beforeEach(async () => {
  pool ??= await freshPool();
  await pool.query('TRUNCATE waitlist_entry, waitlist_quarantine');
});

const entries = async () =>
  (
    await pool.query(
      'SELECT email, leave_token FROM waitlist_entry ORDER BY email',
    )
  ).rows;
const quarantine = async () =>
  (
    await pool.query(
      'SELECT email, website, received_at FROM waitlist_quarantine ORDER BY id',
    )
  ).rows;

const submit = (email: unknown, website: unknown = '') => ({ email, website });
const submitWithoutDecoy = (email: unknown) => ({ email, website: undefined });

// R-JOINLIST-02: the decoy decides first, then the address, then the entry.
describe('join', () => {
  it('registers a valid address, cut and lowercased', async () => {
    const outcome = await createWaitlist('rooftop', pool).join(
      submit('  Ada@Example.com '),
    );

    expect(outcome).toBe('joined');
    expect((await entries()).map((row) => row.email)).toEqual([
      'ada@example.com',
    ]);
  });

  it('takes a decoy of spaces alone for an empty one', async () => {
    const outcome = await createWaitlist('rooftop', pool).join(
      submit('ada@example.com', '   '),
    );

    expect(outcome).toBe('joined');
    expect(await entries()).toHaveLength(1);
  });

  it.each([
    ['a filled decoy', 'https://spam.example'],
    ['a number', 12],
    ['an object', { a: 1 }],
    ['null', null],
  ])('quarantines %s and registers nothing', async (_name, website) => {
    const outcome = await createWaitlist('rooftop', pool).join(
      submit('bot@example.com', website),
    );

    expect(outcome).toBe('quarantined');
    expect(await entries()).toEqual([]);
    const kept = await quarantine();
    expect(kept).toHaveLength(1);
    expect(kept[0].email).toBe('bot@example.com');
    expect(kept[0].received_at).toBeInstanceOf(Date);
  });

  it('quarantines an absent decoy and registers nothing', async () => {
    const outcome = await createWaitlist('rooftop', pool).join(
      submitWithoutDecoy('bot@example.com'),
    );

    expect(outcome).toBe('quarantined');
    expect(await entries()).toEqual([]);
    expect(await quarantine()).toHaveLength(1);
  });

  it('keeps the decoy and the address as received, null when absent', async () => {
    await createWaitlist('rooftop', pool).join({
      email: undefined,
      website: 'x',
    });
    await createWaitlist('rooftop', pool).join({
      email: ' Bot@Example.com ',
      website: undefined,
    });

    const kept = await quarantine();
    expect(kept.map((row) => [row.email, row.website])).toEqual([
      [null, 'x'],
      [' Bot@Example.com ', null],
    ]);
  });

  it('answers wrong-address for an invalid or empty address, and writes nothing', async () => {
    const rooftop = createWaitlist('rooftop', pool);

    for (const email of [
      '',
      '   ',
      'name.example.com',
      'a@',
      'a b@example.com',
      12,
      undefined,
      'a'.repeat(250) + '@example.com',
    ]) {
      expect(await rooftop.join(submit(email)), String(email)).toBe(
        'wrong-address',
      );
    }
    expect(await entries()).toEqual([]);
    expect(await quarantine()).toEqual([]);
  });

  it('judges the decoy before the address: a filled decoy with a bad address is quarantined', async () => {
    expect(
      await createWaitlist('rooftop', pool).join(submit('nope', 'filled')),
    ).toBe('quarantined');
  });

  // R-JOINLIST-04
  it('keeps the row and the token of an address that joins again, whatever its case and spaces', async () => {
    const rooftop = createWaitlist('rooftop', pool);
    await rooftop.join(submit('Ada@Example.com'));
    const [first] = await entries();

    await rooftop.join(submit('ada@example.com '));
    await rooftop.join(submit('ada@example.com'));

    expect(await entries()).toEqual([first]);
  });

  it('leaves one row for two concurrent joins of the same address', async () => {
    const rooftop = createWaitlist('rooftop', pool);

    await Promise.all(
      Array.from({ length: 8 }, () => rooftop.join(submit('ada@example.com'))),
    );

    expect(await entries()).toHaveLength(1);
  });

  it('leaves a subscriber and his token intact when a decoy submission carries his address', async () => {
    const rooftop = createWaitlist('rooftop', pool);
    await rooftop.join(submit('ada@example.com'));
    const before = await entries();

    for (let i = 0; i < 50; i++) {
      await rooftop.join(submit('ada@example.com', 'bot'));
    }

    expect(await entries()).toEqual(before);
    expect(await quarantine()).toHaveLength(50);
  });

  // R-JOINLIST-05
  it('gives each entry a token of 32 random bytes in base64url, unique', async () => {
    const rooftop = createWaitlist('rooftop', pool);
    await rooftop.join(submit('a@example.com'));
    await rooftop.join(submit('b@example.com'));

    const tokens = (await entries()).map((row) => row.leave_token as string);
    for (const token of tokens) {
      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    }
    expect(new Set(tokens).size).toBe(2);
  });
});

// R-JOINLIST-06
describe('leave', () => {
  it('removes the entry of the token, and nothing else', async () => {
    const rooftop = createWaitlist('rooftop', pool);
    await rooftop.join(submit('a@example.com'));
    await rooftop.join(submit('b@example.com'));
    const [a] = await entries();

    await rooftop.leave(a.leave_token);

    expect((await entries()).map((row) => row.email)).toEqual([
      'b@example.com',
    ]);
  });

  it('does nothing for an unknown or used token', async () => {
    const rooftop = createWaitlist('rooftop', pool);
    await rooftop.join(submit('a@example.com'));
    const [a] = await entries();

    await rooftop.leave('unknown');
    await rooftop.leave(a.leave_token);
    await rooftop.leave(a.leave_token);

    expect(await entries()).toEqual([]);
  });

  it('lets the subscriber leave while the quarantine keeps its line', async () => {
    const rooftop = createWaitlist('rooftop', pool);
    await rooftop.join(submit('a@example.com'));
    await rooftop.join(submit('a@example.com', 'bot'));
    const [a] = await entries();

    await rooftop.leave(a.leave_token);

    expect(await entries()).toEqual([]);
    expect(await quarantine()).toHaveLength(1);
  });

  it('gives a new token to an address that joins again: the old one stays unknown', async () => {
    const rooftop = createWaitlist('rooftop', pool);
    await rooftop.join(submit('a@example.com'));
    const [old] = await entries();
    await rooftop.leave(old.leave_token);
    await rooftop.join(submit('a@example.com'));
    const [fresh] = await entries();

    await rooftop.leave(old.leave_token);

    expect(fresh.leave_token).not.toBe(old.leave_token);
    expect(await entries()).toHaveLength(1);
  });
});

// R-LEAVELIST-02, AC-LEAVELIST-2, AC-LEAVELIST-7
describe('leaveByAddress', () => {
  it('removes the entry of the address, cut and lowercased, and nothing else', async () => {
    const rooftop = createWaitlist('rooftop', pool);
    await rooftop.join(submit('Ann@Example.com'));
    await rooftop.join(submit('bob@example.com'));

    const outcome = await rooftop.leaveByAddress('  ann@example.com ');

    expect(outcome).toBe('left');
    expect((await entries()).map((row) => row.email)).toEqual([
      'bob@example.com',
    ]);
  });

  it('answers left for an unknown or already removed address', async () => {
    const rooftop = createWaitlist('rooftop', pool);
    await rooftop.join(submit('a@example.com'));
    await rooftop.leaveByAddress('a@example.com');

    expect(await rooftop.leaveByAddress('a@example.com')).toBe('left');
    expect(await rooftop.leaveByAddress('nobody@example.com')).toBe('left');
    expect(await entries()).toEqual([]);
  });

  it.each([
    [''],
    ['   '],
    ['name.example.com'],
    [undefined],
    [null],
    [12],
    [{}],
  ])(
    'answers wrong-address for %j without touching the database',
    async (email) => {
      const query = vi.fn();
      const rooftop = createWaitlist('rooftop', { query } as unknown as Pool);

      expect(await rooftop.leaveByAddress(email)).toBe('wrong-address');
      expect(query).not.toHaveBeenCalled();
    },
  );

  it('answers wrong-address for an address over 254 characters', async () => {
    const long = `${'a'.repeat(250)}@example.com`;

    expect(await createWaitlist('rooftop', pool).leaveByAddress(long)).toBe(
      'wrong-address',
    );
  });

  it('keeps the quarantine line of an address that is only there, and of one that leaves', async () => {
    const rooftop = createWaitlist('rooftop', pool);
    await rooftop.join(submit('a@example.com'));
    await rooftop.join(submit('a@example.com', 'bot'));
    await rooftop.join(submit('only@example.com', 'bot'));

    await rooftop.leaveByAddress('a@example.com');
    const outcome = await rooftop.leaveByAddress('only@example.com');

    expect(outcome).toBe('left');
    expect(await entries()).toEqual([]);
    expect((await quarantine()).map((row) => row.email).sort()).toEqual([
      'a@example.com',
      'only@example.com',
    ]);
  });

  it('lets an address join again with a new token after it left', async () => {
    const rooftop = createWaitlist('rooftop', pool);
    await rooftop.join(submit('a@example.com'));
    const [first] = await entries();
    await rooftop.leaveByAddress('a@example.com');
    await rooftop.join(submit('a@example.com'));

    const [second] = await entries();
    expect(second.email).toBe('a@example.com');
    expect(second.leave_token).not.toBe(first.leave_token);
  });
});
