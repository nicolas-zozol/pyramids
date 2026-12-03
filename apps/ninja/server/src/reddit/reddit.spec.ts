import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createPlaceBook, type PlaceBook } from '../places/index.ts';
import { createPublicationLog } from '../tasks/index.ts';
import {
  freshPool,
  insertPublishedRead,
  insertPublication,
  resetDatabase,
} from '../test-support/database.ts';
import { createReddit, type Reddit } from './index.ts';

let pool: Pool;
let day = '2026-12-04';
let reddit: Reddit;
let places: PlaceBook;

beforeAll(async () => {
  pool = await freshPool();
});
beforeEach(async () => {
  await resetDatabase(pool);
  day = '2026-12-04';
  reddit = createReddit({ pool, publications: createPublicationLog(pool), today: () => day });
  places = createPlaceBook({ db: pool, rules: { reddit: reddit.verdictRule } });
});
afterAll(async () => {
  await pool.end();
});

const KEY = 'reddit.com/r/saas';
const LINK = 'see https://robusta.example/a';
const subreddit = async (rules?: object) => {
  const place = await places.ensure(KEY);
  if (rules !== undefined) {
    await places.recordRules(place.id, rules);
  }
  return place;
};
const post = async (count: number, text = 'a plain answer') => {
  for (let i = 0; i < count; i++) {
    await insertPublication(pool, KEY, text);
  }
};
const ratioOf = async (placeId: number) => (await places.view(placeId))?.verdict.ratio;
const account = (comments = 100) => ({ username: 'nicolas', ageDays: 400, karma: { posts: 5, comments } });

// R-REDDITRATIO-01, 02, 03, 04, 05
describe('the ratio', () => {
  it('starts at 0 on 15 for a subreddit never visited', async () => {
    const place = await subreddit({ selfPromotion: 'allowed' });
    expect(await ratioOf(place.id)).toEqual({ count: 0, required: 15 });
  });

  it('counts the messages without link since the last link and caps at 15', async () => {
    const place = await subreddit({ selfPromotion: 'allowed' });
    await post(9);
    expect((await ratioOf(place.id))?.count).toBe(9);
    await post(1);
    expect((await ratioOf(place.id))?.count).toBe(10);
    await post(10);
    expect((await ratioOf(place.id))?.count).toBe(15);
    await post(1);
    expect((await ratioOf(place.id))?.count).toBe(15);
  });

  it('resets to 0 on a link, whatever the level, then counts again', async () => {
    const place = await subreddit({ selfPromotion: 'allowed' });
    await post(6);
    await insertPublication(pool, KEY, LINK);
    expect((await ratioOf(place.id))?.count).toBe(0);
    await post(2);
    expect((await ratioOf(place.id))?.count).toBe(2);
  });

  it('counts a task once: a not-found version gives nothing, a reconfirmed one replaces the first', async () => {
    const place = await subreddit({ selfPromotion: 'allowed' });
    await post(3);
    const task = await insertPublication(pool, KEY, 'first version');
    await post(2);
    await insertPublishedRead(pool, task, 'first version', true);
    expect((await ratioOf(place.id))?.count).toBe(6);
    await insertPublishedRead(pool, task, 'gone', false);
    expect((await ratioOf(place.id))?.count).toBe(6);
  });

  it('recomputes when the reconfirmed version gains or loses its link, at its place in the order', async () => {
    const place = await subreddit({ selfPromotion: 'allowed' });
    const task = await insertPublication(pool, KEY, 'no link yet');
    await post(4);
    await insertPublishedRead(pool, task, LINK, true);
    expect((await ratioOf(place.id))?.count).toBe(4);
    await insertPublishedRead(pool, task, 'link removed', true);
    expect((await ratioOf(place.id))?.count).toBe(5);
  });

  it('keeps the ratio of a place apart from the others', async () => {
    const place = await subreddit({ selfPromotion: 'allowed' });
    await insertPublication(pool, 'reddit.com/r/other', 'x');
    expect((await ratioOf(place.id))?.count).toBe(0);
  });
});

