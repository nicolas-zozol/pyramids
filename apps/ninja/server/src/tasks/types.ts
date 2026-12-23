import type { Pool } from 'pg';
import type { Queryable } from '../db/index.ts';
import type { AccountCounters, PlaceBook, PlaceRules, PlaceView } from '../places/index.ts';
import type { Site } from '../sites/index.ts';
import type { TextDiff } from '../word-diff/index.ts';

export type { TextDiff };

export type TaskState = 'open' | 'published' | 'skipped' | 'done';
export type TaskType = 'reply' | 'visit';
export type SkipReason =
  | 'too-old'
  | 'answered'
  | 'off-topic'
  | 'tomorrow'
  | 'thread-gone'
  | 'forum-asleep'
  | 'visited-this-week';

export interface Task {
  id: number;
  type: TaskType;
  threadUrl?: string;
  siteId: string;
  placeId: number;
  state: TaskState;
  skipReason?: SkipReason;
  snoozedUntil?: string;
  createdAt: string;
}

export interface ThreadRead {
  kind: 'thread';
  found: boolean;
  text: string;
  ask: string;
  rules?: PlaceRules;
}

export interface Draft {
  kind: 'draft';
  text: string;
  targetUrl?: string;
  noTarget?: 'sitemap-unreachable';
}

export interface PublishedRead {
  kind: 'published';
  found: boolean;
  text: string;
  messageUrl?: string;
  note?: string;
}

export type ReplyResult = ThreadRead | Draft | PublishedRead;

export interface TaskResult {
  actionId: number;
  body: ReplyResult;
  createdAt: string;
}

export interface DraftView {
  text: string;
  targetUrl?: string;
  finalUrl?: string;
  noTarget?: 'sitemap-unreachable';
  copiedAt?: string;
}

export interface Publication {
  text: string;
  diff: TextDiff;
  hasLink: boolean;
  brokeVerdict: boolean;
  messageUrl?: string;
  note?: string;
  readAt: string;
}

export interface ReplyState {
  thread?: ThreadRead;
  draft?: DraftView;
  publication?: Publication;
  lastPublishedRead?: { found: boolean; readAt: string };
}

export interface TaskView {
  task: Task;
  site: Site;
  place: PlaceView;
  reply: ReplyState;
}

export interface NewReplyTask {
  threadUrl: string;
  siteId: string;
  placeKey: string;
}

export interface NewVisitTask {
  siteId: string;
  placeId: number;
}

export interface TaskQueue {
  /** Resolves the place by PlaceBook.ensure; throws task-exists with the taskId. */
  create(input: NewReplyTask): Promise<TaskView>;
  /** The queue: open and not snoozed, oldest first. */
  open(): Promise<Task[]>;
  /** The tasks that are published or skipped, oldest first. */
  withState(state: 'published' | 'skipped'): Promise<Task[]>;
  view(taskId: number): Promise<TaskView | undefined>;
  /** Every task whose thread key equals threadKey(threadUrl). */
  byThread(threadUrl: string): Promise<Task[]>;
  skip(taskId: number, reason: SkipReason): Promise<Task>;
  /** An open visit task, in the queue; the visit row is the caller's. */
  openVisit(input: NewVisitTask): Promise<Task>;
  /** Closes a visit task as done; task-not-found or task-not-open. */
  finish(taskId: number): Promise<Task>;
  /** Appends a raw result to the log of the task; throws action-not-of-task. */
  logResult(taskId: number, actionId: number, body: unknown): Promise<void>;
}

export interface ReplyResults {
  /** The action must belong to the task; counts the message once per task; opens its own transaction. */
  deposit(taskId: number, actionId: number, result: ReplyResult): Promise<TaskView>;
  /** Deposit order; undefined when the task is unknown. */
  results(taskId: number): Promise<TaskResult[] | undefined>;
  /** Dates the first copy of the current draft; task-not-found or no-draft. */
  markDraftCopied(taskId: number): Promise<void>;
}

export interface PlacePublication {
  taskId: number;
  publishedAt: string;
  hasLink: boolean;
}

export interface PublicationLog {
  /** One entry per published task of the place, its last found version, publishedAt ascending. */
  byPlace(placeId: number): Promise<PlacePublication[]>;
}

export interface PlacePauses {
  pausedPlaceIds(): Promise<number[]>;
  /** undefined when the place is not paused today. */
  of(placeId: number): Promise<{ until: string } | undefined>;
}

export interface TasksDeps {
  pool: Pool;
  pauses: PlacePauses;
  /** The place book on the db a queue runs on: a place created with its task joins that transaction. */
  places(db: Queryable): PlaceBook;
}

export interface Tasks {
  /** No TaskQueue function opens a transaction: each runs on the db it is given. */
  createTaskQueue(db: Queryable): TaskQueue;
  results: ReplyResults;
}

export type TaskErrorCode =
  | 'invalid-url'
  | 'invalid-place-key'
  | 'site-not-found'
  | 'thread-outside-place'
  | 'task-exists'
  | 'task-not-found'
  | 'task-not-open'
  | 'action-not-of-task'
  | 'no-draft'
  | 'link-forbidden'
  | 'place-paused';

/** A refusal of the tasks; `code` is the code of the HTTP answer, `details` its extra fields. */
export class TaskError extends Error {
  code: TaskErrorCode;
  details: { taskId?: number; until?: string };

  constructor(code: TaskErrorCode, details: { taskId?: number; until?: string } = {}) {
    super(code);
    this.code = code;
    this.details = details;
  }
}

export type { AccountCounters };
