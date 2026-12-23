/**
 * Package sites — the sites Ninja promotes, loaded from the seed file, with their published sitemap and the UTM of a final link.
 *
 * Design: features/ninja-epic/forum-reply/forum-reply.design.md
 * Requirements: R-FORUMREPLY-21, R-FORUMREPLY-61, R-FORUMREPLY-62, R-FORUMREPLY-64
 */
export { createSiteBook, finalUrlOf } from './site-book.ts';
export { SeedError, SiteError } from './types.ts';
export type { Site, SiteBook, SiteBookDeps } from './types.ts';
