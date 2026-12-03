export type TaskState = 'open' | 'published' | 'skipped';
export type SkipReason = 'too-old' | 'answered' | 'off-topic' | 'tomorrow' | 'thread-gone';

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
}

export interface Place {
  id: number;
  key: string;
  platform: 'forum';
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
}

export interface PlaceView {
  place: Place;
  counters: AccountCounters;
  verdict: LinkVerdict;
}

export interface Task {
  id: number;
  threadUrl: string;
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
}

export interface TaskResult {
  actionId: number;
  body: { kind: 'thread' | 'draft' | 'published'; found?: boolean };
  createdAt: string;
}

export type ReplyActionType = 'task-open' | 'draft-request' | 'published';
