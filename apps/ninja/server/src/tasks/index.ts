/**
 * Package tasks — the reply tasks of Ninja, their queue, the results Claude Code deposits on them and the count of the published messages.
 *
 * Design: features/ninja-epic/forum-reply/forum-reply.design.md
 * Requirements: R-FORUMREPLY-01, R-FORUMREPLY-02, R-FORUMREPLY-03, R-FORUMREPLY-04, R-FORUMREPLY-05, R-FORUMREPLY-07, R-FORUMREPLY-09, R-FORUMREPLY-22, R-FORUMREPLY-62, R-FORUMREPLY-63, R-FORUMREPLY-65, R-FORUMREPLY-66, R-FORUMREPLY-81, R-FORUMREPLY-82, R-FORUMREPLY-83, R-FORUMREPLY-84
 *
 * Design: features/ninja-epic/source-visit/source-visit.design.md
 * Requirements: R-SOURCEVISIT-02, R-SOURCEVISIT-21, R-SOURCEVISIT-24, R-SOURCEVISIT-61, R-SOURCEVISIT-62, R-SOURCEVISIT-63
 */
export { createTasks } from './tasks.ts';
export { parseTaskResult } from './parse-result.ts';
export { cleanThreadUrl, isInsidePlace, threadKey } from './thread-key.ts';
export { TaskError } from './types.ts';
export type {
  Draft,
  DraftView,
  NewReplyTask,
  NewVisitTask,
  Publication,
  PublishedRead,
  ReplyResult,
  ReplyResults,
  ReplyState,
  SkipReason,
  Task,
  TaskQueue,
  TaskResult,
  Tasks,
  TasksDeps,
  TaskState,
  TaskType,
  TaskView,
  TextDiff,
  ThreadRead,
} from './types.ts';
