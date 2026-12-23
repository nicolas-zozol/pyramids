import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { reloadOnUnauthorized } from '../shell/index.ts';
import { ApiError, createApi, type Api } from './api.ts';
import { commandOf, errorText, isAnswered, keepAfterRead, neighbour, shortcutOf } from './logic.ts';
import {
  isVisitView,
  type AccountCounters,
  type ActiveView,
  type Place,
  type PlatformKind,
  type ReplyActionType,
  type Site,
  type SkipReason,
  type Task,
} from './types.ts';

export type Mode = 'edit' | 'confirm' | 'skip';

interface Awaiting {
  type: ReplyActionType;
  actionId: number;
}

const POLL_MS = 2000;

const mineOf = (queue: Task[], places: Place[]): Task[] =>
  queue.filter((task) => places.some((place) => place.id === task.placeId));

/** The state and the commands of the Forums tab: queue, active task, polling while Claude works, shortcuts. */
export function useForums(api: Api, platform: PlatformKind = 'forum', refreshKey = 0) {
  const [allTasks, setTasks] = useState<Task[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const tasks = mineOf(allTasks, places);
  const [view, setView] = useState<ActiveView | undefined>();
  const [mode, setMode] = useState<Mode>('edit');
  const [awaiting, setAwaiting] = useState<Awaiting | undefined>();
  const [copied, setCopied] = useState(false);
  const [keepExample, setKeepExample] = useState(false);
  const [message, setMessage] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const activeId = view?.task.id;

  const guard = useCallback(async (work: () => Promise<void>) => {
    try {
      setMessage(undefined);
      await work();
    } catch (error) {
      setMessage(error instanceof ApiError ? errorText(error.code, error.until) : errorText('unavailable'));
    }
  }, []);

  const refreshQueue = useCallback(async () => {
    const queue = await api.queue();
    setTasks(queue);
    return queue;
  }, [api]);

  const select = useCallback(
    async (taskId: number | undefined) => {
      setMode('edit');
      setAwaiting(undefined);
      setCopied(false);
      setView(taskId === undefined ? undefined : await api.view(taskId));
    },
    [api],
  );

  useEffect(() => {
    void guard(async () => {
      const [queue, siteList, placeList] = await Promise.all([api.queue(), api.sites(), api.places(platform)]);
      setTasks(queue);
      setSites(siteList);
      setPlaces(placeList);
      const mine = mineOf(queue, placeList);
      if (mine.length > 0) {
        await select(mine[0].id);
      }
    });
  }, [api, guard, select, platform]);

  const reload = async () => {
    const queue = mineOf(await refreshQueue(), places);
    if (activeId !== undefined && !queue.some((task) => task.id === activeId)) {
      await select(queue[0]?.id);
    }
  };
  const latestReload = useRef(reload);
  latestReload.current = reload;
  useEffect(() => {
    if (refreshKey > 0) {
      void guard(() => latestReload.current());
    }
  }, [refreshKey, guard]);

  useEffect(() => {
    if (awaiting === undefined || activeId === undefined) {
      return undefined;
    }
    const timer = setInterval(() => {
      void guard(async () => {
        const [fresh, results] = await Promise.all([api.view(activeId), api.results(activeId)]);
        setView(fresh);
        if (isAnswered(awaiting.type, awaiting.actionId, results)) {
          setAwaiting(undefined);
          if (awaiting.type === 'published') {
            setKeepExample(!isVisitView(fresh) && keepAfterRead(fresh.reply.publication));
          }
        }
      });
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [api, awaiting, activeId, guard]);

  const ask = useCallback(
    async (type: ReplyActionType, taskId: number) => {
      const actionId = await api.act({ type, taskId });
      setAwaiting({ type, actionId });
    },
    [api],
  );

  const leave = useCallback(
    async (taskId: number) => {
      const queue = mineOf(await refreshQueue(), places);
      await select(queue.find((task) => task.id !== taskId)?.id);
    },
    [refreshQueue, select, places],
  );

  const commands = {
    create: (input: { threadUrl: string; siteId: string; placeKey: string }) =>
      guard(async () => {
        setBusy(true);
        try {
          const created = await api.createTask(input);
          await refreshQueue();
          setPlaces(await api.places(platform));
          await select(created.task.id);
          setView(created);
          await ask('task-open', created.task.id);
        } catch (error) {
          if (error instanceof ApiError && error.code === 'task-exists' && error.taskId !== undefined) {
            await refreshQueue();
            await select(error.taskId);
          }
          throw error;
        } finally {
          setBusy(false);
        }
      }),
    pick: (taskId: number) => guard(() => select(taskId)),
    copy: () =>
      guard(async () => {
        if (view === undefined || isVisitView(view) || view.reply.draft === undefined) {
          return;
        }
        await navigator.clipboard.writeText(view.reply.draft.text);
        await api.markCopied(view.task.id);
        setCopied(true);
        setView(await api.view(view.task.id));
      }),
    publish: () =>
      guard(async () => {
        if (view === undefined) {
          return;
        }
        if (isVisitView(view)) {
          await api.visitDone(view.task.id);
          await leave(view.task.id);
          return;
        }
        await ask('published', view.task.id);
        setMode('confirm');
      }),
    redraft: () => guard(async () => (view === undefined || isVisitView(view) ? undefined : ask('draft-request', view.task.id))),
    reopen: () => guard(async () => (view === undefined ? undefined : ask('task-open', view.task.id))),
    replay: () => guard(async () => (view === undefined ? undefined : ask('published', view.task.id))),
    askSkip: async () => setMode('skip'),
    threadAdd: (threadId: number) =>
      guard(async () => {
        if (view !== undefined) {
          await api.threadAdd(view.task.id, threadId);
          await refreshQueue();
          setView(await api.view(view.task.id));
        }
      }),
    threadIgnore: (threadId: number) =>
      guard(async () => {
        if (view !== undefined) {
          await api.threadIgnore(view.task.id, threadId);
          setView(await api.view(view.task.id));
        }
      }),
    openUrl: (url: string) => guard(() => api.openUrl(url)),
    setCadence: (cadenceDays: number) =>
      guard(async () => {
        if (view !== undefined && isVisitView(view)) {
          await api.setCadence(view.visit.source.id, cadenceDays);
          setView(await api.view(view.task.id));
        }
      }),
    skip: (reason: SkipReason) =>
      guard(async () => {
        if (view !== undefined) {
          await api.skip(view.task.id, reason);
          await leave(view.task.id);
        }
      }),
    save: () =>
      guard(async () => {
        if (view === undefined) {
          return;
        }
        if (keepExample && !isVisitView(view) && view.reply.publication !== undefined) {
          await api.keepExample(view.task.id);
        }
        await leave(view.task.id);
      }),
    back: async () => setMode('edit'),
    saveCounters: (counters: AccountCounters) =>
      guard(async () => {
        if (view !== undefined) {
          const place = await api.setCounters(view.place.place.id, counters);
          setView({ ...view, place });
        }
      }),
    next: () => guard(async () => select(neighbour(tasks.map((t) => t.id), activeId, 1))),
    previous: () => guard(async () => select(neighbour(tasks.map((t) => t.id), activeId, -1))),
  };

  const latest = useRef(commands);
  latest.current = commands;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const shortcut = shortcutOf(event);
      if (shortcut === undefined) {
        return;
      }
      const command = commandOf(shortcut, modeRef.current);
      if (command === undefined) {
        return;
      }
      event.preventDefault();
      void latest.current[command]();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return {
    tasks,
    sites,
    places,
    view,
    mode,
    waiting: awaiting !== undefined,
    copied,
    keepExample,
    setKeepExample,
    message,
    busy,
    commands,
  };
}

/** The Api of the browser: the page's own fetch. */
export function useBrowserApi(): Api {
  return useMemo(() => createApi(reloadOnUnauthorized((input, init) => fetch(input, init))), []);
}
