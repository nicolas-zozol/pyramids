import type { LeaveResult, WaitlistClient } from '../waitlist/index.ts';

/** The five states of the leave page. */
export type LeaveState = 'idle' | 'sending' | LeaveResult;

export interface TypedAddress {
  /** What `input.validity.valid` says of the address. */
  valid: boolean;
  email: string;
}

/** The state a submit leads to: an address the browser refuses never leaves, the others go to the client. */
export async function stateAfterLeave(
  { valid, email }: TypedAddress,
  client: WaitlistClient,
): Promise<LeaveResult> {
  return valid ? client.leave(email) : 'wrong-address';
}
