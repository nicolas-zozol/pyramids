/**
 * Package waitlist — the business decision of a waiting list: the decoy first, then the address, then the entry; and the exit by token.
 *
 * Design: features/joinlist/joinlist.design.md
 * Requirements: R-JOINLIST-02, R-JOINLIST-04, R-JOINLIST-05, R-JOINLIST-06, R-JOINLIST-07
 */
export { createWaitlist } from './waitlist.ts';
export type {
  JoinOutcome,
  Submission,
  Waitlist,
  WaitlistName,
} from './waitlist.ts';
