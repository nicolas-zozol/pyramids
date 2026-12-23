import type { Pool } from 'pg';
import type { Queryable } from '../db/index.ts';
import type { PlaceBook } from '../places/index.ts';
import type { SkipReason, Tasks } from '../tasks/index.ts';

export type { Queryable, SkipReason, Tasks };

/** 'YYYY-MM-DD', Europe/Paris. */
export type Day = string;

export interface Clock {
  today(): Day;
}

export interface ForumStats {
  lastMessageAt: string;
  messagesLast30Days: number;
  readOn: Day;
}

export interface Source {
  id: number;
  placeId: number;
  siteId: string;
  sections: string[];
  cadenceDays: number;
  lastVisitOn: Day | null;
  lastPassedOn: Day | null;
  forum: ForumStats | null;
}

export type ThreadState = 'spotted' | 'added' | 'ignored' | 'in-session';

export interface VisitThread {
  id: number;
  url: string;
  title: string;
  replies: number;
  lastPostAt: string;
  state: ThreadState;
}

export interface VisitView {
  source: Source;
  dueOn: Day;
  threads: VisitThread[];
}

export interface SpottedThread {
  url: string;
  title: string;
  replies: number;
  lastPostAt: string;
}

export interface SpottedResult {
  kind: 'spotted';
  threads: SpottedThread[];
  forum?: { lastMessageAt: string; messagesLast30Days: number };
}

export interface DepositOutcome {
  attached: number;
  skipped: { url: string; reason: 'out-of-scope' | 'ignored' | 'answered' }[];
}

export type VisitErrorCode =
  | 'task-not-found'
  | 'thread-not-found'
  | 'source-not-found'
  | 'not-a-visit'
  | 'task-not-open'
  | 'not-spotted'
  | 'task-exists'
  | 'invalid-cadence';

export interface Refused {
  status: 'refused';
  error: VisitErrorCode;
  taskId?: number;
}

export interface VisitSchedule {
  /** One open visit per due source, never two, even under concurrent reads. */
  openDue(today: Day): Promise<void>;
  /** Closes the task as done and dates the last visit; spotted threads stay spotted. */
  done(taskId: number, today: Day): Promise<{ status: 'done' } | Refused>;
  /** Skips through tasks; any reason but 'tomorrow' dates lastPassedOn; one transaction. */
  pass(taskId: number, reason: SkipReason, today: Day): Promise<{ status: 'passed' } | Refused>;
  /** Changes the cadence alone; invalid-cadence below 1 or not an integer. */
  setCadence(sourceId: number, days: number): Promise<Source | Refused>;
  /** Reads the sources of the seed file, after SiteBook.loadSeed; throws a SeedError naming the bad entry. */
  loadSeed(path: string): Promise<void>;
}

export interface VisitThreads {
  /** The source, the due day and the threads attached to the visit. */
  view(taskId: number, today: Day): Promise<VisitView | Refused>;
  /** Logs the raw result on the task; idempotent per thread key, a replay changes nothing. */
  deposit(taskId: number, actionId: number, result: SpottedResult): Promise<DepositOutcome | Refused>;
  /** Creates the reply task through tasks, in the same transaction. */
  add(taskId: number, threadId: number): Promise<{ status: 'added'; replyTaskId: number } | Refused>;
  ignore(taskId: number, threadId: number): Promise<{ status: 'ignored' } | Refused>;
  /** Null for a reply task created by hand. */
  originOf(replyTaskId: number): Promise<{ sourceId: number; visitTaskId: number } | null>;
}

export interface VisitsDeps {
  pool: Pool;
  /** The result of createTasks; visits takes its TaskQueue by tasks.createTaskQueue(client). */
  tasks: Tasks;
  /** The place book on the db a write runs on. */
  places(db: Queryable): PlaceBook;
}