// R-REDDITRATIO-21, 22, 24
describe('the verdict of a reddit place', () => {
  const full = (over: object = {}) => ({ selfPromotion: 'allowed', ...over });

  it('allows a link at 15 on 15 with the rules read and nothing blocking', async () => {
    const place = await subreddit(full());
    await post(15);
    expect((await places.view(place.id))?.verdict).toEqual({
      allowed: true,
      ratio: { count: 15, required: 15 },
      blocks: [],
    });
  });

  it('ignores linkAfterMessages', async () => {
    const place = await subreddit(full({ linkAfterMessages: 0 }));
    expect((await places.view(place.id))?.verdict).toMatchObject({ allowed: false, reason: 'ratio-below-required' });
  });

  it('blocks below 15 with ratio-below-required', async () => {
    const place = await subreddit(full());
    await post(14);
    expect((await places.view(place.id))?.verdict).toEqual({
      allowed: false,
      reason: 'ratio-below-required',
      ratio: { count: 14, required: 15 },
      blocks: ['ratio-below-required'],
    });
  });

  it('blocks with rules-unread when the rules were never read', async () => {
    const place = await subreddit();
    await post(15);
    expect((await places.view(place.id))?.verdict.blocks).toEqual(['rules-unread']);
  });

  it('names every blocking rule, in order', async () => {
    const place = await subreddit(full({ selfPromotion: 'forbidden', minCommentKarma: 500 }));
    await reddit.accounts.write(account(10));
    await post(15);
    const verdict = (await places.view(place.id))?.verdict;
    expect(verdict?.blocks).toEqual(['self-promotion-forbidden', 'karma-below-minimum']);
    expect(verdict?.reason).toBe('self-promotion-forbidden');
    expect(verdict?.allowed).toBe(false);
  });

  it('does not block on conditional self promotion, and a karma at the minimum passes', async () => {
    const place = await subreddit(full({ selfPromotion: 'conditional', minCommentKarma: 100, charter: 'flair X' }));
    await reddit.accounts.write(account(100));
    await post(15);
    expect((await places.view(place.id))?.verdict.allowed).toBe(true);
  });

  it('blocks with karma-unknown when a minimum is required and no account was deposited', async () => {
    const place = await subreddit(full({ minCommentKarma: 50 }));
    await post(15);
    expect((await places.view(place.id))?.verdict.blocks).toEqual(['karma-unknown']);
  });

  it('does not ask for karma when the minimum is 0 or absent', async () => {
    const place = await subreddit(full({ minCommentKarma: 0 }));
    await post(15);
    expect((await places.view(place.id))?.verdict.allowed).toBe(true);
  });

  it('lists ratio first when several rules block', async () => {
    const place = await subreddit();
    expect((await places.view(place.id))?.verdict.blocks).toEqual(['ratio-below-required', 'rules-unread']);
  });

  it('ignores the shadowban check', async () => {
    const place = await subreddit(full());
    await post(15);
    await reddit.accounts.write({ ...account(), shadowban: { checkedAt: '2026-12-01T10:00:00.000Z', visibleLoggedOut: false } });
    expect((await places.view(place.id))?.verdict.allowed).toBe(true);
  });
});

// R-REDDITRATIO-26, R-FORUMREPLY places
describe('ensure on reddit keys', () => {
  it('creates a reddit place for reddit.com/r/<name> and a forum place otherwise', async () => {
    expect((await places.ensure('reddit.com/r/saas')).platform).toBe('reddit');
    expect((await places.ensure('reddit.com/r/a/b')).platform).toBe('forum');
    expect((await places.ensure('reddit.com/user/x')).platform).toBe('forum');
    expect((await places.ensure('forum.example/r/x')).platform).toBe('forum');
    expect((await places.list('reddit')).map((p) => p.key)).toEqual(['reddit.com/r/saas']);
  });

  it('refuses rules without selfPromotion on a reddit place', async () => {
    const place = await places.ensure(KEY);
    await expect(places.recordRules(place.id, { minCommentKarma: 10 })).rejects.toMatchObject({
      code: 'invalid-result',
    });
    await expect(places.recordRules(place.id, { selfPromotion: 'allowed' })).resolves.toBeUndefined();
  });
});

describe('PublicationLog', () => {
  it('gives one entry per published task, oldest first, with the last version link', async () => {
    const place = await subreddit();
    const a = await insertPublication(pool, KEY, 'a');
    const b = await insertPublication(pool, KEY, 'b');
    await insertPublishedRead(pool, a, LINK, true);
    const entries = await createPublicationLog(pool).byPlace(place.id);
    expect(entries.map((e) => [e.taskId, e.hasLink])).toEqual([[a, true], [b, false]]);
    expect(entries[0].publishedAt <= entries[1].publishedAt).toBe(true);
  });
});

