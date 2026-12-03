import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { freshPool, resetDatabase } from '../test-support/database.ts';
import { createPlaceBook, type VerdictRule } from './index.ts';
import { noRules } from '../test-support/wiring.ts';

let pool: Pool;

beforeAll(async () => {
  pool = await freshPool();
});
beforeEach(async () => {
  await resetDatabase(pool);
});
afterAll(async () => {
  await pool.end();
});

const book = () => createPlaceBook({ db: pool, rules: noRules });
const counters = (messages: number, messagesWithLink = 0) => ({ messages, messagesWithLink });

// R-FORUMREPLY-03 (place side)
describe('PlaceBook.ensure', () => {
  it('creates a forum place without rules, counters at 0, and finds it again', async () => {
    const created = await book().ensure('forum.example/forum');
    expect(created).toMatchObject({ key: 'forum.example/forum', platform: 'forum' });
    expect(created.rules).toBeUndefined();
    const view = await book().view(created.id);
    expect(view?.counters).toEqual({ messages: 0, messagesWithLink: 0 });
    expect((await book().ensure('forum.example/forum')).id).toBe(created.id);
  });

  it('lists the places of a platform by key', async () => {
    await book().ensure('b.example');
    await book().ensure('a.example');
    expect((await book().list('forum')).map((p) => p.key)).toEqual(['a.example', 'b.example']);
  });
});

// R-FORUMREPLY-41
describe('forum verdict', () => {
  it('forbids with unknown-rule when the place has no linkAfterMessages', async () => {
    const place = await book().ensure('f.example');
    expect((await book().view(place.id))?.verdict).toEqual({ allowed: false, reason: 'unknown-rule' });
  });

  it('forbids below the threshold, allows exactly at it', async () => {
    const place = await book().ensure('f.example');
    await book().recordRules(place.id, { linkAfterMessages: 5 });
    await book().setCounters(place.id, counters(4));
    expect((await book().view(place.id))?.verdict).toEqual({
      allowed: false,
      reason: 'threshold-not-reached',
    });
    await book().setCounters(place.id, counters(5));
    expect((await book().view(place.id))?.verdict).toEqual({ allowed: true });
  });

  it('falls back to unknown-rule when the rules are reread without a threshold', async () => {
    const place = await book().ensure('f.example');
    await book().recordRules(place.id, { linkAfterMessages: 1 });
    await book().setCounters(place.id, counters(9));
    expect((await book().view(place.id))?.verdict.allowed).toBe(true);
    await book().recordRules(place.id, { charter: 'no threshold written' });
    expect((await book().view(place.id))?.verdict).toEqual({ allowed: false, reason: 'unknown-rule' });
  });
});

// R-FORUMREPLY-22
describe('PlaceBook.recordRules', () => {
  it('replaces the rules and dates the reading', async () => {
    const place = await book().ensure('f.example');
    await book().recordRules(place.id, { linkAfterMessages: 3, charter: 'be kind' });
    await book().recordRules(place.id, { dofollowCheckedOn: '2026-12-01' });
    const view = await book().view(place.id);
    expect(view?.place.rules).toEqual({ dofollowCheckedOn: '2026-12-01' });
    expect(Date.parse(view?.place.rulesReadAt ?? '')).not.toBeNaN();
  });
});

// R-FORUMREPLY-23
describe('PlaceBook.setCounters', () => {
  it('replaces the counters, the verdict follows at once', async () => {
    const place = await book().ensure('f.example');
    await book().recordRules(place.id, { linkAfterMessages: 2 });
    const view = await book().setCounters(place.id, {
      messages: 2,
      messagesWithLink: 1,
      lastMessageAt: '2026-12-02T10:00:00.000Z',
    });
    expect(view.counters).toEqual({
      messages: 2,
      messagesWithLink: 1,
      lastMessageAt: '2026-12-02T10:00:00.000Z',
    });
    expect(view.verdict.allowed).toBe(true);
    const cleared = await book().setCounters(place.id, counters(1));
    expect(cleared.counters.lastMessageAt).toBeUndefined();
    expect(cleared.verdict.allowed).toBe(false);
  });

  it.each([
    [{ messages: -1, messagesWithLink: 0 }],
    [{ messages: 1, messagesWithLink: 2 }],
    [{ messages: 1.5, messagesWithLink: 0 }],
    [{ messages: 1, messagesWithLink: 0, lastMessageAt: 'yesterday' }],
  ])('refuses %j with invalid-counters', async (bad) => {
    const place = await book().ensure('f.example');
    await expect(book().setCounters(place.id, bad)).rejects.toMatchObject({ code: 'invalid-counters' });
  });

  it('throws place-not-found for an unknown place, view answers undefined', async () => {
    await expect(book().setCounters(99, counters(0))).rejects.toMatchObject({ code: 'place-not-found' });
    expect(await book().view(99)).toBeUndefined();
  });
});

// R-FORUMREPLY-42
describe('VerdictRule of another platform', () => {
  it('is called with the place and the counters, and its verdict passes as is', async () => {
    const seen: unknown[] = [];
    const rule: VerdictRule = {
      verdict: async (place, c) => {
        seen.push([place.key, c.messages]);
        return { allowed: false, reason: 'unknown-rule', ratio: 0.5 } as never;
      },
    };
    const withRule = createPlaceBook({ db: pool, rules: { reddit: rule } as never });
    await pool.query("INSERT INTO place (key, platform) VALUES ('r/x', 'reddit')");
    const { rows } = await pool.query("SELECT id FROM place WHERE key = 'r/x'");
    const view = await withRule.view(rows[0].id);
    expect(seen).toEqual([['r/x', 0]]);
    expect(view?.verdict).toEqual({ allowed: false, reason: 'unknown-rule', ratio: 0.5 });
  });
});
