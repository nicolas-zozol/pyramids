/**
 * Package waitlist — the business decision of a waiting list: the decoy first, then the address, then the entry; and the exit by token or by address.
 *
 * Design: features/joinlist/joinlist.design.md
 * Requirements: R-JOINLIST-02, R-JOINLIST-04, R-JOINLIST-05, R-JOINLIST-06, R-JOINLIST-07
 *
 * Design: features/leavelist/leavelist.design.md
 * Requirements: R-LEAVELIST-02, R-LEAVELIST-05
 */
export { createWaitlist } from './waitlist.ts';
export type {
  JoinOutcome,
  LeaveOutcome,
  Submission,
  Waitlist,
  WaitlistName,
} from './waitlist.ts';
