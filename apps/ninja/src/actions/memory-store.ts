import type { Action, ActionResult, ActionStore, NewAction } from './types.ts';

/** An ActionStore kept in the memory of the process; ids restart from 1. */
export function createMemoryActionStore(): ActionStore {
  const actions: Action[] = [];
  const results = new Map<number, ActionResult[]>();
  return {
    async add(action: NewAction) {
      const stored: Action = {
        id: actions.length + 1,
        type: action.type,
        url: action.url,
        createdAt: new Date().toISOString(),
      };
      actions.push(stored);
      results.set(stored.id, []);
      return stored;
    },
    async listAfter(after: number) {
      return actions.filter((action) => action.id > after);
    },
    async addResult(actionId: number, body: unknown) {
      const list = results.get(actionId);
      if (list === undefined) {
        return undefined;
      }
      const result: ActionResult = {
        actionId,
        body,
        createdAt: new Date().toISOString(),
      };
      list.push(result);
      return result;
    },
    async resultsOf(actionId: number) {
      return results.get(actionId)?.slice();
    },
  };
}
