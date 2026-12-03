import { createSchedule } from './schedule.ts';
import { createThreads } from './threads.ts';
import type { VisitSchedule, VisitsDeps, VisitThreads } from './types.ts';

/** The visits of the app, bound once to the pool, the tasks and the place book. */
export function createVisits(deps: VisitsDeps): { schedule: VisitSchedule; threads: VisitThreads } {
  return { schedule: createSchedule(deps.pool, deps.tasks), threads: createThreads(deps) };
}
