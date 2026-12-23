import type { Queryable } from '../db/index.ts';
import { hasLink } from './task-view.ts';
import type { PlacePublication, PublicationLog } from './types.ts';

interface PublicationRow {
  task_id: number;
  published_at: Date;
  last_text: string;
}

// One row per task: first found version dates and orders it, the last one tells the link.
const BY_PLACE = `
  SELECT t.id AS task_id,
         (array_agg(r.created_at ORDER BY r.id))[1] AS published_at,
         (array_agg(r.body->>'text' ORDER BY r.id DESC))[1] AS last_text
  FROM task t
  JOIN action_result r ON r.task_id = t.id AND r.body->>'kind' = 'published' AND r.body->>'found' = 'true'
  WHERE t.place_id = $1
  GROUP BY t.id
  ORDER BY min(r.id)`;

/** The publications of a place read from the found versions of its tasks, on the db given. */
export function createPublicationLog(db: Queryable): PublicationLog {
  return {
    async byPlace(placeId): Promise<PlacePublication[]> {
      const { rows } = await db.query<PublicationRow>(BY_PLACE, [placeId]);
      return rows.map((row) => ({
        taskId: row.task_id,
        publishedAt: row.published_at.toISOString(),
        hasLink: hasLink(row.last_text),
      }));
    },
  };
}
