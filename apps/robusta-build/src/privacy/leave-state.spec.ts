import { describe, expect, it, vi } from 'vitest';
import type { LeaveResult, WaitlistClient } from '../waitlist/index.ts';
import { stateAfterLeave } from './leave-state.ts';

const clientAnswering = (result: LeaveResult): WaitlistClient => ({
  join: vi.fn(async () => 'failed' as const),
  leave: vi.fn(async () => result),
});

// R-LEAVELIST-25: an address the browser refuses never leaves; the answers of the client are the states.
describe('stateAfterLeave', () => {
  it('is wrong-address, with no request, when the browser refuses the address', async () => {
    const client = clientAnswering('left');

    expect(await stateAfterLeave({ valid: false, email: '' }, client)).toBe(
      'wrong-address',
    );
    expect(client.leave).not.toHaveBeenCalled();
  });

  it.each<LeaveResult>(['left', 'wrong-address', 'failed'])(
    'is %s when the client answers it',
    async (result) => {
      const client = clientAnswering(result);

      expect(
        await stateAfterLeave({ valid: true, email: ' a@b.co ' }, client),
      ).toBe(result);
      expect(client.leave).toHaveBeenCalledWith(' a@b.co ');
    },
  );
});
