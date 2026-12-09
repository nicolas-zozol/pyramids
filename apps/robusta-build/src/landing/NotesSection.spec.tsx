import { describe, expect, it } from 'vitest';
import type { PostCardData } from '../page-data/index.ts';
import { getCategoryLabel, getPageCopy } from '../seopyramids.config.ts';
import { anchorsTo, htmlText } from '../test-support/markup.ts';
import { renderInRouter } from '../test-support/render-in-router.tsx';
import { NotesSection } from './NotesSection.tsx';

const theory: PostCardData = {
  title: 'Quel second langage apprendre ?',
  url: '/fr/articles/c/theory/quel-second-langage',
  category: 'theory',
  date: { month: 'déc.', day: '13', year: '2020' },
  summary: 'Un résumé entier.',
};

const untagged: PostCardData = {
  title: 'Une note sans Category',
  url: '/fr/articles/une-note',
  date: { month: 'févr.', day: '2', year: '2021' },
};

const posts = [theory, untagged];

describe('NotesSection', () => {
  it('renders nothing on an empty feed, no empty section and no sample note', () => {
    expect(NotesSection({ locale: 'es', posts: [] })).toBeNull();
  });

  it('renders the posts it receives, three of them as three notes', async () => {
    const html = await renderInRouter(
      <NotesSection locale="fr" posts={[theory, theory, untagged]} />,
    );

    expect(html.match(/class="sk-box rb-post"/g)).toHaveLength(3);
  });

  it('reads its eyebrow, title and "all articles" label in the page copy of its Locale', async () => {
    for (const locale of ['en', 'fr']) {
      const { notes } = getPageCopy(locale).landing;
      const html = await renderInRouter(
        <NotesSection locale={locale} posts={[untagged]} />,
      );

      expect(html).toContain(`>${htmlText(notes.eyebrow)}<`);
      expect(html).toContain(`>${htmlText(notes.title)}<`);
      expect(html).toContain(`>${htmlText(notes.allLinkLabel)}<`);
    }
  });

  it('points "all articles" at the blog home of its Locale', async () => {
    const french = await renderInRouter(
      <NotesSection locale="fr" posts={posts} />,
    );
    const english = await renderInRouter(
      <NotesSection locale="en" posts={[untagged]} />,
    );

    expect(anchorsTo(french, '/fr/articles')).toHaveLength(1);
    expect(anchorsTo(english, '/articles')).toHaveLength(1);
  });

  it('tags a note with the label of its Category in its Locale, never the slug', async () => {
    const html = await renderInRouter(
      <NotesSection locale="fr" posts={posts} />,
    );

    expect(html).toContain(`>${htmlText(getCategoryLabel('fr', 'theory'))}<`);
    expect(html).not.toMatch(/>theory</);
    expect(html.match(/class="sk-tag/g)).toHaveLength(1);
  });

  it('throws naming a Locale the site does not declare', () => {
    expect(() => NotesSection({ locale: 'de', posts: [untagged] })).toThrow(
      /"de"/,
    );
  });

  it('writes its cards by PostCard, the date in three parts and the summary whole', async () => {
    const html = await renderInRouter(
      <NotesSection locale="fr" posts={posts} />,
    );

    expect(html).toContain(
      '<span class="rb-post-date"><span>déc.</span><strong>13</strong><span>2020</span></span>',
    );
    expect(html).toContain(
      '<span class="rb-post-say">Un résumé entier.</span>',
    );
    expect(html.match(/rb-post-say/g)).toHaveLength(1);
  });

  it('renders its notes as router links carrying their href', async () => {
    const html = await renderInRouter(
      <NotesSection locale="fr" posts={posts} />,
      '/fr/articles/c/theory/quel-second-langage',
    );

    const [current] = anchorsTo(
      html,
      '/fr/articles/c/theory/quel-second-langage',
    );
    expect(current).toContain('aria-current="page"');
  });
});
