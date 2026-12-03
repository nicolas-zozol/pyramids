/**
 * Package visits — the sources Ninja visits, their cadence, the threads Claude spots on a visit and the decisions on them.
 *
 * Design: features/ninja-epic/source-visit/source-visit.design.md
 * Requirements: R-SOURCEVISIT-01, R-SOURCEVISIT-02, R-SOURCEVISIT-03, R-SOURCEVISIT-04, R-SOURCEVISIT-05, R-SOURCEVISIT-21, R-SOURCEVISIT-22, R-SOURCEVISIT-23, R-SOURCEVISIT-24, R-SOURCEVISIT-25, R-SOURCEVISIT-26, R-SOURCEVISIT-41, R-SOURCEVISIT-42, R-SOURCEVISIT-43, R-SOURCEVISIT-44, R-SOURCEVISIT-61, R-SOURCEVISIT-62, R-SOURCEVISIT-63, R-SOURCEVISIT-64, R-SOURCEVISIT-81
 */
export { createClock } from './clock.ts';
export { parseSpottedResult } from './parse-spotted.ts';
export { isRefused } from './source-store.ts';
export { createVisits } from './visits.ts';
export type {
  Clock,
  Day,
  DepositOutcome,
  ForumStats,
  Refused,
  Source,
  SpottedResult,
  SpottedThread,
  ThreadState,
  VisitErrorCode,
  VisitSchedule,
  VisitsDeps,
  VisitThread,
  VisitThreads,
  VisitView,
} from './types.ts';
