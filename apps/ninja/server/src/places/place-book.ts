import type { Queryable } from '../db/index.ts';
import {
  PlaceError,
  type AccountCounters,
  type LinkVerdict,
  type Place,
  type PlaceBook,
  type PlaceBookDeps,
  type PlaceRules,
  type PlaceView,
  type Platform,
  type VerdictRule,
} from './types.ts';

interface PlaceRow {
  id: number;
  key: string;
  platform: Platform;
  rules: PlaceRules | null;
  rules_read_at: Date | null;
  messages: number;
  messages_with_link: number;
  last_message_at: Date | null;
}

const COLUMNS =
  'id, key, platform, rules, rules_read_at, messages, messages_with_link, last_message_at';

const toPlace = (row: PlaceRow): Place => ({
  id: row.id,
  key: row.key,
  platform: row.platform,
  ...(row.rules === null ? {} : { rules: row.rules }),
  ...(row.rules_read_at === null ? {} : { rulesReadAt: row.rules_read_at.toISOString() }),
});

const toCounters = (row: PlaceRow): AccountCounters => ({
  messages: row.messages,
  messagesWithLink: row.messages_with_link,
  ...(row.last_message_at === null ? {} : { lastMessageAt: row.last_message_at.toISOString() }),
});

function thresholdVerdict(place: Place, counters: AccountCounters): LinkVerdict {
  const threshold = place.rules?.linkAfterMessages;
  if (threshold === undefined) {
    return { allowed: false, reason: 'unknown-rule' };
  }
  return counters.messages < threshold
    ? { allowed: false, reason: 'threshold-not-reached' }
    : { allowed: true };
}

function validCounters(counters: AccountCounters): boolean {
  const { messages, messagesWithLink, lastMessageAt } = counters;
  return (
    Number.isInteger(messages) &&
    Number.isInteger(messagesWithLink) &&
    messages >= 0 &&
    messagesWithLink >= 0 &&
    messagesWithLink <= messages &&
    messages <= 2_147_483_647 &&
    (lastMessageAt === undefined ||
      (typeof lastMessageAt === 'string' && !Number.isNaN(Date.parse(lastMessageAt))))
  );
}

const SUBREDDIT_KEY = /^reddit\.com\/r\/[^/]+$/;

const platformOfKey = (key: string): Platform => (SUBREDDIT_KEY.test(key) ? 'reddit' : 'forum');

/** A PlaceBook on the db it is given: the pool, or the client of the caller's transaction. */
export function createPlaceBook({ db, rules }: PlaceBookDeps): PlaceBook {
  async function row(placeId: number, queryable: Queryable): Promise<PlaceRow | undefined> {
    if (!Number.isSafeInteger(placeId) || placeId > 2_147_483_647 || placeId < 1) {
      return undefined;
    }
    const { rows } = await queryable.query<PlaceRow>(
      `SELECT ${COLUMNS} FROM place WHERE id = $1`,
      [placeId],
    );
    return rows[0];
  }

  async function viewOf(found: PlaceRow): Promise<PlaceView> {
    const place = toPlace(found);
    const counters = toCounters(found);
    const rule = (rules as Partial<Record<string, VerdictRule>>)[place.platform];
    const verdict = rule === undefined ? thresholdVerdict(place, counters) : await rule.verdict(place, counters);
    return { place, counters, verdict };
  }

  return {
    async ensure(key) {
      await db.query('INSERT INTO place (key, platform) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING', [
        key,
        platformOfKey(key),
      ]);
      const { rows } = await db.query<PlaceRow>(`SELECT ${COLUMNS} FROM place WHERE key = $1`, [key]);
      return toPlace(rows[0]);
    },
    async view(placeId) {
      const found = await row(placeId, db);
      return found === undefined ? undefined : viewOf(found);
    },
    async list(platform) {
      const { rows } = await db.query<PlaceRow>(
        `SELECT ${COLUMNS} FROM place WHERE platform = $1 ORDER BY key`,
        [platform],
      );
      return rows.map(toPlace);
    },
    async setCounters(placeId, counters) {
      if (!validCounters(counters)) {
        throw new PlaceError('invalid-counters');
      }
      const { rows } = await db.query<PlaceRow>(
        `UPDATE place SET messages = $2, messages_with_link = $3, last_message_at = $4
         WHERE id = $1 RETURNING ${COLUMNS}`,
        [placeId, counters.messages, counters.messagesWithLink, counters.lastMessageAt ?? null],
      );
      if (rows.length === 0) {
        throw new PlaceError('place-not-found');
      }
      return viewOf(rows[0]);
    },
    async recordRules(placeId, newRules) {
      const found = await row(placeId, db);
      if (found?.platform === 'reddit' && newRules.selfPromotion === undefined) {
        throw new PlaceError('invalid-result');
      }
      await db.query('UPDATE place SET rules = $2::jsonb, rules_read_at = now() WHERE id = $1', [
        placeId,
        JSON.stringify(newRules),
      ]);
    },
  };
}
