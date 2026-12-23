/**
 * Package shell — the frame of the Ninja UI: header, the three platform tabs read from the path, the content area of the current tab.
 *
 * Design: features/ninja-epic/ninja-skeleton/ninja-skeleton.design.md
 * Requirements: R-NINJASKELETON-61, R-NINJASKELETON-62
 *
 * Design: features/ninja-epic/forum-reply/forum-reply.design.md
 * Requirements: R-FORUMREPLY-121
 *
 * Design: features/ninja-epic/ninja-deploy/ninja-deploy.design.md
 * Requirements: R-NINJADEPLOY-123
 */
export { platformOfPath } from './platform.ts';
export type { Platform } from './platform.ts';
export { Shell } from './Shell.tsx';
export type { ShellProps } from './Shell.tsx';
export { reloadOnUnauthorized } from './unauthorized.ts';
