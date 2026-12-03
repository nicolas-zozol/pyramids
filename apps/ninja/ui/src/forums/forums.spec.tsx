import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ActiveTask } from './ActiveTask.tsx';
import { Confirmation } from './Confirmation.tsx';
import { ForumsTab } from './index.ts';
import { NewTaskForm } from './NewTaskForm.tsx';
import { SkipReasons } from './SkipReasons.tsx';
import { TaskQueue } from './TaskQueue.tsx';
import type { PlaceView, ReplyState, TaskView, VisitTaskView, VisitThread } from './types.ts';
import { VisitCard } from './VisitCard.tsx';

const noop = () => {};

function viewOf(reply: ReplyState = {}, place: Partial<PlaceView> = {}): TaskView {
  return {
    task: { id: 7, threadUrl: 'https://forum.example/forum/t/1', siteId: 's', placeId: 1, state: 'open' },
    site: { id: 's', name: 'Robusta', profile: 'p', sitemapUrl: 'https://r.example/s.xml', utmCampaign: 'ninja' },
    place: {
      place: { id: 1, key: 'forum.example/forum', platform: 'forum', rules: { linkAfterMessages: 20, charter: 'Be kind' } },
      counters: { messages: 3, messagesWithLink: 1 },
      verdict: { allowed: false, reason: 'threshold-not-reached' },
      ...place,
    },
    reply,
  };
}

const active = (view: TaskView, waiting = false, copied = false) =>
  renderToStaticMarkup(
    <ActiveTask
      view={view}
      waiting={waiting}
      copied={copied}
      onCopy={noop}
      onPublish={noop}
      onRedraft={noop}
      onSkip={noop}
      onReopen={noop}
      onSaveCounters={noop}
    />,
  );

// R-FORUMREPLY-122
describe('ActiveTask', () => {
  it('shows what the thread asks, the rules, the verdict with its reason and the counters', () => {
    const html = active(
      viewOf({ thread: { kind: 'thread', found: true, text: 'T', ask: 'Asks for a CRM' } }),
    );
    expect(html).toContain('Asks for a CRM');
    expect(html).toContain('Lien permis après 20 messages');
    expect(html).toContain('Be kind');
    expect(html).toContain('lien interdit, seuil non atteint (3 sur 20 messages)');
    expect(html).toContain('value="3"');
    expect(html).toContain('Robusta');
  });

  it('shows « lien permis » when the verdict allows', () => {
    expect(active(viewOf({}, { verdict: { allowed: true } }))).toContain('lien permis');
  });

  it('says the thread is unreadable when found is false', () => {
    const html = active(viewOf({ thread: { kind: 'thread', found: false, text: '', ask: '' } }));
    expect(html).toContain('fil illisible ou supprimé');
  });

  it('shows the target page and the final link, or the sitemap notice', () => {
    const withTarget = active(
      viewOf({ draft: { text: 'hi', targetUrl: 'https://r.example/a', finalUrl: 'https://r.example/a?utm_source=k' } }),
    );
    expect(withTarget).toContain('https://r.example/a?utm_source=k');
    const noTarget = active(viewOf({ draft: { text: 'hi', noTarget: 'sitemap-unreachable' } }));
    expect(noTarget).toContain('Sitemap injoignable');
  });

  it('has no « Inclure un lien » switch and shows the copy state', () => {
    const html = active(viewOf({ draft: { text: 'hi' } }), false, true);
    expect(html).not.toContain('Inclure un lien');
    expect(html).toContain('copié ✓');
    expect(active(viewOf({ draft: { text: 'hi' } }))).toContain('copier le brouillon');
  });

  it('shows Claude at work while a result is awaited', () => {
    expect(active(viewOf(), true)).toContain('Claude travaille');
  });

  // R-FORUMREPLY-142
  it('renders the thread and the draft as text: no markup, no link', () => {
    const hostile = '<script>alert(1)</script> <a href="https://evil.example">x</a> https://evil.example';
    const html = active(
      viewOf({
        thread: { kind: 'thread', found: true, text: hostile, ask: hostile },
        draft: { text: hostile },
      }),
    );
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('href="https://evil.example"');
  });
});

