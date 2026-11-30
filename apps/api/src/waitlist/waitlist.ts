import { randomBytes } from 'node:crypto';
import type { Pool } from 'pg';

export type WaitlistName = 'rooftop';

export interface Submission {
  email: unknown;
  website: unknown;
}

export type JoinOutcome = 'joined' | 'quarantined' | 'wrong-address';

export type LeaveOutcome = 'left' | 'wrong-address';

export interface Waitlist {
  /** Decoy first: absent, not a string or not empty once trimmed is quarantined; then the address, cut and lowercased; an existing entry is never updated. */
  join(submission: Submission): Promise<JoinOutcome>;
  /** Removes the entry of the token; an unknown token does nothing. */
  leave(token: string): Promise<void>;
  /** Normalised as join; removes the entry of the address from this list, known or not: left; never reads nor writes the quarantine. */
  leaveByAddress(email: unknown): Promise<LeaveOutcome>;
}

const MAX_ADDRESS_LENGTH = 254;

// The "valid email address" rule of the WHATWG HTML standard, the one of input type="email".
const WHATWG_EMAIL =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

/** The waiting list `name` stored in `pool`. */
export function createWaitlist(
  name: WaitlistName,
  pool: Pick<Pool, 'query'>,
): Waitlist {
  return {
    async join({ email, website }) {
      if (typeof website !== 'string' || website.trim() !== '') {
        await pool.query(
          'INSERT INTO waitlist_quarantine (list, email, website) VALUES ($1, $2, $3)',
          [name, asText(email), asText(website)],
        );
        return 'quarantined';
      }
      const address = normalize(email);
      if (address === undefined) {
        return 'wrong-address';
      }
      await pool.query(
        'INSERT INTO waitlist_entry (list, email, leave_token) VALUES ($1, $2, $3) ON CONFLICT (list, email) DO NOTHING',
        [name, address, randomBytes(32).toString('base64url')],
      );
      return 'joined';
    },
    async leave(token) {
      await pool.query(
        'DELETE FROM waitlist_entry WHERE list = $1 AND leave_token = $2',
        [name, token],
      );
    },
    async leaveByAddress(email) {
      const address = normalize(email);
      if (address === undefined) {
        return 'wrong-address';
      }
      await pool.query(
        'DELETE FROM waitlist_entry WHERE list = $1 AND email = $2',
        [name, address],
      );
      return 'left';
    },
  };
}

function normalize(email: unknown): string | undefined {
  if (typeof email !== 'string') {
    return undefined;
  }
  const address = email.trim().toLowerCase();
  return address.length > 0 &&
    address.length <= MAX_ADDRESS_LENGTH &&
    WHATWG_EMAIL.test(address)
    ? address
    : undefined;
}

function asText(value: unknown): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  return typeof value === 'string' ? value : JSON.stringify(value);
}
