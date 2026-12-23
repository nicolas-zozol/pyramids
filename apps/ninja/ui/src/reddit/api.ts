import type { RedditAccount, RemovalInput, SubredditView } from './types.ts';

/** A refusal of the server: its status and its `error` code. */
export class RedditApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export interface RedditApi {
  /** null while Claude Code never deposited the account (404). */
  account(): Promise<RedditAccount | null>;
  subreddits(): Promise<SubredditView[]>;
  /** Posts a moderation-removal action; throws RedditApiError on a refusal. */
  reportRemoval(input: RemovalInput): Promise<void>;
}

/** The calls of the Reddit tab to /api, on the fetch given. */
export function createRedditApi(fetchFn: typeof fetch): RedditApi {
  async function call(method: string, path: string, body?: unknown): Promise<{ status: number; json: unknown }> {
    const response = await fetchFn(path, {
      method,
      ...(body === undefined
        ? {}
        : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    });
    const json: unknown = await response.json().catch(() => ({}));
    if (!response.ok && response.status !== 404) {
      throw new RedditApiError(response.status, (json as { error?: string }).error ?? 'unavailable');
    }
    return { status: response.status, json };
  }
  return {
    async account() {
      const { status, json } = await call('GET', '/api/reddit/account');
      return status === 404 ? null : (json as RedditAccount);
    },
    async subreddits() {
      const { json } = await call('GET', '/api/reddit/subreddits');
      return (json as { subreddits: SubredditView[] }).subreddits;
    },
    async reportRemoval(input) {
      const { status, json } = await call('POST', '/api/actions', { type: 'moderation-removal', ...input });
      if (status === 404) {
        throw new RedditApiError(404, (json as { error?: string }).error ?? 'place-not-found');
      }
    },
  };
}
