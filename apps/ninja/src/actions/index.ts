/**
 * Package actions — the open-url actions of Ninja: validation, in-memory storage and the long-poll loop above an ActionStore.
 *
 * Design: features/ninja-epic/action-loop-spike/action-loop-spike.design.md
 * Requirements: R-ACTIONLOOP-01, R-ACTIONLOOP-02, R-ACTIONLOOP-22, R-ACTIONLOOP-23, R-ACTIONLOOP-24, R-ACTIONLOOP-25, R-ACTIONLOOP-26, R-ACTIONLOOP-41, R-ACTIONLOOP-42, R-ACTIONLOOP-64
 */
export { createActionLoop } from './loop.ts';
export { createMemoryActionStore } from './memory-store.ts';
export { parseNewAction } from './parse.ts';
export type {
  Action,
  ActionLoop,
  ActionResult,
  ActionStore,
  NewAction,
} from './types.ts';
