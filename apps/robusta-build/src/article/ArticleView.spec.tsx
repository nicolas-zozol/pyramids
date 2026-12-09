import { describe, expect, it } from 'vitest';
import type { ArticlePage, PostCardData } from '../page-data/index.ts';
import {
  getCategoryLabel,
  getPageCopy,
  getSeoPyramidsConfig,
} from '../seopyramids.config.ts';
import { designSystemClassNames } from '../test-support/design-system-css.ts';
import { classNames, htmlText } from '../test-support/markup.ts';
import { renderInRouter } from '../test-support/render-in-router.tsx';
import { ArticleView } from './ArticleView.tsx';

/**
 * A fixture page rather than the corpus: the corpus declares no `imageAlt`,
 * no coverless article and no article with no Category.
 */
const coverless: ArticlePage = {
  article: {
    path: 'web/a-fixture.md',
    slug: 'a-fixture',
    locale: 'fr',
    category: 'web',
    title: 'Un article sans couverture',
    date: '2024-03-05',
    author: 'Nina',
    tags: ['web', 'css'],
    excerpt: 'Un *extrait*.',
  },
  url: '/fr/articles/c/web/a-fixture',
  description: 'Un extrait.',
  html: '<p>Le corps de l’article.</p>',
  categoryUrl: '/fr/articles/c/web',
  writtenDate: '5 mars 2024',
  readingMinutes: 4,
  coverAlt: '',
  versions: [],
  related: [],
};

const covered: ArticlePage = {
  ...coverless,
  article: { ...coverless.article, image: './images/cover.png' },
  coverUrl: '/article-images/web/images/cover.png',
  coverAlt: 'Une porte de coffre-fort',
  versions: [{ locale: 'en', url: '/en/articles/c/web/a-fixture-in-english' }],
};

const english: ArticlePage = {
  ...covered,
  article: {
    ...covered.article,
    slug: 'a-fixture-in-english',
    locale: 'en',
    title: 'An article with a cover',
  },
  categoryUrl: '/articles/c/web',
  writtenDate: 'March 5, 2024',
  versions: [{ locale: 'fr', url: '/fr/articles/c/web/a-fixture' }],
};

const card = (slug: string, category?: string): PostCardData => ({
  title: `Related ${slug}`,
  url: `/fr/articles/c/web/${slug}`,
  date: { month: 'mars', day: '5', year: '2024' },
  summary: `Summary of ${slug}.`,
  ...(category === undefined ? {} : { category }),
});

const render = async (page: ArticlePage) =>
  (await renderInRouter(<ArticleView page={page} />, page.url)).replace(
    /<!--[^>]*-->/g,
    '',
  );

const between = (html: string, from: string, to: string): string => {
  const start = html.indexOf(from);
  return html.slice(start, html.indexOf(to, start) + to.length);
};

const coverOf = (html: string) =>
  html.slice(
    html.indexOf('<div class="rb-band rb-article-cover">'),
    html.indexOf('<main'),
  );

const pathOf = (html: string) =>
  between(html, '<nav class="rb-article-path"', '</nav>');

