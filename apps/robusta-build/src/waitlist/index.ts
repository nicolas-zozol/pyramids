/**
 * Package waitlist — the site's client of the waiting list API: sends an address, tells joined, wrong address or failed.
 *
 * Design: features/joinlist/joinlist.design.md
 * Requirements: R-JOINLIST-61, R-JOINLIST-62
 */
export { createWaitlistClient, waitlistClient } from './client.ts';
export type {
  WaitlistClient,
  WaitlistClientOptions,
  WaitlistResult,
} from './client.ts';
