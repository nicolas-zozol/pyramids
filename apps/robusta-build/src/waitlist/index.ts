/**
 * Package waitlist — the site's client of the waiting list API: sends an address to join or to leave, tells joined or left, wrong address or failed.
 *
 * Design: features/joinlist/joinlist.design.md
 * Requirements: R-JOINLIST-61, R-JOINLIST-62
 * Design: features/leavelist/leavelist.design.md
 * Requirements: R-LEAVELIST-21
 */
export { createWaitlistClient, waitlistClient } from './client.ts';
export type {
  LeaveResult,
  WaitlistClient,
  WaitlistClientOptions,
  WaitlistResult,
} from './client.ts';
