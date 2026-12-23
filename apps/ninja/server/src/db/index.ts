/**
 * Package db — the connection to Postgres and the migrations of the app's database, applied at start.
 *
 * Design: features/ninja-epic/ninja-skeleton/ninja-skeleton.design.md
 * Requirements: R-NINJASKELETON-21, R-NINJASKELETON-22, R-NINJASKELETON-44
 *
 * Design: features/ninja-epic/forum-reply/forum-reply.design.md
 * Requirements: R-FORUMREPLY-08
 */
export { connectDatabase, DatabaseUnreachableError } from './connect.ts';
export { migrate, MigrationError } from './migrate.ts';
export { inTransaction } from './transaction.ts';
export type { Queryable } from './queryable.ts';
