import type { NewAction } from './types.ts';

/** The NewAction held by a request body, or undefined when the body is not a valid open-url action. */
export function parseNewAction(body: unknown): NewAction | undefined {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return undefined;
  }
  const { type, url } = body as Record<string, unknown>;
  if (type !== 'open-url' || typeof url !== 'string') {
    return undefined;
  }
  try {
    const { protocol } = new URL(url);
    if (protocol !== 'http:' && protocol !== 'https:') {
      return undefined;
    }
  } catch {
    return undefined;
  }
  return { type, url };
}
