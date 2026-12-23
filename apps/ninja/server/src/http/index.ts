/**
 * Package http — the Fastify instance of Ninja: routes of the action loop, the reply tasks, the visits and their results, the places, Reddit (account, subreddits, moderation removals), sites and style examples, health, the built UI in production, error bodies, request logs.
 *
 * Design: features/ninja-epic/action-loop-spike/action-loop-spike.design.md
 * Requirements: R-ACTIONLOOP-01, R-ACTIONLOOP-21, R-ACTIONLOOP-22, R-ACTIONLOOP-23, R-ACTIONLOOP-24, R-ACTIONLOOP-25, R-ACTIONLOOP-26
 *
 * Design: features/ninja-epic/ninja-skeleton/ninja-skeleton.design.md
 * Requirements: R-NINJASKELETON-41, R-NINJASKELETON-42, R-NINJASKELETON-43, R-NINJASKELETON-45
 *
 * Design: features/ninja-epic/forum-reply/forum-reply.design.md
 * Requirements: R-FORUMREPLY-01, R-FORUMREPLY-02, R-FORUMREPLY-03, R-FORUMREPLY-04, R-FORUMREPLY-05, R-FORUMREPLY-06, R-FORUMREPLY-07, R-FORUMREPLY-08, R-FORUMREPLY-23, R-FORUMREPLY-42, R-FORUMREPLY-61, R-FORUMREPLY-62, R-FORUMREPLY-63, R-FORUMREPLY-66, R-FORUMREPLY-101, R-FORUMREPLY-102
 *
 * Design: features/ninja-epic/source-visit/source-visit.design.md
 * Requirements: R-SOURCEVISIT-02, R-SOURCEVISIT-03, R-SOURCEVISIT-05, R-SOURCEVISIT-21, R-SOURCEVISIT-41, R-SOURCEVISIT-42, R-SOURCEVISIT-43, R-SOURCEVISIT-61, R-SOURCEVISIT-62, R-SOURCEVISIT-63
 *
 * Design: features/ninja-epic/reddit-ratio/reddit-ratio.design.md
 * Requirements: R-REDDITRATIO-24, R-REDDITRATIO-41, R-REDDITRATIO-45, R-REDDITRATIO-61
 *
 * Design: features/ninja-epic/ninja-deploy/ninja-deploy.design.md
 * Requirements: R-NINJADEPLOY-81, R-NINJADEPLOY-121
 */
export { buildServer } from './server.ts';
export type { ServerConfig } from './server.ts';
