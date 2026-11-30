import { describe, expect, it, vi } from 'vitest';
import type { WaitlistClient, WaitlistResult } from '../waitlist/index.ts';
import { formClassOf, stateAfterSubmit } from './waitlist-state.ts';

const clientAnswering = (result: WaitlistResult): WaitlistClient => ({
  join: vi.fn(async () => result),
  leave: vi.fn(async () => 'failed' as const),
});

// R-JOINLIST-64: an address the browser refuses never leaves; the answers of the client are the states.
describe('stateAfterSubmit', () => {
  it('is wrong-address, with no request, when the browser refuses the address', async () => {
    const client = clientAnswering('joined');

    expect(
      await stateAfterSubmit({ valid: false, email: '', website: '' }, client),
    ).toBe('wrong-address');
    expect(client.join).not.toHaveBeenCalled();
  });

  it.each<WaitlistResult>(['joined', 'wrong-address', 'failed'])(
    'is %s when the client says so',
    async (result) => {
      expect(
        await stateAfterSubmit(
          { valid: true, email: 'a@b.co', website: '' },
          clientAnswering(result),
        ),
      ).toBe(result);
    },
  );

  it('hands the address and the decoy to the client as typed', async () => {
    const client = clientAnswering('joined');

    await stateAfterSubmit(
      { valid: true, email: ' a@b.co ', website: 'x' },
      client,
    );

    expect(client.join).toHaveBeenCalledWith(' a@b.co ', 'x');
  });
});

// FIX-JOINLIST-3: the invalid class is a class of its own, never glued to the previous one.
describe('formClassOf', () => {
  it('adds is-invalid as a separate class in the wrong-address state', () => {
    expect(formClassOf('wrong-address').split(' ')).toEqual([
      'sk-field',
      'rb-waitlist-form',
      'is-invalid',
    ]);
  });

  it.each(['idle', 'sending', 'joined', 'failed'] as const)(
    'adds no invalid class in the %s state',
    (state) => {
      expect(formClassOf(state)).toBe('sk-field rb-waitlist-form');
    },
  );
});
