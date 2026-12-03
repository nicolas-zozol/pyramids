/**
 * Package forums — the Forums tab of the Ninja UI: the queue of reply and visit tasks, the creation form, the active task with its draft and the confirmation of a publication.
 *
 * Design: features/ninja-epic/forum-reply/forum-reply.design.md
 * Requirements: R-FORUMREPLY-121, R-FORUMREPLY-122, R-FORUMREPLY-123, R-FORUMREPLY-124, R-FORUMREPLY-125, R-FORUMREPLY-142
 *
 * Design: features/ninja-epic/source-visit/source-visit.design.md
 * Requirements: R-SOURCEVISIT-101
 *
 * Design: features/ninja-epic/reddit-ratio/reddit-ratio.design.md
 * Requirements: R-REDDITRATIO-82
 *
 * Design: features/ninja-epic/ninja-deploy/ninja-deploy.design.md
 * Requirements: R-NINJADEPLOY-123
 */
export { ForumsTab, TaskBoard } from './ForumsTab.tsx';
export type { TaskBoardProps } from './ForumsTab.tsx';
export { placeLabel } from './logic.ts';
export type { LinkVerdict, PlaceRules, PlaceView, RedditBlock, TaskView } from './types.ts';
