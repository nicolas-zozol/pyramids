/**
 * Package places — the places where Nicolas posts, their account counters, rules and the verdict on a link.
 *
 * Design: features/ninja-epic/forum-reply/forum-reply.design.md
 * Requirements: R-FORUMREPLY-03, R-FORUMREPLY-21, R-FORUMREPLY-22, R-FORUMREPLY-23, R-FORUMREPLY-41, R-FORUMREPLY-42
 *
 * Design: features/ninja-epic/reddit-ratio/reddit-ratio.design.md
 * Requirements: R-REDDITRATIO-21, R-REDDITRATIO-22, R-REDDITRATIO-24, R-REDDITRATIO-26
 */
export { createPlaceBook } from './place-book.ts';
export { PlaceError } from './types.ts';
export type {
  AccountCounters,
  LinkVerdict,
  Place,
  PlaceBook,
  PlaceBookDeps,
  PlaceRules,
  PlaceView,
  Platform,
  Ratio,
  RedditBlock,
  SelfPromotion,
  VerdictReason,
  VerdictRule,
} from './types.ts';
