/**
 * Package reddit — the verdict of the reddit places (ratio, rules, karma), the pause of a subreddit after a moderation removal and the header of the Reddit account.
 *
 * Design: features/ninja-epic/reddit-ratio/reddit-ratio.design.md
 * Requirements: R-REDDITRATIO-01, R-REDDITRATIO-02, R-REDDITRATIO-03, R-REDDITRATIO-04, R-REDDITRATIO-05, R-REDDITRATIO-21, R-REDDITRATIO-22, R-REDDITRATIO-24, R-REDDITRATIO-25, R-REDDITRATIO-41, R-REDDITRATIO-42, R-REDDITRATIO-43, R-REDDITRATIO-44, R-REDDITRATIO-45, R-REDDITRATIO-61, R-REDDITRATIO-62
 */
export { parseRedditAccount } from './parse.ts';
export { createReddit } from './reddit.ts';
export { RemovalRejected } from './types.ts';
export type {
  ModerationRemovalAction,
  Pause,
  Pauses,
  Ratio,
  Reddit,
  RedditAccount,
  RedditAccountInput,
  RedditAccounts,
  RedditBlock,
  RedditDeps,
  ShadowbanCheck,
} from './types.ts';
