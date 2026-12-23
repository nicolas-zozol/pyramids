import { createAccounts } from './accounts.ts';
import { createPauses } from './pauses.ts';
import { createVerdictRule } from './verdict.ts';
import type { Reddit, RedditDeps } from './types.ts';

/** The Reddit package of the app, bound to the pool, the publication log and the day. */
export function createReddit({ pool, publications, today }: RedditDeps): Reddit {
  const accounts = createAccounts(pool);
  return { verdictRule: createVerdictRule(publications, accounts), pauses: createPauses(pool, today), accounts };
}
