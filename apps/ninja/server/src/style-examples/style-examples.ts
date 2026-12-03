import type { Pool } from 'pg';
import type { Platform } from '../places/index.ts';
import { TaskError, type Tasks } from '../tasks/index.ts';

export interface StyleExample {
  id: number;
  platform: Platform;
  text: string;
  taskId: number;
  createdAt: string;
}

export interface StyleExamples {
  /** Copies the task's published version; one example per task. */
  keep(taskId: number): Promise<{ example: StyleExample; created: boolean }>;
  /** At most three, newest first. */
  latest(platform: Platform): Promise<StyleExample[]>;
}

export interface StyleExamplesDeps {
  pool: Pool;
  tasks: Tasks;
}

/** A refusal of the style examples; `code` is the code of the HTTP answer. */
export class StyleExampleError extends Error {
  code: 'no-publication';

  constructor(code: 'no-publication') {
    super(code);
    this.code = code;
  }
}

interface ExampleRow {
  id: number;
  platform: Platform;
  text: string;
  task_id: number;
  created_at: Date;
}

const toExample = (row: ExampleRow): StyleExample => ({
  id: row.id,
  platform: row.platform,
  text: row.text,
  taskId: row.task_id,
  createdAt: row.created_at.toISOString(),
});

const COLUMNS = 'id, platform, text, task_id, created_at';

/** The style examples on the pool, fed by the published versions of the tasks. */
export function createStyleExamples({ pool, tasks }: StyleExamplesDeps): StyleExamples {
  return {
    async keep(taskId) {
      const view = await tasks.createTaskQueue(pool).view(taskId);
      if (view === undefined) {
        throw new TaskError('task-not-found');
      }
      const publication = view.reply.publication;
      if (publication === undefined) {
        throw new StyleExampleError('no-publication');
      }
      const inserted = await pool.query<ExampleRow>(
        `INSERT INTO style_example (platform, text, task_id) VALUES ($1, $2, $3)
         ON CONFLICT (task_id) DO NOTHING RETURNING ${COLUMNS}`,
        [view.place.place.platform, publication.text, taskId],
      );
      if (inserted.rows.length > 0) {
        return { example: toExample(inserted.rows[0]), created: true };
      }
      const { rows } = await pool.query<ExampleRow>(
        `SELECT ${COLUMNS} FROM style_example WHERE task_id = $1`,
        [taskId],
      );
      return { example: toExample(rows[0]), created: false };
    },
    async latest(platform) {
      const { rows } = await pool.query<ExampleRow>(
        `SELECT ${COLUMNS} FROM style_example WHERE platform = $1 ORDER BY created_at DESC, id DESC LIMIT 3`,
        [platform],
      );
      return rows.map(toExample);
    },
  };
}
