import type { WaitlistClient, WaitlistResult } from '../waitlist/index.ts';

/** The five states of the waiting list popup. */
export type PopupState = 'idle' | 'sending' | WaitlistResult;

export interface Typed {
  /** What `input.validity.valid` says of the address. */
  valid: boolean;
  email: string;
  website: string;
}

/** The state a submit leads to: an address the browser refuses never leaves, the others go to the client. */
export async function stateAfterSubmit(
  { valid, email, website }: Typed,
  client: WaitlistClient,
): Promise<WaitlistResult> {
  return valid ? client.join(email, website) : 'wrong-address';
}

/** The class of the form: the invalid class only in the wrong-address state. */
export function formClassOf(state: PopupState): string {
  return state === 'wrong-address'
    ? 'sk-field rb-waitlist-form is-invalid'
    : 'sk-field rb-waitlist-form';
}
