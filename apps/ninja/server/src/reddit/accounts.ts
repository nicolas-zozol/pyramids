import type { Pool } from 'pg';
import type { RedditAccount, RedditAccounts } from './types.ts';

interface AccountRow {
  username: string;
  age_days: number;
  karma_posts: number;
  karma_comments: number;
  shadowban_checked_at: Date | null;
  shadowban_visible_logged_out: boolean | null;
  updated_at: Date;
}

const COLUMNS =
  'username, age_days, karma_posts, karma_comments, shadowban_checked_at, shadowban_visible_logged_out, updated_at';

const toAccount = (row: AccountRow): RedditAccount => ({
  username: row.username,
  ageDays: row.age_days,
  karma: { posts: row.karma_posts, comments: row.karma_comments },
  shadowban:
    row.shadowban_checked_at === null || row.shadowban_visible_logged_out === null
      ? null
      : { checkedAt: row.shadowban_checked_at.toISOString(), visibleLoggedOut: row.shadowban_visible_logged_out },
  updatedAt: row.updated_at.toISOString(),
});

/** The one Reddit account of Nicolas, on the pool. */
export function createAccounts(pool: Pool): RedditAccounts {
  return {
    async read() {
      const { rows } = await pool.query<AccountRow>(`SELECT ${COLUMNS} FROM reddit_account`);
      return rows.length === 0 ? null : toAccount(rows[0]);
    },
    async write(input) {
      const { rows } = await pool.query<AccountRow>(
        `INSERT INTO reddit_account
           (username, age_days, karma_posts, karma_comments, shadowban_checked_at, shadowban_visible_logged_out)
         VALUES ($1, $2, $3, $4, $5::timestamptz, $6::boolean)
         ON CONFLICT (singleton) DO UPDATE SET
           username = $1, age_days = $2, karma_posts = $3, karma_comments = $4,
           shadowban_checked_at = COALESCE($5::timestamptz, reddit_account.shadowban_checked_at),
           shadowban_visible_logged_out = CASE WHEN $5::timestamptz IS NULL
             THEN reddit_account.shadowban_visible_logged_out ELSE $6::boolean END,
           updated_at = now()
         RETURNING ${COLUMNS}`,
        [
          input.username,
          input.ageDays,
          input.karma.posts,
          input.karma.comments,
          input.shadowban?.checkedAt ?? null,
          input.shadowban?.visibleLoggedOut ?? null,
        ],
      );
      return toAccount(rows[0]);
    },
  };
}