describe('Confirmation', () => {
  const found = (text: string, retouchedPct: number, over: object = {}): ReplyState => ({
    publication: {
      text,
      diff: {
        retouchedPct,
        ops:
          retouchedPct === 0
            ? [{ op: 'same', text }]
            : [
                { op: 'removed', text: 'old words' },
                { op: 'added', text: 'new words' },
              ],
      },
      hasLink: true,
      brokeVerdict: false,
      messageUrl: 'https://forum.example/forum/t/1#p9',
      readAt: '2026-12-03T10:00:00.000Z',
      ...over,
    },
  });
  const confirm = (view: TaskView, waiting = false, keep = false) =>
    renderToStaticMarkup(
      <Confirmation view={view} waiting={waiting} keepExample={keep} onKeepChange={noop} onSave={noop} onBack={noop} onReplay={noop} />,
    );

  // R-FORUMREPLY-123
  it('waits for the reread', () => {
    expect(confirm(viewOf(), true)).toContain('Claude relit');
  });

  it('shows the message link, the removed and added lines, the percentage, the link fact and the counters', () => {
    const html = confirm(viewOf(found('x', 34)));
    expect(html).toContain('https://forum.example/forum/t/1#p9');
    expect(html).toContain('− old words');
    expect(html).toContain('+ new words');
    expect(html).toContain('34 % retouché');
    expect(html).toContain('contient un lien');
    expect(html).toContain('3 messages, dont 1 avec lien');
  });

  it('says « tel quel » at 0 %', () => {
    const html = confirm(viewOf(found('same text', 0)));
    expect(html).toContain('tel quel');
    expect(html).toContain('Publié tel quel');
  });

  it('alerts when the verdict was broken, not otherwise', () => {
    expect(confirm(viewOf(found('x', 20, { brokeVerdict: true })))).toContain('enfreint le verdict');
    expect(confirm(viewOf(found('x', 20)))).not.toContain('enfreint');
  });

  it('checks the example box as the caller says', () => {
    expect(confirm(viewOf(found('x', 20)), false, true)).toMatch(/<input[^>]*checked/);
    expect(confirm(viewOf(found('x', 20)), false, false)).not.toMatch(/<input[^>]*checked/);
  });

  // R-FORUMREPLY-81
  it('says nothing is counted and offers to replay when the version is not found', () => {
    const html = confirm(viewOf({ lastPublishedRead: { found: false, readAt: '2026-12-03T10:00:00.000Z' } }));
    expect(html).toContain('introuvable');
    expect(html).toContain('rejouer');
  });
});

describe('queue, form and skip reasons', () => {
  it('lists the tasks with their site name', () => {
    const html = renderToStaticMarkup(
      <TaskQueue
        tasks={[{ id: 1, threadUrl: 'https://forum.example/t/1', siteId: 's', placeId: 1, state: 'open' }]}
        sites={[{ id: 's', name: 'Robusta', profile: '', sitemapUrl: '', utmCampaign: '' }]}
        activeId={1}
        onPick={noop}
      />,
    );
    expect(html).toContain('https://forum.example/t/1');
    expect(html).toContain('Robusta');
    expect(html).toContain('aria-current="true"');
  });

  it('shows the creation form with the sites and the places', () => {
    const html = renderToStaticMarkup(
      <NewTaskForm
        sites={[{ id: 's', name: 'Robusta', profile: '', sitemapUrl: '', utmCampaign: '' }]}
        places={[{ id: 1, key: 'forum.example/forum', platform: 'forum' }]}
        busy={false}
        onCreate={noop}
      />,
    );
    expect(html).toContain('URL du fil');
    expect(html).toContain('Robusta');
    expect(html).toContain('forum.example/forum');
    expect(html).toContain('nouveau lieu');
  });

  it('offers the five reasons', () => {
    const html = renderToStaticMarkup(<SkipReasons onPick={noop} onCancel={noop} />);
    for (const label of ['trop ancien', 'déjà répondu', 'hors sujet', 'à reprendre demain', 'fil supprimé']) {
      expect(html).toContain(label);
    }
  });
});

// R-FORUMREPLY-121
describe('ForumsTab', () => {
  it('renders the queue and the creation form before anything is loaded', () => {
    const html = renderToStaticMarkup(<ForumsTab />);
    expect(html).toContain('À suivre');
    expect(html).toContain('Nouveau fil');
    expect(html).toContain('⌃P');
  });
});

// R-FORUMREPLY-142
describe('sources of the Forums tab', () => {
  it('never inject HTML nor carry a style prop', () => {
    for (const file of readdirSync(__dirname).filter((name) => /\.tsx?$/.test(name) && !/spec/.test(name))) {
      const source = readFileSync(join(__dirname, file), 'utf8');
      expect(source, file).not.toContain('dangerouslySetInnerHTML');
      expect(source, file).not.toMatch(/\bstyle\s*=/);
    }
  });
});

