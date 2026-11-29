import { API_ORIGIN } from './api-origin.ts';

export type WaitlistResult = 'joined' | 'wrong-address' | 'failed';

export interface WaitlistClient {
  /** Sends the email and the decoy as typed, and never reads the decoy. */
  join(email: string, website: string): Promise<WaitlistResult>;
}

export interface WaitlistClientOptions {
  origin: string;
  fetch: typeof fetch;
}

const TIMEOUT_MS = 10_000;

/** A client of the waiting list of Rooftop on the API at `origin`. */
export function createWaitlistClient({
  origin,
  fetch: send,
}: WaitlistClientOptions): WaitlistClient {
  return {
    async join(email, website) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        const response = await send(`${origin}/waitlists/rooftop`, {
          method: 'POST',
          mode: 'cors',
          credentials: 'omit',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, website }),
          signal: controller.signal,
        });
        if (response.status === 200) {
          return 'joined';
        }
        return response.status === 422 ? 'wrong-address' : 'failed';
      } catch {
        return 'failed';
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

/** The client of the site, on the API origin the build wrote. */
export const waitlistClient: WaitlistClient = createWaitlistClient({
  origin: API_ORIGIN,
  fetch: (input, init) => globalThis.fetch(input, init),
});
