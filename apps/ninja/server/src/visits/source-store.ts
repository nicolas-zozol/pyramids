import type { Queryable } from '../db/index.ts';
import type { Day, Refused, Source, VisitErrorCode } from './types.ts';

const DAY = (column: string) => `to_char(${column}, 'YYYY-MM-DD')`;
const LAST_DATE = 'greatest(last_visit_on, last_passed_on)';

const SOURCE_COLUMNS = `id, place_id, site_id, sections, cadence_days,
  ${DAY('last_visit_on')} AS last_visit_on, ${DAY('last_passed_on')} AS last_passed_on,
  forum_last_message_at, forum_messages_30d, ${DAY('forum_read_on')} AS forum_read_on,
  ${DAY(`${LAST_DATE} + cadence_days`)} AS due_on`;

interface SourceRow {
  id: number;
  place_id: number;
  site_id: string;
  sections: string[];
  cadence_days: number;
  last_visit_on: Day | null;
  last_passed_on: Day | null;
  forum_last_message_at: Date | null;
  forum_messages_30d: number | null;
  forum_read_on: Day | null;
  due_on: Day | null;
}

const toSource = (row: SourceRow): Source => ({
  id: row.id,
  placeId: row.place_id,
  siteId: row.site_id,
  sections: row.sections,
  cadenceDays: row.cadence_days,
  lastVisitOn: row.last_visit_on,
  lastPassedOn: row.last_passed_on,
  forum:
    row.forum_last_message_at === null || row.forum_messages_30d === null || row.forum_read_on === null
      ? null
      : {
          lastMessageAt: row.forum_last_message_at.toISOString(),
          messagesLast30Days: row.forum_messages_30d,
          readOn: row.forum_read_on,
        },
});

export const refuse = (error: VisitErrorCode, taskId?: number): Refused => ({
  status: 'refused',
  error,
  ...(taskId === undefined ? {} : { taskId }),
});

const INT_MAX = 2_147_483_647;
export const validId = (id: number): boolean => Number.isSafeInteger(id) && id >= 1 && id <= INT_MAX;

/** The source and its due day, or undefined when unknown. */
export async function loadSource(
  db: Queryable,
  sourceId: number,
): Promise<{ source: Source; dueOn: Day | null } | undefined> {
  if (!validId(sourceId)) {
    return undefined;
  }
  const { rows } = await db.query<SourceRow>(`SELECT ${SOURCE_COLUMNS} FROM source WHERE id = $1`, [sourceId]);
  return rows.length === 0 ? undefined : { source: toSource(rows[0]), dueOn: rows[0].due_on };
}

/** Takes the row lock of the source for the rest of the transaction. */
export async function lockSource(db: Queryable, sourceId: number): Promise<void> {
  await db.query('SELECT id FROM source WHERE id = $1 FOR UPDATE', [sourceId]);
}

export interface LocatedVisit {
  taskId: number;
  sourceId: number;
}

/** The visit task and its source, or the refusal task-not-found / not-a-visit. */
export async function locateVisit(db: Queryable, taskId: number): Promise<LocatedVisit | Refused> {
  if (!validId(taskId)) {
    return refuse('task-not-found');
  }
  const { rows } = await db.query<{ type: string; source_id: number | null }>(
    `SELECT t.type, v.source_id FROM task t LEFT JOIN visit v ON v.task_id = t.id WHERE t.id = $1`,
    [taskId],
  );
  if (rows.length === 0) {
    return refuse('task-not-found');
  }
  if (rows[0].type !== 'visit' || rows[0].source_id === null) {
    return refuse('not-a-visit');
  }
  return { taskId, sourceId: rows[0].source_id };
}

/** Whether the visit task is still open, read after the lock of its source. */
export async function isOpen(db: Queryable, taskId: number): Promise<boolean> {
  const { rows } = await db.query<{ state: string }>('SELECT state FROM task WHERE id = $1', [taskId]);
  return rows[0]?.state === 'open';
}

/** Whether the source is due on `today` and has no open visit; read inside the lock. */
export async function isDue(db: Queryable, sourceId: number, today: Day): Promise<boolean> {
  const { rows } = await db.query<{ due: boolean }>(
    `SELECT ($2::date >= ${LAST_DATE} + cadence_days OR ${LAST_DATE} IS NULL) AND NOT EXISTS (
       SELECT 1 FROM visit v JOIN task t ON t.id = v.task_id WHERE v.source_id = source.id AND t.state = 'open'
     ) AS due
     FROM source WHERE id = $1`,
    [sourceId, today],
  );
  return rows[0]?.due === true;
}

export const isRefused = (value: unknown): value is Refused =>
  typeof value === 'object' && value !== null && (value as Refused).status === 'refused';
