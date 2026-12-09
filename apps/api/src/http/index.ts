/**
 * Package http — the Fastify instance of the app: origin check, error bodies, request logs, and one plugin per group of routes.
 *
 * Design: features/joinlist/joinlist.design.md
 * Requirements: R-JOINLIST-01, R-JOINLIST-03, R-JOINLIST-21, R-JOINLIST-22, R-JOINLIST-23, R-JOINLIST-24
 *
 * Design: features/leavelist/leavelist.design.md
 * Requirements: R-LEAVELIST-01, R-LEAVELIST-03, R-LEAVELIST-04
 */
export { buildServer } from './server.ts';
export type { ServerConfig } from './server.ts';
