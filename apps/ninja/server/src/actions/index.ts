/**
 * Package actions — the actions of Ninja (open-url and the reply actions of a task): validation, Postgres storage and the long-poll loop above an ActionStore.
 *
 * Design: features/ninja-epic/action-loop-spike/action-loop-spike.design.md
 * Requirements: R-ACTIONLOOP-01, R-ACTIONLOOP-02, R-ACTIONLOOP-22, R-ACTIONLOOP-23, R-ACTIONLOOP-24, R-ACTIONLOOP-25, R-ACTIONLOOP-26
 *
 * Design: features/ninja-epic/ninja-skeleton/ninja-skeleton.design.md
 * Requirements: R-NINJASKELETON-23, R-NINJASKELETON-24, R-NINJASKELETON-25, R-NINJASKELETON-26
 *
 * Design: features/ninja-epic/forum-reply/forum-reply.design.md
 * Requirements: R-FORUMREPLY-06, R-FORUMREPLY-08
 *
 * Design: features/ninja-epic/source-visit/source-visit.design.md
 * Requirements: R-SOURCEVISIT-41, R-SOURCEVISIT-42, R-SOURCEVISIT-61, R-SOURCEVISIT-62
 *
 * Design: features/ninja-epic/reddit-ratio/reddit-ratio.design.md
 * Requirements: R-REDDITRATIO-41, R-REDDITRATIO-42
 *
 * Design: features/ninja-epic/ninja-deploy/ninja-deploy.design.md
 * Requirements: R-NINJADEPLOY-121
 */
export { createActionLoop } from './loop.ts';
export { createPostgresActionStore } from './postgres-store.ts';
export { parseNewAction } from './parse.ts';
export { SKIP_REASONS } from './types.ts';
export type {
  Action,
  ActionBody,
  ActionLoop,
  ActionStore,
  ModerationRemovalAction,
  NewAction,
  ReplyAction,
  SkipReason,
} from './types.ts';
