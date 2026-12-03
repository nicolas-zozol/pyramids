import type { Credential } from '../auth/index.ts';

export type SkipReason =
  | 'too-old'
  | 'answered'
  | 'off-topic'
  | 'tomorrow'
  | 'thread-gone'
  | 'forum-asleep'
  | 'visited-this-week';

export const SKIP_REASONS: readonly SkipReason[] = [
  'too-old',
  'answered',
  'off-topic',
  'tomorrow',
  'thread-gone',
  'forum-asleep',
  'visited-this-week',
];

/** The actions of a task (reply or visit); every one carries the task it is about. */
export type ReplyAction =
  | { type: 'thread-add'; taskId: number; threadId: number }
  | { type: 'thread-ignore'; taskId: number; threadId: number }
  | { type: 'visit-done'; taskId: number }
  | { type: 'task-open'; taskId: number }
  | { type: 'draft-request'; taskId: number }
  | { type: 'published'; taskId: number }
  | { type: 'task-skip'; taskId: number; reason: SkipReason };

export interface ModerationRemovalAction {
  type: 'moderation-removal';
  placeId: number;
  removedOn: string;
  reason: string;
  until?: string;
}

/** What a request body holds once validated: no origin, the route sets it. */
export type ActionBody = { type: 'open-url'; url: string } | ReplyAction | ModerationRemovalAction;

export type NewAction = ActionBody & { origin: Credential };

export type Action = NewAction & { id: number; createdAt: string };

/** Storage only; createPostgresActionStore implements it on Postgres. */
export interface ActionStore {
  /** Assigns the next id and createdAt; resolves after the commit, ids follow commit order. */
  add(action: NewAction): Promise<Action>;
  /** Actions with id > after, by increasing id; [] when none. */
  listAfter(after: number): Promise<Action[]>;
}

/** The action loop above an ActionStore, in a single process. */
export interface ActionLoop {
  /** Records the action, then wakes every open wait. */
  publish(action: NewAction): Promise<Action>;
  /** listAfter when non-empty; else waits for the next publication past after; [] on timeout, abort or close(). */
  waitAfter(
    after: number,
    timeoutMs: number,
    signal: AbortSignal,
  ): Promise<Action[]>;
  /** Open waits; 0 once every client is served or gone. */
  pendingWaits(): number;
  /** Answers [] to every open wait. */
  close(): void;
}
