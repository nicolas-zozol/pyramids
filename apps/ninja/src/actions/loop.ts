import type { Action, ActionLoop, ActionStore, NewAction } from './types.ts';

interface Wait {
  wake(): void;
  finish(actions: Action[]): void;
}

/** The action loop above a store: waits are registered before the store is read, so no publication is lost. */
export function createActionLoop(store: ActionStore): ActionLoop {
  const waits = new Set<Wait>();
  return {
    async publish(action: NewAction) {
      const stored = await store.add(action);
      for (const wait of [...waits]) {
        wait.wake();
      }
      return stored;
    },
    waitAfter(after, timeoutMs, signal) {
      return new Promise<Action[]>((resolve, reject) => {
        let done = false;
        const timer = setTimeout(() => finish([]), timeoutMs);
        const onAbort = () => finish([]);
        const wait: Wait = { wake: () => void check(), finish };
        function settle(): boolean {
          if (done) {
            return false;
          }
          done = true;
          clearTimeout(timer);
          signal.removeEventListener('abort', onAbort);
          waits.delete(wait);
          return true;
        }
        function finish(actions: Action[]) {
          if (settle()) {
            resolve(actions);
          }
        }
        async function check() {
          try {
            const actions = await store.listAfter(after);
            if (actions.length > 0) {
              finish(actions);
            }
          } catch (error) {
            if (settle()) {
              reject(error);
            }
          }
        }
        if (signal.aborted) {
          finish([]);
          return;
        }
        waits.add(wait);
        signal.addEventListener('abort', onAbort, { once: true });
        void check();
      });
    },
    addResult: (actionId, body) => store.addResult(actionId, body),
    resultsOf: (actionId) => store.resultsOf(actionId),
    pendingWaits: () => waits.size,
    close() {
      for (const wait of [...waits]) {
        wait.finish([]);
      }
    },
  };
}
