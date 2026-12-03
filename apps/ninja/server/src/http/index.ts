/**
 * Package http — the Fastify instance of Ninja: routes of the action loop and its results, health, the built UI in production, error bodies, request logs.
 *
 * Design: features/ninja-epic/action-loop-spike/action-loop-spike.design.md
 * Requirements: R-ACTIONLOOP-01, R-ACTIONLOOP-21, R-ACTIONLOOP-22, R-ACTIONLOOP-23, R-ACTIONLOOP-24, R-ACTIONLOOP-25, R-ACTIONLOOP-26, R-ACTIONLOOP-41, R-ACTIONLOOP-42, R-ACTIONLOOP-63, R-ACTIONLOOP-64
 *
 * Design: features/ninja-epic/ninja-skeleton/ninja-skeleton.design.md
 * Requirements: R-NINJASKELETON-41, R-NINJASKELETON-42, R-NINJASKELETON-43, R-NINJASKELETON-45
 */
export { buildServer } from './server.ts';
export type { ServerConfig } from './server.ts';
