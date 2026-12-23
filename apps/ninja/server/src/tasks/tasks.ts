import { createWordDiffer } from '../word-diff/index.ts';
import { createReplyResults } from './reply-results.ts';
import { createQueue } from './task-queue.ts';
import type { Tasks, TasksDeps } from './types.ts';

/** The tasks of the app, bound once to the pool, to the place book of a db and to the pauses of the places. */
export function createTasks({ pool, places, pauses }: TasksDeps): Tasks {
  const differ = createWordDiffer();
  return {
    createTaskQueue: (db) => createQueue(db, places(db), differ, pauses),
    results: createReplyResults(pool, (client) => places(client), differ),
  };
}
