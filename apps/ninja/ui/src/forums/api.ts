import type {
  AccountCounters,
  Place,
  PlaceView,
  PlatformKind,
  ReplyActionType,
  Site,
  SkipReason,
  Task,
  TaskResult,
  ActiveView,
  Source,
  TaskView,
} from './types.ts';

/** An answer of the server that is not a success: its status and its `error` code. */
export class ApiError extends Error {
  status: number;
  code: string;
  taskId?: number;
  until?: string;

  constructor(status: number, code: string, taskId?: number, until?: string) {
    super(code);
    this.status = status;
    this.code = code;
    this.taskId = taskId;
    this.until = until;
  }
}

export interface Api {
  queue(): Promise<Task[]>;
  sites(): Promise<Site[]>;
  places(platform?: PlatformKind): Promise<Place[]>;
  view(taskId: number): Promise<ActiveView>;
  results(taskId: number): Promise<TaskResult[]>;
  createTask(input: { threadUrl: string; siteId: string; placeKey: string }): Promise<TaskView>;
  /** Publishes an action of the task; resolves with its id. */
  act(action: { type: ReplyActionType; taskId: number }): Promise<number>;
  skip(taskId: number, reason: SkipReason): Promise<void>;
  markCopied(taskId: number): Promise<void>;
  setCounters(placeId: number, counters: AccountCounters): Promise<PlaceView>;
  keepExample(taskId: number): Promise<void>;
  /** Adds a spotted thread of the visit to the session. */
  threadAdd(taskId: number, threadId: number): Promise<void>;
  threadIgnore(taskId: number, threadId: number): Promise<void>;
  visitDone(taskId: number): Promise<void>;
  setCadence(sourceId: number, cadenceDays: number): Promise<Source>;
  /** Has Claude's browser open the URL. */
  openUrl(url: string): Promise<void>;
}

/** The calls of the Forums tab to /api, on the fetch given. */
export function createApi(fetchFn: typeof fetch): Api {
  async function call(method: string, path: string, body?: unknown): Promise<unknown> {
    const response = await fetchFn(path, {
      method,
      ...(body === undefined
        ? {}
        : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    });
    if (response.status === 204) {
      return undefined;
    }
    const json: unknown = await response.json().catch(() => ({}));
    if (!response.ok) {
      const { error, taskId, until } = json as { error?: string; taskId?: number; until?: string };
      throw new ApiError(response.status, error ?? 'unavailable', taskId, until);
    }
    return json;
  }
  return {
    queue: async () => ((await call('GET', '/api/tasks')) as { tasks: Task[] }).tasks,
    sites: async () => ((await call('GET', '/api/sites')) as { sites: Site[] }).sites,
    places: async (platform = 'forum') =>
      ((await call('GET', `/api/places?platform=${platform}`)) as { places: Place[] }).places,
    view: async (taskId) => (await call('GET', `/api/tasks/${taskId}`)) as ActiveView,
    results: async (taskId) =>
      ((await call('GET', `/api/tasks/${taskId}/results`)) as { results: TaskResult[] }).results,
    createTask: async (input) => (await call('POST', '/api/tasks', input)) as TaskView,
    act: async (action) => ((await call('POST', '/api/actions', action)) as { id: number }).id,
    skip: async (taskId, reason) => {
      await call('POST', '/api/actions', { type: 'task-skip', taskId, reason });
    },
    markCopied: async (taskId) => {
      await call('POST', `/api/tasks/${taskId}/draft/copied`);
    },
    setCounters: async (placeId, counters) =>
      (await call('PATCH', `/api/places/${placeId}/counters`, counters)) as PlaceView,
    keepExample: async (taskId) => {
      await call('POST', '/api/style-examples', { taskId });
    },
    threadAdd: async (taskId, threadId) => {
      await call('POST', '/api/actions', { type: 'thread-add', taskId, threadId });
    },
    threadIgnore: async (taskId, threadId) => {
      await call('POST', '/api/actions', { type: 'thread-ignore', taskId, threadId });
    },
    visitDone: async (taskId) => {
      await call('POST', '/api/actions', { type: 'visit-done', taskId });
    },
    setCadence: async (sourceId, cadenceDays) =>
      (await call('PATCH', `/api/sources/${sourceId}`, { cadenceDays })) as Source,
    openUrl: async (url) => {
      await call('POST', '/api/actions', { type: 'open-url', url });
    },
  };
}
