import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createRedditApi } from './api.ts';
import { RatioGauge, RedditRules } from './RedditRules.tsx';
import { RedditHeader } from './RedditHeader.tsx';
import { PausedSection } from './PausedSection.tsx';
import { RemovalForm } from './RemovalForm.tsx';
import { RedditTab } from './index.ts';
import { accountLines, blockLabel, linkTag, ratioText, removalDefaults, segmentsOf } from './logic.ts';
import type { RedditAccount, SubredditView } from './types.ts';

const noop = () => {};
const NOW = new Date('2026-12-04T12:00:00Z');

// R-REDDITRATIO-23, 82
describe('logic', () => {
  it('labels the blocks', () => {
    expect(blockLabel('ratio-below-required')).toBe('sans lien aujourd\'hui');
    expect(blockLabel('rules-unread')).toBe('règles non lues');
    expect(blockLabel('self-promotion-forbidden')).toBe('autopromotion interdite');
    expect(blockLabel('karma-below-minimum')).toBe('karma minimum non atteint');
    expect(blockLabel('karma-unknown')).toBe('karma du compte inconnu');
  });

  it('writes the ratio sentence below and at the required count', () => {
    expect(ratioText({ count: 9, required: 15 })).toBe(
      '9 contributions sans lien depuis ton dernier lien ici. Il en faut 15 : encore 6 avant le prochain.',
    );
    expect(ratioText({ count: 15, required: 15 })).toBe(
      '15 / 15 contributions sans lien : ratio atteint, un lien est possible dans cette réponse.',
    );
  });

  it('fills as many segments as the count, out of required', () => {
    const segments = segmentsOf({ count: 4, required: 15 });
    expect(segments).toHaveLength(15);
    expect(segments.filter(Boolean)).toHaveLength(4);
  });

  it('tags the verdict: possible, ratio alone, other blocks', () => {
    expect(linkTag({ allowed: true, blocks: [] })).toEqual({ text: 'lien possible', tone: 'green' });
    expect(linkTag({ allowed: false, blocks: ['ratio-below-required'] })).toEqual({
      text: "sans lien aujourd'hui",
      tone: 'pink',
    });
    expect(linkTag({ allowed: false, blocks: ['ratio-below-required', 'rules-unread'] })).toEqual({
      text: 'sans lien',
      tone: undefined,
    });
    expect(linkTag({ allowed: false, blocks: ['karma-unknown'] }).text).toBe('sans lien');
  });

  it('prefills the removal form with today and 14 days later', () => {
    expect(removalDefaults('2026-12-04')).toEqual({ removedOn: '2026-12-04', until: '2026-12-18' });
    expect(removalDefaults('2026-12-25').until).toBe('2027-01-08');
  });

  // R-REDDITRATIO-81
  it('reads the account header in three shadowban states', () => {
    const base: RedditAccount = {
      username: 'nico_dev',
      ageDays: 2200,
      karma: { posts: 128, comments: 412 },
      shadowban: { checkedAt: '2026-11-29T10:00:00.000Z', visibleLoggedOut: true },
      updatedAt: '2026-12-04T08:00:00.000Z',
    };
    const ok = accountLines(base, NOW);
    expect(ok.identity).toBe('u/nico_dev · compte de 6 ans');
    expect(ok.karma).toBe('Karma : 128 posts · 412 commentaires');
    expect(ok.shadowban).toEqual({ text: 'Shadowban : contrôlé il y a 5 j, visible hors connexion', state: 'ok' });
    const detected = accountLines({ ...base, shadowban: { checkedAt: '2026-12-03T10:00:00.000Z', visibleLoggedOut: false } }, NOW);
    expect(detected.shadowban).toEqual({ text: 'Shadowban : détecté le 3 décembre', state: 'detected' });
    expect(accountLines({ ...base, shadowban: null }, NOW).shadowban).toEqual({
      text: 'Shadowban : jamais contrôlé',
      state: 'never',
    });
    expect(accountLines({ ...base, ageDays: 400 }, NOW).identity).toBe('u/nico_dev · compte de 1 an');
    expect(accountLines({ ...base, ageDays: 40 }, NOW).identity).toBe('u/nico_dev · compte de 40 jours');
  });
});