// R-ARTICLECOVER-42: the cover of handoff section A.1, the text, the end, the band, the workshop.
describe('ArticleView — the page', () => {
  it('writes, under one rb-sec, the cover band, the text, the end of page and the workshop card', async () => {
    const html = await render(covered);

    expect(html).toMatch(
      /<div class="rb-sec"><div class="rb-band rb-article-cover"><div class="rb-wrap">/,
    );
    expect(html).toMatch(
      /<main class="rb-wrap"><article class="sk-article" lang="fr">/,
    );
    expect(html).toContain('<footer class="rb-article-end">');
    expect(html).toContain('rb-workshop');
    expect(html.indexOf('rb-article-cover')).toBeLessThan(
      html.indexOf('<main'),
    );
    expect(html.indexOf('<footer class="rb-article-end">')).toBeLessThan(
      html.indexOf('rb-workshop'),
    );
  });

  it('writes one h1, the title of the cover, and none in the text', async () => {
    const html = await render(covered);

    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain(
      '<h1 class="rb-title">Un article sans couverture</h1>',
    );
    expect(between(html, '<article', '</article>')).not.toContain('<h1');
  });

  it('writes the text as the article of the design system, in the Locale of the article, and no summary, nor meta line, in it', async () => {
    const article = between(await render(covered), '<article', '</article>');

    expect(article).toBe(
      '<article class="sk-article" lang="fr"><p>Le corps de l’article.</p></article>',
    );
  });

  it('sets every fenced block of the text as a console of the design system', async () => {
    const html = await render({
      ...coverless,
      html: '<pre><code class="language-js">const a = 1;\n</code></pre>\n<p>Then <code>a</code>.</p>',
    });

    expect(html).toContain(
      '<pre class="sk-console"><code class="language-js">const a = 1;',
    );
    expect(html).not.toContain('<pre>');
  });

  it('writes no inline style and no visible breadcrumb', async () => {
    const html = await render({
      ...covered,
      related: [card('one', 'web'), card('two', 'web')],
    });

    expect(html).not.toContain('style=');
    expect(html).not.toContain('aria-label="Breadcrumb"');
    expect(html).not.toContain('<ol');
  });

  it('throws naming the Category and the Locale when that Locale has no label for the article’s Category', () => {
    const unlabelled: ArticlePage = {
      ...english,
      article: { ...english.article, category: 'theory' },
      categoryUrl: '/articles/c/theory',
    };

    expect(() => ArticleView({ page: unlabelled })).toThrow(
      /"theory"[\s\S]*"en"/,
    );
  });

  it('uses class names of the design system or of the canvas’s stylesheet, and no other', async () => {
    const known = await designSystemClassNames();
    const html = await render({
      ...english,
      related: [card('one', 'web'), card('two', 'web')],
    });

    expect(classNames(html).filter((name) => !known.has(name))).toEqual([]);
  });
});

