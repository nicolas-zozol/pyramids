import { describe, expect, it } from 'vitest';
import type { PostCardData } from '../page-data/index.ts';
import { getCategoryLabel } from '../seopyramids.config.ts';
import { htmlText } from '../test-support/markup.ts';
import { renderInRouter } from '../test-support/render-in-router.tsx';
import { PostCard } from './PostCard.tsx';

const post: PostCardData = {
  title: 'The source of Yield Farming profits',
  url: '/articles/c/blockchain/the-source-of-yield-farming-profits',
  date: { month: 'Nov', day: '30', year: '2021' },
  summary: 'The Blockchain is not just a Ponzi scheme.',
  category: 'blockchain',
};

const render = async (card: PostCardData, locale = 'en') =>
  (await renderInRouter(<PostCard post={card} locale={locale} />)).replace(
    /<!--[^>]*-->/g,
    '',
  );

// R-ARTICLECOVER-41: the card of handoff section C, written once for every page.
describe('PostCard', () => {
  it('writes the card of the handoff: the whole card a link, the date in three parts, the title, the summary and the tinted tag', async () => {
    expect(await render(post)).toBe(
      '<a class="sk-box rb-post" href="/articles/c/blockchain/the-source-of-yield-farming-profits">' +
        '<span class="rb-post-date"><span>Nov</span><strong>30</strong><span>2021</span></span>' +
        '<span class="rb-post-title">The source of Yield Farming profits</span>' +
        '<span class="rb-post-say">The Blockchain is not just a Ponzi scheme.</span>' +
        '<span class="sk-tag sk-tag--blue">blockchain</span></a>',
    );
  });

  it('writes no summary line for a card without summary', async () => {
    const { summary, ...bare } = post;

    expect(summary).toBeDefined();
    expect(await render(bare)).not.toContain('rb-post-say');
  });

  it('writes no tag for a card without category', async () => {
    const { category, ...bare } = post;

    expect(category).toBeDefined();
    expect(await render(bare)).not.toContain('sk-tag');
  });

  it('keeps the tag paper for a Category with no tone', async () => {
    const html = await render({ ...post, category: 'theory' }, 'fr');

    expect(html).toContain(
      `<span class="sk-tag">${htmlText(getCategoryLabel('fr', 'theory'))}</span>`,
    );
  });

  it('names the tag by the label of the Category in the Locale of the card, tinted by its slug', async () => {
    const html = await render({ ...post, category: 'privacy' }, 'fr');

    expect(html).toContain(
      `<span class="sk-tag sk-tag--mint">${htmlText(getCategoryLabel('fr', 'privacy'))}</span>`,
    );
    expect(html).not.toContain('>privacy<');
  });

  it('throws naming the Category and the Locale when that Locale has no label for it', () => {
    expect(() =>
      PostCard({ post: { ...post, category: 'theory' }, locale: 'en' }),
    ).toThrow(/"theory"[\s\S]*"en"/);
  });

  it('escapes the title', async () => {
    const html = await render({ ...post, title: 'A <b> title' });

    expect(html).toContain('A &lt;b&gt; title');
  });
});