describe('RedditHeader', () => {
  const account: RedditAccount = {
    username: 'nico_dev',
    ageDays: 2200,
    karma: { posts: 128, comments: 412 },
    shadowban: { checkedAt: '2026-11-29T10:00:00.000Z', visibleLoggedOut: true },
    updatedAt: '2026-12-04T08:00:00.000Z',
  };
  const html = (a: RedditAccount | null) => renderToStaticMarkup(<RedditHeader account={a} now={NOW} />);

  // AC-REDDITRATIO-6
  it('shows the three shadowban states in three distinct ways', () => {
    const ok = html(account);
    const detected = html({ ...account, shadowban: { checkedAt: '2026-12-03T10:00:00.000Z', visibleLoggedOut: false } });
    const never = html({ ...account, shadowban: null });
    expect(ok).toContain('u/nico_dev · compte de 6 ans');
    expect(ok).toContain('Karma : 128 posts · 412 commentaires');
    expect(ok).toContain('visible hors connexion');
    expect(ok).toContain('✓');
    expect(detected).toContain('Shadowban : détecté le 3 décembre');
    expect(detected).toContain('role="alert"');
    expect(detected).not.toContain('✓');
    expect(never).toContain('Shadowban : jamais contrôlé');
    expect(new Set([ok, detected, never]).size).toBe(3);
  });

  it('says the account is unknown on a 404', () => {
    expect(html(null)).toContain('Compte Reddit inconnu');
  });
});