// R-REDDITRATIO-41, 42, 43, 44
describe('pauses', () => {
  const removal = (placeId: number, over: object = {}) => ({
    type: 'moderation-removal' as const,
    placeId,
    removedOn: '2026-12-04',
    reason: 'self-promotion',
    ...over,
  });

  it('pauses 14 days after the removal by default', async () => {
    const place = await subreddit();
    expect(await reddit.pauses.report(place, removal(place.id))).toEqual({
      until: '2026-12-18',
      reason: 'self-promotion',
      removedOn: '2026-12-04',
    });
    expect(await reddit.pauses.pausedPlaceIds()).toEqual([place.id]);
    expect((await reddit.pauses.of(place.id))?.until).toBe('2026-12-18');
  });

  it('takes the resume date given', async () => {
    const place = await subreddit();
    const pause = await reddit.pauses.report(place, removal(place.id, { until: '2026-12-10' }));
    expect(pause.until).toBe('2026-12-10');
  });

  it('is not paused on the resume day', async () => {
    const place = await subreddit();
    await reddit.pauses.report(place, removal(place.id, { until: '2026-12-10' }));
    day = '2026-12-09';
    expect(await reddit.pauses.pausedPlaceIds()).toEqual([place.id]);
    day = '2026-12-10';
    expect(await reddit.pauses.pausedPlaceIds()).toEqual([]);
    expect(await reddit.pauses.of(place.id)).toBeUndefined();
  });

  it('keeps the farthest resume date and the reason of the most recent removal', async () => {
    const place = await subreddit();
    await reddit.pauses.report(place, removal(place.id, { until: '2026-12-30', reason: 'first' }));
    day = '2026-12-05';
    const pause = await reddit.pauses.report(
      place,
      removal(place.id, { removedOn: '2026-12-05', until: '2026-12-10', reason: 'second' }),
    );
    expect(pause).toEqual({ until: '2026-12-30', reason: 'second', removedOn: '2026-12-05' });
    expect(await reddit.pauses.of(place.id)).toEqual(pause);
  });

  it('refuses a place that is not a subreddit', async () => {
    const forum = await places.ensure('forum.example/forum');
    await expect(reddit.pauses.report(forum, removal(forum.id))).rejects.toMatchObject({ code: 'not-a-subreddit' });
  });

  it('refuses a removal in the future and a resume date in the past, computed or given', async () => {
    const place = await subreddit();
    await expect(reddit.pauses.report(place, removal(place.id, { removedOn: '2026-12-05' }))).rejects.toMatchObject({
      code: 'removal-date-in-future',
    });
    await expect(reddit.pauses.report(place, removal(place.id, { until: '2026-12-03' }))).rejects.toMatchObject({
      code: 'resume-date-in-past',
    });
    await expect(reddit.pauses.report(place, removal(place.id, { removedOn: '2026-11-01' }))).rejects.toMatchObject({
      code: 'resume-date-in-past',
    });
    expect(await reddit.pauses.pausedPlaceIds()).toEqual([]);
    expect((await pool.query('SELECT 1 FROM reddit_removal')).rowCount).toBe(0);
  });

  it('leaves the ratio unchanged and counts a message posted during the pause', async () => {
    const place = await subreddit({ selfPromotion: 'allowed' });
    await post(4);
    await reddit.pauses.report(place, removal(place.id));
    expect((await ratioOf(place.id))?.count).toBe(4);
    await post(1);
    expect((await ratioOf(place.id))?.count).toBe(5);
    expect(await reddit.pauses.pausedPlaceIds()).toEqual([place.id]);
  });
});

// R-REDDITRATIO-61, 62
describe('the account', () => {
  it('is null before the first deposit', async () => {
    expect(await reddit.accounts.read()).toBeNull();
  });

  it('is replaced by each deposit and a missing shadowban keeps the previous check', async () => {
    const check = { checkedAt: '2026-12-01T10:00:00.000Z', visibleLoggedOut: true };
    const first = await reddit.accounts.write({ ...account(), shadowban: check });
    expect(first).toMatchObject({ username: 'nicolas', ageDays: 400, karma: { posts: 5, comments: 100 }, shadowban: check });
    const second = await reddit.accounts.write({ username: 'nicolas', ageDays: 401, karma: { posts: 6, comments: -3 } });
    expect(second).toMatchObject({ ageDays: 401, karma: { posts: 6, comments: -3 }, shadowban: check });
    expect(await reddit.accounts.read()).toEqual(second);
    const detected = { checkedAt: '2026-12-04T08:00:00.000Z', visibleLoggedOut: false };
    expect((await reddit.accounts.write({ ...account(), shadowban: detected })).shadowban).toEqual(detected);
  });

  it('has a null shadowban when it was never checked', async () => {
    expect((await reddit.accounts.write(account())).shadowban).toBeNull();
  });
});
