import type { RedditAccountInput } from './types.ts';

const isInt = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && Math.abs(value) <= 2_147_483_647;

/** The RedditAccountInput a request body holds, extra fields dropped, or undefined when it is not valid. */
export function parseRedditAccount(body: unknown): RedditAccountInput | undefined {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return undefined;
  }
  const { username, ageDays, karma, shadowban } = body as Record<string, unknown>;
  const k = karma as { posts?: unknown; comments?: unknown } | null | undefined;
  if (
    typeof username !== 'string' ||
    username.trim() === '' ||
    username.includes('\u0000') ||
    !isInt(ageDays) ||
    ageDays < 0 ||
    typeof k !== 'object' ||
    k === null ||
    !isInt(k.posts) ||
    !isInt(k.comments)
  ) {
    return undefined;
  }
  const parsed: RedditAccountInput = { username, ageDays, karma: { posts: k.posts, comments: k.comments } };
  if (shadowban === undefined) {
    return parsed;
  }
  const check = shadowban as { checkedAt?: unknown; visibleLoggedOut?: unknown } | null;
  if (
    typeof check !== 'object' ||
    check === null ||
    typeof check.checkedAt !== 'string' ||
    Number.isNaN(Date.parse(check.checkedAt)) ||
    typeof check.visibleLoggedOut !== 'boolean'
  ) {
    return undefined;
  }
  return {
    ...parsed,
    shadowban: { checkedAt: new Date(check.checkedAt).toISOString(), visibleLoggedOut: check.visibleLoggedOut },
  };
}