describe('RatioGauge and RedditRules', () => {
  const view = (verdict: object, rules: object = {}) => ({
    task: { id: 1, threadUrl: 'https://www.reddit.com/r/saas/comments/a', siteId: 's', placeId: 1, state: 'open' as const },
    site: { id: 's', name: 'Robusta', profile: '', sitemapUrl: '', utmCampaign: '' },
    place: {
      place: { id: 1, key: 'reddit.com/r/saas', platform: 'reddit' as const, rulesReadAt: '2026-12-01T00:00:00Z', rules },
      counters: { messages: 0, messagesWithLink: 0 },
      verdict: verdict as never,
    },
    reply: {},
  });

  it('draws required segments with count filled', () => {
    const html = renderToStaticMarkup(<RatioGauge ratio={{ count: 9, required: 15 }} />);
    expect(html.match(/rd-seg"|rd-seg /g)).toHaveLength(15);
    expect(html.match(/rd-seg--on/g)).toHaveLength(9);
    expect(html).toContain('9 contributions sans lien');
  });

  // AC-REDDITRATIO-4
  it('names each blocking rule on its own line with the tag', () => {
    const html = renderToStaticMarkup(
      <RedditRules
        view={view(
          { allowed: false, reason: 'self-promotion-forbidden', ratio: { count: 15, required: 15 }, blocks: ['self-promotion-forbidden', 'karma-below-minimum'] },
          { selfPromotion: 'forbidden', minCommentKarma: 500 },
        )}
      />,
    );
    expect(html).toContain('autopromotion interdite');
    expect(html).toContain('karma minimum non atteint');
    expect(html).toContain('sans lien');
    expect(html).not.toContain('lien possible');
    expect(html.match(/<li/g)!.length).toBeGreaterThanOrEqual(2);
  });

  // AC-REDDITRATIO-2
  it('says « lien possible » at 15 on 15 with nothing blocking, and shows the charter', () => {
    const html = renderToStaticMarkup(
      <RedditRules
        view={view(
          { allowed: true, ratio: { count: 15, required: 15 }, blocks: [] },
          { selfPromotion: 'conditional', charter: 'Flair obligatoire' },
        )}
      />,
    );
    expect(html).toContain('lien possible');
    expect(html).toContain('15 / 15 contributions sans lien : ratio atteint');
    expect(html).toContain('Flair obligatoire');
  });

  it('renders the charter as text', () => {
    const hostile = '<script>alert(1)</script>';
    const html = renderToStaticMarkup(
      <RedditRules view={view({ allowed: false, ratio: { count: 0, required: 15 }, blocks: [] }, { selfPromotion: 'conditional', charter: hostile })} />,
    );
    expect(html).not.toContain('<script>');
  });
});

// R-REDDITRATIO-83, 84
describe('PausedSection and RemovalForm', () => {
  const sub = (key: string, pause: SubredditView['pause'] = null): SubredditView => ({
    place: { id: key.length, key, platform: 'reddit' },
    counters: { messages: 0, messagesWithLink: 0 },
    verdict: { allowed: false, blocks: [] },
    pause,
  });
  const paused = sub('reddit.com/r/afrohair_fr', { until: '2026-12-14', reason: 'Commentaire retiré par la modération.', removedOn: '2026-11-30' });

  it('lists each paused subreddit with its reason and resume date, others stay out', () => {
    const html = renderToStaticMarkup(<PausedSection subreddits={[paused, sub('reddit.com/r/saas')]} onReport={noop} />);
    expect(html).toContain('En pause');
    expect(html).toContain('r/afrohair_fr');
    expect(html).toContain('Commentaire retiré par la modération.');
    expect(html).toContain('reprise possible le 14 décembre');
    expect(html).not.toContain('r/saas');
    expect(html).toContain('signaler un retrait');
  });

  it('says nothing is paused', () => {
    expect(renderToStaticMarkup(<PausedSection subreddits={[sub('reddit.com/r/saas')]} onReport={noop} />)).toContain('Aucun subreddit en pause');
  });

  it('prefills the removal form with today and +14 days and lists the subreddits', () => {
    const html = renderToStaticMarkup(
      <RemovalForm subreddits={[sub('reddit.com/r/saas'), paused]} today="2026-12-04" errors={{}} busy={false} onSubmit={noop} onCancel={noop} />,
    );
    expect(html).toContain('value="2026-12-04"');
    expect(html).toContain('value="2026-12-18"');
    expect(html).toContain('r/saas');
    expect(html).toContain('r/afrohair_fr');
  });

  it('shows a refusal on the field that caused it', () => {
    const html = renderToStaticMarkup(
      <RemovalForm
        subreddits={[paused]}
        today="2026-12-04"
        errors={{ until: 'La date de reprise est déjà passée.' }}
        busy={false}
        onSubmit={noop}
        onCancel={noop}
      />,
    );
    expect(html).toContain('La date de reprise est déjà passée.');
    expect(html).toContain('role="alert"');
  });
});

describe('createRedditApi', () => {
  function fake(status: number, body: unknown) {
    const calls: { path: string; init?: RequestInit }[] = [];
    const fetchFn = (async (path: string, init?: RequestInit) => {
      calls.push({ path, init });
      return new Response(JSON.stringify(body), { status });
    }) as unknown as typeof fetch;
    return { api: createRedditApi(fetchFn), calls };
  }

  it('reads the account, null on a 404, and the subreddits', async () => {
    const missing = fake(404, { error: 'reddit-account-unknown' });
    expect(await missing.api.account()).toBeNull();
    const list = fake(200, { subreddits: [{ pause: null }] });
    expect(await list.api.subreddits()).toEqual([{ pause: null }]);
    expect(list.calls[0].path).toBe('/api/reddit/subreddits');
  });

  it('posts the removal as a moderation-removal action', async () => {
    const { api, calls } = fake(201, { id: 1 });
    await api.reportRemoval({ placeId: 3, removedOn: '2026-12-04', reason: 'x', until: '2026-12-18' });
    expect(calls[0].path).toBe('/api/actions');
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({
      type: 'moderation-removal',
      placeId: 3,
      removedOn: '2026-12-04',
      reason: 'x',
      until: '2026-12-18',
    });
  });

  it('throws the code of a refusal', async () => {
    const { api } = fake(400, { error: 'resume-date-in-past' });
    await expect(api.reportRemoval({ placeId: 3, removedOn: '2026-12-04', reason: 'x', until: '2026-12-01' })).rejects.toMatchObject({
      code: 'resume-date-in-past',
    });
  });
});

describe('RedditTab', () => {
  it('renders the board of the reddit queue', () => {
    const html = renderToStaticMarkup(<RedditTab />);
    expect(html).toContain('Aucune tâche active');
    expect(html).toContain('En pause');
  });
});

// R-FORUMREPLY-142
describe('sources of the Reddit tab', () => {
  it('never inject HTML nor carry a style prop', () => {
    for (const file of readdirSync(__dirname).filter((name) => /\.tsx?$/.test(name) && !/spec/.test(name))) {
      const source = readFileSync(join(__dirname, file), 'utf8');
      expect(source, file).not.toContain('dangerouslySetInnerHTML');
      expect(source, file).not.toMatch(/\bstyle\s*=/);
    }
  });
});
