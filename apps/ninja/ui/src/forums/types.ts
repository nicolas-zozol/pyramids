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

export interface Site {
  id: string;
  name: string;
  profile: string;
  sitemapUrl: string;
  utmCampaign: string;
}

export interface PlaceRules {
  linkAfterMessages?: number;
  dofollowCheckedOn?: string;
  charter?: string;
  selfPromotion?: 'allowed' | 'conditional' | 'forbidden';
  minCommentKarma?: number;
}

export type PlatformKind = 'forum' | 'reddit';

export type RedditBlock =
  | 'ratio-below-required'
  | 'rules-unread'
  | 'self-promotion-forbidden'
  | 'karma-below-minimum'
  | 'karma-unknown';

export interface Place {
  id: number;
  key: string;
  platform: PlatformKind;
  rules?: PlaceRules;
  rulesReadAt?: string;
}

export interface AccountCounters {
  messages: number;
  messagesWithLink: number;
  lastMessageAt?: string;
}

export interface LinkVerdict {
  allowed: boolean;
  reason?: string;
  ratio?: { count: number; required: number };
  blocks?: RedditBlock[];
}

export interface PlaceView {
  place: Place;
  counters: AccountCounters;
  verdict: LinkVerdict;
}

export interface Task {
  id: number;
  type?: TaskType;
  threadUrl?: string;
  siteId: string;
  placeId: number;
  state: TaskState;
  snoozedUntil?: string;
}

export interface TextDiff {
  retouchedPct: number;
  ops: { op: 'same' | 'removed' | 'added'; text: string }[];
}

export interface ThreadRead {
  kind: 'thread';
  found: boolean;
  text: string;
  ask: string;
  rules?: PlaceRules;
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
  origin?: { sourceId: number; visitTaskId: number } | null;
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

export interface Source {
  id: number;
  placeId: number;
  siteId: string;
  sections: string[];
  cadenceDays: number;
  lastVisitOn: string | null;
  lastPassedOn: string | null;
  forum: { lastMessageAt: string; messagesLast30Days: number; readOn: string } | null;
}

export interface VisitView {
  source: Source;
  dueOn: string;
  threads: VisitThread[];
}

/** The view of a visit task: a `visit` and no `reply`. */
export interface VisitTaskView {
  task: Task;
  site: Site;
  place: PlaceView;
  visit: VisitView;
}

export type ActiveView = TaskView | VisitTaskView;

export const isVisitView = (view: ActiveView): view is VisitTaskView => 'visit' in view;

export interface TaskResult {
  actionId: number;
  body: { kind: 'thread' | 'draft' | 'published' | 'spotted'; found?: boolean };
  createdAt: string;
}

export type ReplyActionType = 'task-open' | 'draft-request' | 'published';
