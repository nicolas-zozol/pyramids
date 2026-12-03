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
import type { PlaceView, ReplyState, TaskView } from './types.ts';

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