// R-SOURCEVISIT-101
describe('VisitCard', () => {
  const NOW = new Date('2026-12-03T12:00:00Z');
  const thread = (over: Partial<VisitThread> = {}): VisitThread => ({
    id: 1,
    url: 'https://forum.example/forum/t/1',
    title: 'Colle sans solvant ?',
    replies: 0,
    lastPostAt: '2026-12-02T12:00:00Z',
    state: 'spotted',
    ...over,
  });
  const visitView = (threads: VisitThread[] = [], source: object = {}, place: Partial<PlaceView> = {}): VisitTaskView => ({
    task: { id: 9, type: 'visit', siteId: 's', placeId: 1, state: 'open' },
    site: { id: 's', name: 'Robusta', profile: 'p', sitemapUrl: 'https://r.example/s.xml', utmCampaign: 'ninja' },
    place: {
      place: { id: 1, key: 'forum.example/forum', platform: 'forum' },
      counters: { messages: 31, messagesWithLink: 0 },
      verdict: { allowed: false, reason: 'unknown-rule' },
      ...place,
    },
    visit: {
      source: {
        id: 4,
        placeId: 1,
        siteId: 's',
        sections: ['Entretien et pose', 'Lace et frontal'],
        cadenceDays: 4,
        lastVisitOn: '2026-11-28',
        lastPassedOn: null,
        forum: null,
        ...source,
      },
      dueOn: '2026-12-02',
      threads,
    },
  });
  const card = (view: VisitTaskView, waiting = false) =>
    renderToStaticMarkup(
      <VisitCard view={view} waiting={waiting} now={NOW} onLaunch={noop} onDone={noop} onSkip={noop}
        onAdd={noop} onIgnore={noop} onOpen={noop} onCadence={noop} />,
    );

  it('shows the source: last visit, cadence, sections, account counters', () => {
    const html = card(visitView());
    expect(html).toContain('visiter une source');
    expect(html).toContain('il y a 5 jours');
    expect(html).toContain('tous les 4 jours');
    expect(html).toContain('« Entretien et pose » et « Lace et frontal »');
    expect(html).toContain('31 messages');
    expect(html).toContain('value="4"');
  });

  it('says « jamais visitée » and « pas encore lus » for a new source', () => {
    const html = card(visitView([], { lastVisitOn: null }));
    expect(html).toContain('jamais visitée');
    expect(html).toContain('pas encore lus');
  });

  it('shows the forum stats when read', () => {
    const html = card(visitView([], { forum: { lastMessageAt: '2026-12-03T11:20:00Z', messagesLast30Days: 186, readOn: '2026-12-03' } }));
    expect(html).toContain('186');
    expect(html).toContain('il y a 40 min');
  });

  it('shows the spotted threads with their age and the three buttons, the decided ones with their state', () => {
    const html = card(
      visitView([
        thread({ replies: 6, lastPostAt: '2026-12-03T09:00:00Z' }),
        thread({ id: 2, title: 'Déjà ajouté', state: 'added' }),
        thread({ id: 3, title: 'Ignoré', state: 'ignored' }),
        thread({ id: 4, title: 'Ouvert à la main', state: 'in-session' }),
      ]),
    );
    expect(html).toContain('6 réponses · il y a 3 h');
    expect(html).toContain('en faire une tâche');
    expect(html).toContain('ignorer');
    expect(html).toContain('ajouté à la session');
    expect(html).toContain('déjà dans la session');
    expect(html.match(/en faire une tâche/g)).toHaveLength(1);
    expect(html.match(/>ouvrir</g)).toHaveLength(4);
  });

  it('shows Claude at work, the shortcuts and the skip-free actions', () => {
    const html = card(visitView(), true);
    expect(html).toContain('Claude visite');
    expect(html).toContain('visite faite');
    expect(html).toContain('lancer la visite');
    expect(html).toContain('⌃S');
  });

  it('renders titles and URLs as text: no markup, no link', () => {
    const hostile = '<script>alert(1)</script> <a href="https://evil.example">x</a>';
    const html = card(visitView([thread({ title: hostile, url: 'https://evil.example/x' })]));
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('href="https://evil.example');
  });

  it('offers the three reasons of a visit', () => {
    const html = renderToStaticMarkup(<SkipReasons reasons={['forum-asleep', 'visited-this-week', 'tomorrow']} onPick={noop} onCancel={noop} />);
    expect(html).toContain('forum en sommeil');
    expect(html).toContain('déjà passé cette semaine');
    expect(html).toContain('à reprendre demain');
    expect(html).not.toContain('trop ancien');
  });

  it('lists a visit in the queue with its place', () => {
    const html = renderToStaticMarkup(
      <TaskQueue
        tasks={[{ id: 9, type: 'visit', siteId: 's', placeId: 1, state: 'open' }]}
        sites={[{ id: 's', name: 'Robusta', profile: '', sitemapUrl: '', utmCampaign: '' }]}
        places={[{ id: 1, key: 'forum.example/forum', platform: 'forum' }]}
        activeId={undefined}
        onPick={noop}
      />,
    );
    expect(html).toContain('visiter une source · forum.example/forum');
  });
});
