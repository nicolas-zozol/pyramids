const WINDOW_MS = 15 * 60_000;
const MAX_FAILURES = 10;

export interface AttemptLimit {
  /** Seconds until the block ends; undefined when passwords are checked. */
  retryAfterSeconds(): number | undefined;
  /** Records a wrong password; the tenth in the window opens the block. */
  fail(): void;
}

/** One counter for the whole server, in memory: 10 wrong passwords in 15 minutes block the login for 15 minutes. */
export function createAttemptLimit(now: () => number): AttemptLimit {
  let failures: number[] = [];
  let blockedUntil = 0;
  return {
    retryAfterSeconds() {
      const remaining = blockedUntil - now();
      return remaining > 0 ? Math.ceil(remaining / 1000) : undefined;
    },
    fail() {
      const at = now();
      failures = [...failures.filter((time) => at - time < WINDOW_MS), at];
      if (failures.length >= MAX_FAILURES) {
        failures = [];
        blockedUntil = at + WINDOW_MS;
      }
    },
  };
}
