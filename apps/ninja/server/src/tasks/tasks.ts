import { createWordDiffer } from '../word-diff/index.ts';
import { createReplyResults } from './reply-results.ts';
import { createQueue } from './task-queue.ts';
import type { Tasks, TasksDeps } from './types.ts';

/** The tasks of the app, bound once to the pool and to the place book of a db. */
export function createTasks({ pool, places }: TasksDeps): Tasks {
  const differ = createWordDiffer();
  return {
    createTaskQueue: (db) => createQueue(db, places(db), differ),
    results: createReplyResults(pool, (client) => places(client), differ),
  };
}
