import { API_ORIGIN } from './api-origin.ts';

export type WaitlistResult = 'joined' | 'wrong-address' | 'failed';

export type LeaveResult = 'left' | 'wrong-address' | 'failed';

export interface WaitlistClient {
  /** Sends the email and the decoy as typed, and never reads the decoy. */
  join(email: string, website: string): Promise<WaitlistResult>;
  /** Sends the address as typed; left also stands for an unknown address. */
  leave(email: string): Promise<LeaveResult>;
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
  async function post(path: string, body: object): Promise<number | undefined> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await send(`${origin}${path}`, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      return response.status;
    } catch {
      return undefined;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async join(email, website) {
      const status = await post('/waitlists/rooftop', { email, website });
      if (status === 200) {
        return 'joined';
      }
      return status === 422 ? 'wrong-address' : 'failed';
    },
    async leave(email) {
      const status = await post('/waitlists/rooftop/leave', { email });
      if (status === 200) {
        return 'left';
      }
      return status === 422 ? 'wrong-address' : 'failed';
    },
  };
}

/** The client of the site, on the API origin the build wrote. */
export const waitlistClient: WaitlistClient = createWaitlistClient({
  origin: API_ORIGIN,
  fetch: (input, init) => globalThis.fetch(input, init),
});
