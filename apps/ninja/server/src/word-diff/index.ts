/**
 * Package word-diff — the word-level difference between a draft and its published version, and the share retouched.
 *
 * Design: features/ninja-epic/forum-reply/forum-reply.design.md
 * Requirements: R-FORUMREPLY-85, R-FORUMREPLY-86
 */
export { createWordDiffer } from './word-diff.ts';
export type { TextDiff, WordDiffer } from './word-diff.ts';
