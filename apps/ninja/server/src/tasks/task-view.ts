import type { Queryable } from '../db/index.ts';
import type { PlaceBook, PlaceView } from '../places/index.ts';
import { finalUrlOf, type Site } from '../sites/index.ts';
import type { WordDiffer } from '../word-diff/index.ts';
import type {
  DraftView,
  Draft,
  Publication,
  PublishedRead,
  ReplyResult,
  ReplyState,
  SkipReason,
  Task,
  TaskState,
  TaskType,
  TaskView,
  ThreadRead,
} from './types.ts';

export interface TaskRow {
  id: number;
  type: TaskType;
  thread_url: string | null;
  site_id: string;
  place_id: number;
  state: TaskState;
  skip_reason: SkipReason | null;
  snoozed_until: Date | null;
  link_allowed_before: boolean | null;
  created_at: Date;
}

export const TASK_COLUMNS =
  'id, type, thread_url, site_id, place_id, state, skip_reason, snoozed_until, link_allowed_before, created_at';

export const toTask = (row: TaskRow): Task => ({
  id: row.id,
  type: row.type,
  ...(row.thread_url === null ? {} : { threadUrl: row.thread_url }),
  siteId: row.site_id,
  placeId: row.place_id,
  state: row.state,
  ...(row.skip_reason === null ? {} : { skipReason: row.skip_reason }),
  ...(row.snoozed_until === null ? {} : { snoozedUntil: row.snoozed_until.toISOString() }),
  createdAt: row.created_at.toISOString(),
});

export interface ResultRow {
  id: number;
  action_id: number;
  body: ReplyResult;
  copied_at: Date | null;
  created_at: Date;
}

export const hasLink = (text: string): boolean => /https?:\/\//i.test(text);

const lastOf = <T extends ReplyResult>(
  rows: ResultRow[],
  matches: (body: ReplyResult) => body is T,
): { row: ResultRow; body: T } | undefined => {
  for (let i = rows.length - 1; i >= 0; i--) {
    if (matches(rows[i].body)) {
      return { row: rows[i], body: rows[i].body as T };
    }
  }
  return undefined;
};

/** The ReplyState of a task, derived from its results: the latest thread, the current draft, the latest version found. */
export function replyState(
  rows: ResultRow[],
  linkAllowedBefore: boolean | null,
  site: Site,
  place: PlaceView,
  differ: WordDiffer,
): ReplyState {
  const thread = lastOf(rows, (body): body is ThreadRead => body.kind === 'thread');
  const draft = lastOf(rows, (body): body is Draft => body.kind === 'draft');
  const read = lastOf(rows, (body): body is PublishedRead => body.kind === 'published');
  const found = lastOf(
    rows,
    (body): body is PublishedRead => body.kind === 'published' && body.found,
  );
  const draftView: DraftView | undefined =
    draft === undefined
      ? undefined
      : {
          text: draft.body.text,
          ...(draft.body.targetUrl === undefined
            ? {}
            : {
                targetUrl: draft.body.targetUrl,
                finalUrl: finalUrlOf(site, place.place, draft.body.targetUrl),
              }),
          ...(draft.body.noTarget === undefined ? {} : { noTarget: draft.body.noTarget }),
          ...(draft.row.copied_at === null ? {} : { copiedAt: draft.row.copied_at.toISOString() }),
        };
  const publication: Publication | undefined =
    found === undefined
      ? undefined
      : {
          text: found.body.text,
          diff: differ.compare(draft?.body.text ?? '', found.body.text),
          hasLink: hasLink(found.body.text),
          brokeVerdict: hasLink(found.body.text) && linkAllowedBefore === false,
          ...(found.body.messageUrl === undefined ? {} : { messageUrl: found.body.messageUrl }),
          ...(found.body.note === undefined ? {} : { note: found.body.note }),
          readAt: found.row.created_at.toISOString(),
        };
  return {
    ...(thread === undefined ? {} : { thread: thread.body }),
    ...(draftView === undefined ? {} : { draft: draftView }),
    ...(publication === undefined ? {} : { publication }),
    ...(read === undefined
      ? {}
      : { lastPublishedRead: { found: read.body.found, readAt: read.row.created_at.toISOString() } }),
  };
}

/** The TaskView of a task on the db given; undefined when the task is unknown. */
export async function loadView(
  db: Queryable,
  places: PlaceBook,
  differ: WordDiffer,
  taskId: number,
): Promise<TaskView | undefined> {
  if (!Number.isSafeInteger(taskId) || taskId < 1 || taskId > 2_147_483_647) {
    return undefined;
  }
  const { rows } = await db.query<TaskRow>(`SELECT ${TASK_COLUMNS} FROM task WHERE id = $1`, [taskId]);
  if (rows.length === 0) {
    return undefined;
  }
  const row = rows[0];
  const { rows: siteRows } = await db.query<{
    id: string;
    name: string;
    profile: string;
    sitemap_url: string;
    utm_campaign: string;
  }>('SELECT id, name, profile, sitemap_url, utm_campaign FROM site WHERE id = $1', [row.site_id]);
  const s = siteRows[0];
  const site: Site = {
    id: s.id,
    name: s.name,
    profile: s.profile,
    sitemapUrl: s.sitemap_url,
    utmCampaign: s.utm_campaign,
  };
  const place = await places.view(row.place_id);
  if (place === undefined) {
    return undefined;
  }
  const { rows: results } = await db.query<ResultRow>(
    'SELECT id, action_id, body, copied_at, created_at FROM action_result WHERE task_id = $1 ORDER BY id',
    [taskId],
  );
  return {
    task: toTask(row),
    site,
    place,
    reply: replyState(results, row.link_allowed_before, site, place, differ),
  };
}