// R-ARTICLECOVER-43.
describe('ArticleView — the path of the cover', () => {
  it('leads with the way back to the blog home of the Locale, then the Category linked and tinted, then the tags without link', async () => {
    const { backLabel, pathLabel } = getPageCopy('fr').article;

    expect(pathOf(await render(coverless))).toBe(
      `<nav class="rb-article-path" aria-label="${htmlText(pathLabel)}">` +
        `<a class="rb-go" href="/fr/articles">${htmlText(backLabel)}</a>` +
        `<a class="rb-article-tag" href="/fr/articles/c/web"><span class="sk-tag sk-tag--coral">${htmlText(getCategoryLabel('fr', 'web'))}</span></a>` +
        '<span class="sk-tag">css</span></nav>',
    );
  });

  it('writes the way back to the English blog home unprefixed', async () => {
    expect(pathOf(await render(english))).toContain(
      '<a class="rb-go" href="/articles">',
    );
  });

  it('leaves out the tag that equals the Category, whatever its case, and keeps the others', async () => {
    const html = pathOf(
      await render({
        ...english,
        article: {
          ...english.article,
          category: 'blockchain',
          tags: ['blockchain', 'DeFi'],
        },
        categoryUrl: '/articles/c/blockchain',
      }),
    );
    const upper = pathOf(
      await render({
        ...english,
        article: { ...english.article, tags: ['WEB', 'DeFi'] },
      }),
    );

    expect(html.match(/<span class="sk-tag/g)).toHaveLength(2);
    expect(html).toContain(
      '<span class="sk-tag sk-tag--blue">blockchain</span>',
    );
    expect(html).toContain('<span class="sk-tag">DeFi</span>');
    expect(upper).not.toContain('>WEB<');
    expect(upper).toContain('<span class="sk-tag">DeFi</span>');
  });

  it('has only the Category after the way back for an article with no tag', async () => {
    const html = pathOf(
      await render({
        ...coverless,
        article: { ...coverless.article, tags: [] },
      }),
    );

    expect(html.match(/<span class="sk-tag/g)).toHaveLength(1);
    expect(html).toContain('rb-article-tag');
  });

  it('has only the way back and the tags for an article with no Category', async () => {
    const html = pathOf(
      await render({
        ...coverless,
        article: { ...coverless.article, category: undefined },
        categoryUrl: undefined,
      }),
    );

    expect(html).not.toContain('rb-article-tag');
    expect(html).toContain('<span class="sk-tag">web</span>');
    expect(html).toContain('<span class="sk-tag">css</span>');
  });

  it('keeps the tag of a Category with no tone paper', async () => {
    const html = pathOf(
      await render({
        ...coverless,
        article: { ...coverless.article, category: 'theory', tags: [] },
        categoryUrl: '/fr/articles/c/theory',
      }),
    );

    expect(html).toContain(
      `<span class="sk-tag">${htmlText(getCategoryLabel('fr', 'theory'))}</span>`,
    );
  });
});

// R-ARTICLECOVER-44.
describe('ArticleView — the lede and the eyebrow', () => {
  it('writes the lede from the summary as plain text, only for an article with an excerpt', async () => {
    expect(await render(coverless)).toContain(
      '<p class="rb-lede">Un extrait.</p>',
    );
    const bare = await render({
      ...coverless,
      article: { ...coverless.article, excerpt: undefined },
      description: 'Un article sans couverture',
    });

    expect(coverOf(bare)).not.toContain('rb-lede');
  });

  it('writes the eyebrow: the site, the reading time, the written date in a time element', async () => {
    const { siteName } = getSeoPyramidsConfig();
    const html = await render(coverless);

    expect(html).toContain(
      `<p class="rb-eyebrow">// ${siteName} · 4 min de lecture · <time dateTime="2024-03-05">5 mars 2024</time></p>`,
    );
  });

  it('writes the reading time in the Locale of the article', async () => {
    expect(await render(english)).toContain('· 4 min read · ');
  });

  it('follows the date by the update date, in its own time element, only when the article declares one', async () => {
    const revised = await render({
      ...coverless,
      article: { ...coverless.article, updated: '2024-06-02' },
      writtenUpdated: '2 juin 2024',
    });

    expect(revised).toContain(
      '<time dateTime="2024-03-05">5 mars 2024</time> · mis à jour le <time dateTime="2024-06-02">2 juin 2024</time></p>',
    );
    expect(await render(coverless)).not.toContain('mis à jour le');
  });

  it('names the site and not the author in the eyebrow', async () => {
    const html = await render(coverless);

    expect(html).not.toContain('Nina');
  });
});

// R-ARTICLECOVER-45, AC-ARTICLECOVER-2.
describe('ArticleView — the image', () => {
  it('writes the image of the handoff in its frame, 1600 by 1000, with its alt text and no lazy loading', async () => {
    const html = await render(covered);

    expect(html).toContain(
      '<div class="rb-shot rb-shot--img"><img src="/article-images/web/images/cover.png" alt="Une porte de coffre-fort" width="1600" height="1000"/></div>',
    );
    expect(coverOf(html)).not.toContain('loading=');
  });

  it('writes an empty alt text when the article declares none', async () => {
    const html = await render({ ...covered, coverAlt: '' });

    expect(html).toMatch(/<img [^>]*alt=""/);
  });

  it('writes no frame and no image for an article without image, its text keeping the cover alone', async () => {
    const html = await render(coverless);

    expect(html).not.toContain('rb-shot');
    expect(coverOf(html)).not.toContain('<img');
  });
});

// R-ARTICLECOVER-46, AC-ARTICLECOVER-8.
describe('ArticleView — the end of the page', () => {
  it('says the other languages in words, one link each with its flag, its name and its lang', async () => {
    const html = between(
      await render({
        ...covered,
        versions: [
          { locale: 'en', url: '/en/articles/c/web/a-fixture-in-english' },
          { locale: 'es', url: '/es/articles/c/web/un-articulo' },
        ],
      }),
      '<footer',
      '</footer>',
    );

    expect(html).toBe(
      '<footer class="rb-article-end"><p><span>Aussi en</span>' +
        '<a lang="en" href="/en/articles/c/web/a-fixture-in-english"><span class="sk-lang sk-lang--en" aria-hidden="true"></span>English</a>' +
        '<a lang="es" href="/es/articles/c/web/un-articulo"><span class="sk-lang sk-lang--es" aria-hidden="true"></span>Español</a></p></footer>',
    );
  });

  it('writes the lead in the Locale of the article', async () => {
    expect(await render(english)).toContain('<span>Also in</span>');
  });

  it('writes no footer for an article with no other version', async () => {
    const html = await render(coverless);

    expect(html).not.toContain('rb-article-end');
    expect(html).not.toContain('Aussi en');
  });

  it('shows the band of related articles: its title, the eyebrow naming the Category when all share it, the link to all articles, the cards', async () => {
    const html = await render({
      ...coverless,
      related: [card('one', 'web'), card('two', 'web')],
    });
    const band = between(html, '<div class="rb-band"><section', '</section>');

    expect(band).toContain('<h2 class="rb-title">À lire ensuite.</h2>');
    expect(band).toContain(
      `<p class="rb-eyebrow">// Autres articles : ${htmlText(getCategoryLabel('fr', 'web'))}</p>`,
    );
    expect(band).toContain(
      '<a class="rb-go" href="/fr/articles">tous les articles →</a>',
    );
    expect(band.match(/<li><a class="sk-box rb-post"/g)).toHaveLength(2);
    expect(band).toContain('sk-tag sk-tag--coral');
  });

  it('says more articles when a related one is not of the Category of the article', async () => {
    const html = await render({
      ...coverless,
      related: [card('one', 'web'), card('two', 'blockchain')],
    });

    expect(html).toContain('<p class="rb-eyebrow">// Autres articles</p>');
    expect(html).not.toContain('Autres articles :');
  });

  it('says more articles for an article with no Category', async () => {
    const html = await render({
      ...coverless,
      article: { ...coverless.article, category: undefined },
      categoryUrl: undefined,
      related: [card('one')],
    });

    expect(html).toContain('<p class="rb-eyebrow">// Autres articles</p>');
  });

  it('shows one card, and the Category in the eyebrow, for a single related article of the Category', async () => {
    const html = await render({ ...english, related: [card('one', 'web')] });

    expect(html.match(/<li><a class="sk-box rb-post"/g)).toHaveLength(1);
    expect(html).toContain(
      `<p class="rb-eyebrow">// More on ${htmlText(getCategoryLabel('en', 'web'))}</p>`,
    );
    expect(html).toContain('<h2 class="rb-title">Keep reading.</h2>');
  });

  it('writes no band, no title and no h2 for an article with no related article', async () => {
    const html = await render(coverless);

    expect(html).not.toContain('À lire ensuite.');
    expect(html).not.toContain('rb-posts');
  });

  it('writes the workshop card in every case', async () => {
    for (const page of [coverless, covered, english]) {
      expect(await render(page)).toContain('rb-workshop');
    }
  });
});

// AC-ARTICLECOVER-1 and 7: an article of the Spanish Locale, absent from the corpus; es declares no Category label yet, so the fixture claims no Category.
describe('ArticleView — a Spanish article', () => {
  const spanish: ArticlePage = {
    ...coverless,
    article: {
      ...coverless.article,
      locale: 'es',
      title: 'Un artículo',
      updated: '2024-06-02',
      category: undefined,
    },
    url: '/es/articles/un-articulo',
    categoryUrl: undefined,
    writtenDate: '5 de marzo de 2024',
    writtenUpdated: '2 de junio de 2024',
  };

  it('writes the cover in Spanish: the path, the reading time and the update date', async () => {
    const copy = getPageCopy('es').article;
    const html = await render(spanish);

    expect(html).toContain(`aria-label="${htmlText(copy.pathLabel)}"`);
    expect(html).toContain(`>${htmlText(copy.backLabel)}</a>`);
    expect(html).toContain('href="/es/articles"');
    expect(html).toContain('4 min de lectura');
    expect(html).toContain(' · actualizado el <time dateTime="2024-06-02">');
    expect(html).toContain('<article class="sk-article" lang="es">');
  });

  it('writes neither the footer of the other languages nor the band of related articles when it has no other version nor related article', async () => {
    const html = await render(spanish);

    expect(html).not.toContain('rb-article-end');
    expect(html).not.toContain('rb-posts');
    expect(html).not.toContain('rb-langs');
  });
});
