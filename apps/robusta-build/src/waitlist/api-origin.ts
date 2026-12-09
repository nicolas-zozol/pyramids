export const PRODUCTION_API_ORIGIN = 'https://api.robusta.build';

/** The API origin the build wrote, the production API when it wrote none. */
export function apiOriginOf(value: string | undefined): string {
  const origin = value?.trim();
  return origin ? origin : PRODUCTION_API_ORIGIN;
}

// The one place the origin is read: the build's `define` writes `process.env.ROBUSTA_API_ORIGIN` as a literal.
export const API_ORIGIN = apiOriginOf(process.env.ROBUSTA_API_ORIGIN);
