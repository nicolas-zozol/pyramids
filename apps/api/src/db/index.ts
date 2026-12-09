/**
 * Package db — the migrations of the app's database, applied at start.
 *
 * Design: features/joinlist/joinlist.design.md
 * Requirements: R-JOINLIST-44
 */
export { migrate, MigrationError } from './migrate.ts';
