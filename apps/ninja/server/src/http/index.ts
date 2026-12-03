/**
 * Package http — the Fastify instance of Ninja: routes of the action loop, the reply tasks and their results, the places, sites and style examples, health, the built UI in production, error bodies, request logs.
 *
 * Design: features/ninja-epic/action-loop-spike/action-loop-spike.design.md
 * Requirements: R-ACTIONLOOP-01, R-ACTIONLOOP-21, R-ACTIONLOOP-22, R-ACTIONLOOP-23, R-ACTIONLOOP-24, R-ACTIONLOOP-25, R-ACTIONLOOP-26
 *
 * Design: features/ninja-epic/ninja-skeleton/ninja-skeleton.design.md
 * Requirements: R-NINJASKELETON-41, R-NINJASKELETON-42, R-NINJASKELETON-43, R-NINJASKELETON-45
 *
 * Design: features/ninja-epic/forum-reply/forum-reply.design.md
 * Requirements: R-FORUMREPLY-01, R-FORUMREPLY-02, R-FORUMREPLY-03, R-FORUMREPLY-04, R-FORUMREPLY-05, R-FORUMREPLY-06, R-FORUMREPLY-07, R-FORUMREPLY-08, R-FORUMREPLY-23, R-FORUMREPLY-42, R-FORUMREPLY-61, R-FORUMREPLY-62, R-FORUMREPLY-63, R-FORUMREPLY-66, R-FORUMREPLY-101, R-FORUMREPLY-102
 */
export { buildServer } from './server.ts';
export type { ServerConfig } from './server.ts';
