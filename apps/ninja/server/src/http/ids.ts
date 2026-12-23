const DIGITS = /^\d+$/;

/** A positive id of the database (int4) read from a path or query text, else undefined. */
export function parseId(raw: unknown): number | undefined {
  if (typeof raw !== 'string' || !DIGITS.test(raw)) {
    return undefined;
  }
  const value = Number(raw);
  return Number.isSafeInteger(value) && value <= 2_147_483_647 ? value : undefined;
}

/** Like parseId, for the `after` cursor of the long-poll, where 0 and ids past int4 are valid. */
export function parseCursor(raw: unknown): number | undefined {
  if (typeof raw !== 'string' || !DIGITS.test(raw)) {
    return undefined;
  }
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : undefined;
}
