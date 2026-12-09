import type { TextRun } from '@robusta/pyramids-design-system';
import { beforeAll, describe, expect, it } from 'vitest';
import { Footer, Header, MATH_URL } from '../chrome/index.ts';
import {
  presentationMascotSrc,
  rooftopShotSrcs,
  stonksBillboardSrc,
  testimonialMascotSrc,
  workingHardMascotSrc,
} from '../design-system/assets.ts';
import { localeRolls } from '../page-data/locale-rolls.ts';
import type { PostCardData } from '../page-data/index.ts';
import { notesFeed } from '../page-data/notes-feed.ts';
import { pageCounterparts } from '../page-data/page-counterparts.ts';
import { rbCompoundUrl } from '../rb-compound/index.ts';
import { contentUrls } from '../routing/content-urls.ts';
import { LOCALES, urlScheme, type Locale } from '../routing/scheme.ts';
import {
  buildUrl,
  landingPages,
  productPages,
} from '../routing/url-scheme/index.ts';
import {
  getCategoryLabel,
  getCategoryTone,
  getPageCopy,
  getSeoPyramidsConfig,
} from '../seopyramids.config.ts';
import {
  anchorsTo,
  hrefs,
  htmlText,
  readableTexts,
} from '../test-support/markup.ts';
import { renderInRouter } from '../test-support/render-in-router.tsx';
import { LandingPage } from './index.ts';
import {
  MASALA_GITHUB,
  MASALA_PACKAGE,
  MASALA_RECIPES,
  MASALA_VIDEO,
  MASALA_WORDS,
} from './masala-recipes.ts';

const { contact } = getSeoPyramidsConfig();
const MAILTO = `mailto:${contact.decoyEmail}`;
const WITH_NOTES: Locale[] = ['en', 'fr'];
/** The texts of the chrome that no Locale translates: the brand of the header, then of the footer, and the separator of the footer's line. */
const BRAND = ['💪🏗️', '💪', '🏗', 'Robusta Build', '·'];
/** The numbers of the steps of the small flow, the mascot standing for the fourth. */
const MINI_STEPS = ['1', '2', '3', '5'];

const landingOf = (locale: Locale) =>
  buildUrl(urlScheme, { kind: 'landing', locale });
const rooftopOf = (locale: Locale) => `${landingOf(locale)}#rooftop`;
const masalaOf = (locale: Locale) => `${landingOf(locale)}#masala`;
const WAITING_LIST = '#rooftop-waiting-list';
const privacyOf = (locale: Locale) =>
  locale === 'en' ? '/privacy' : `/${locale}/privacy`;

/** A landing page as the prerender writes it: the chrome around it, on the real feed of its Locale. */
async function landingPage(
  locale: Locale,
  posts?: PostCardData[],
): Promise<string> {
  const page = { kind: 'landing', locale } as const;
  const rolls = await localeRolls({ locale });
  return renderInRouter(
    <>
      <Header
        locale={locale}
        counterparts={await pageCounterparts(page)}
        rolls={rolls}
      />
      <LandingPage
        locale={locale}
        posts={posts ?? (await notesFeed({ locale, limit: 4 }))}
      />
      <Footer locale={locale} rolls={rolls} />
    </>,
    buildUrl(urlScheme, page),
  );
}

/** Every text the site supplies to the landing page of `locale`, as React DOM escapes it: its page copy, the code of Masala Parser and the paths it writes. */
async function suppliedTexts(locale: Locale): Promise<Set<string>> {
  const copy = getPageCopy(locale);
  const otherLocaleNames = LOCALES.filter((other) => other !== locale).map(
    (other) => getPageCopy(other).localeName,
  );
  const feed = await notesFeed({ locale, limit: 4 });

  return new Set(
    [
      ...stringsOf(copy),
      ...otherLocaleNames,
      contact.decoyEmail,
      ...feed.map((post) => post.title),
      ...stringsOf(feed.map((post) => [post.date, post.summary])),
      ...MINI_STEPS,
      ...stringsOf(MASALA_RECIPES),
      ...MASALA_WORDS.map((word) => word.term),
      'npm',
      `install ${MASALA_PACKAGE}`,
      `${MASALA_GITHUB.replace('https://', '')} →`,
      `robusta.build${rbCompoundUrl(locale)} →`,
      ...BRAND,
    ].map((text) => htmlText(text.trim())),
  );
}

function stringsOf(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (typeof value !== 'object' || value === null) return [];
  return Object.values(value).flatMap(stringsOf);
}

/** The markup from `from` up to `to`, or to the end; empty without `from`. */
function between(html: string, from: string, to: string): string {
  const start = html.indexOf(from);
  if (start < 0) return '';
  const end = html.indexOf(to, start);
  return html.slice(start, end < 0 ? undefined : end);
}

const heroOf = (html: string) =>
  between(html, 'class="rb-hero"', 'class="rb-under"');
const doorsOf = (html: string) =>
  between(html, 'class="rb-under"', '<hr class="rb-rule"/>');
const notesOf = (html: string) =>
  between(html, 'class="rb-band"', 'class="rb-sec"');
const workshopOf = (html: string) =>
  between(html, 'class="sk-box sk-sticker rb-workshop"', '</main>');

/** A sentence as the canvas writes it, a bold run in <b>. */
const markupOf = (runs: TextRun[]) =>
  runs
    .map((run) =>
      typeof run === 'string'
        ? htmlText(run)
        : `<b>${htmlText(Object.values(run)[0])}</b>`,
    )
    .join('');

let pages: Record<Locale, string>;

beforeAll(async () => {
  pages = Object.fromEntries(
    await Promise.all(
      LOCALES.map(async (locale) => [locale, await landingPage(locale)]),
    ),
  ) as Record<Locale, string>;
});

describe('LandingPage', () => {
  it('is one <main> of the canvas boards HomeTop, HomeWork and HomeEnd: the hero, the two doors, a rule, Masala Parser, the notes band and the workshop, in this order', () => {
    for (const locale of WITH_NOTES) {
      const main = /<main>([\s\S]*)<\/main>/.exec(pages[locale])?.[1] ?? '';
      const order = [
        'class="rb-hero"',
        'class="rb-under"',
        '<hr class="rb-rule"/>',
        'id="masala"',
        'class="rb-band"',
        'class="sk-box sk-sticker rb-workshop"',
      ].map((marker) => main.indexOf(marker));

      expect(
        order.every((index) => index >= 0),
        locale,
      ).toBe(true);
      expect(
        [...order].sort((a, b) => a - b),
        locale,
      ).toEqual(order);
      expect(main.match(/<div class="rb-sec">/g), locale).toHaveLength(3);
    }
  });

  it('puts the hello band of its Locale before the <main>, in a section of its own, the tag before the first line', () => {
    for (const locale of LOCALES) {
      const { hello } = getPageCopy(locale).landing;
      const band = `<div class="rb-sec"><aside class="rb-band rb-hello" aria-label="${htmlText(hello.label)}"><div class="rb-wrap"><p><span class="sk-tag">${htmlText(hello.tag)}</span>${markupOf(hello.house)}</p><p>${markupOf(hello.products)}</p></div></aside></div>`;

      expect(pages[locale], locale).toContain(`${band}<main>`);
    }
  });

  it('renders no notes band on the Spanish landing page, no Spanish article being published', () => {
    expect(pages.es).not.toContain('class="rb-band"');
    expect(pages.es.indexOf('id="masala"')).toBeLessThan(
      pages.es.indexOf('rb-workshop'),
    );
  });

  it('keeps nothing of the shell’s demonstration, and none of the canvas’s placeholders', () => {
    for (const page of Object.values(pages)) {
      expect(page).not.toMatch(/placeholder(?!=")|--font-script/);
      expect(readableTexts(page).join(' ')).not.toMatch(/\[[A-Z][A-Z ,]+\]/);
    }
  });

  it('shows the notes it receives, fewer than four as they are, and no band on none', async () => {
    const feed = await notesFeed({ locale: 'en', limit: 4 });
    const three = await landingPage('en', feed.slice(0, 3));
    const none = await landingPage('en', []);

    expect(three.match(/class="sk-box rb-post"/g)).toHaveLength(3);
    expect(none).not.toContain('class="rb-band"');
  });

  it('carries one form and two fields, those of the waiting list popup, and no textarea or select', () => {
    for (const page of Object.values(pages)) {
      expect(page.match(/<form\b/g)).toHaveLength(1);
      expect(page.match(/<input\b/g)).toHaveLength(2);
      expect(page).not.toMatch(/<textarea|<select/);
    }
  });

  it('carries distinct ids, rooftop on the door of Rooftop and masala on the section of Masala Parser', () => {
    for (const page of Object.values(pages)) {
      const ids = [...page.matchAll(/\sid="([^"]*)"/g)].map(([, id]) => id);

      expect(new Set(ids).size).toBe(ids.length);
      expect(page).toContain(
        '<div id="rooftop" class="sk-box sk-sticker sk-sticker--blue rb-door">',
      );
      expect(page).toContain('<section class="rb-wrap" id="masala">');
    }
  });
});

describe('the words of the landing page', () => {
  it('reach a reader with no text the site does not supply, header, footer and alt texts included (AC-LANDING-2)', async () => {
    for (const locale of LOCALES) {
      const supplied = await suppliedTexts(locale);
      const page = pages[locale];

      expect(
        readableTexts(page).filter((text) => !supplied.has(text)),
        locale,
      ).toEqual([]);
      expect(page).not.toMatch(
        /we build software|small team|what we publish|reading is itself|five steps|engagement runs/i,
      );
    }
  });

  it('put the hero title of their Locale in the one heading, its eyebrow under it', () => {
    for (const locale of LOCALES) {
      const { hero } = getPageCopy(locale).landing;

      expect(pages[locale].match(/<h1/g)).toHaveLength(1);
      expect(pages[locale]).toContain(
        `<h1 class="rb-hero-title">${htmlText(hero.title)}</h1><p class="rb-eyebrow">${htmlText(hero.eyebrow)}</p>`,
      );
    }
  });

  it('open the hero eyebrow on a line of code comment, //', () => {
    for (const locale of LOCALES) {
      expect(getPageCopy(locale).landing.hero.eyebrow, locale).toMatch(
        /^\/\/ /,
      );
    }
  });

  it('put the hero paragraphs of their Locale under the eyebrow, about the repository and not about Nicolas, then the testimonial', () => {
    for (const locale of LOCALES) {
      const { body, testimonial } = getPageCopy(locale).landing.hero;

      expect(body, locale).toHaveLength(3);
      expect(heroOf(pages[locale])).toContain(
        `<div class="rb-hero-body">${body
          .map((runs) => `<p>${markupOf(runs)}</p>`)
          .join(
            '',
          )}</div><figure class="sk-testimonial"><blockquote class="sk-testimonial-quote"><p>${htmlText(testimonial)}</p></blockquote>`,
      );
      expect(
        readableTexts(markupOf(body.flat())).join(' '),
        locale,
      ).not.toMatch(/Nicolas/);
    }
  });

  it('give each floor of the building what it holds in its Locale, its tag after its name, boss in bold on the floor of RB Compound', () => {
    for (const locale of LOCALES) {
      const hero = heroOf(pages[locale]);
      const { roof, floor, ground } = getPageCopy(locale).landing.hero;

      for (const { kind, say } of [roof, floor, ground]) {
        expect(hero, locale).toContain(
          `<span class="rb-floor-kind">${htmlText(kind)}</span>`,
        );
        expect(hero, locale).toContain(
          `<span class="rb-floor-say">${markupOf(say)}</span>`,
        );
      }
      expect(hero).toContain(
        `<span class="sk-tag rb-soon">${htmlText(roof.tag ?? '')}</span>`,
      );
      expect(hero).toContain(
        `<span class="sk-tag rb-out">${htmlText(floor.tag ?? '')}</span>`,
      );
      expect(floor.say, locale).toContainEqual({ strong: 'boss' });
    }
  });

  it('stand Niktux and his figures on the roof of the hero, the thinking Niktux under the testimonial, the presentation of Nicolas in the workshop', () => {
    for (const locale of LOCALES) {
      const page = pages[locale];
      const hero = heroOf(page);
      const { billboardAlt } = getPageCopy(locale).landing.hero;

      expect(hero.match(/<img/g)).toHaveLength(2);
      expect(hero).toContain(
        `<img src="${htmlText(stonksBillboardSrc)}" width="1448" height="1086" alt="${htmlText(billboardAlt)}"/>`,
      );
      expect(hero).toContain(
        `<img class="sk-testimonial-niktux" src="${htmlText(testimonialMascotSrc)}" alt=""/>`,
      );
      expect(hero).not.toContain(`src="${htmlText(presentationMascotSrc)}"`);
      expect(workshopOf(page)).toContain(
        `src="${htmlText(presentationMascotSrc)}"`,
      );
    }
  });

  it('load lazily the three images below the fold, keep the two of the hero eager, and preload none of the lazy ones', () => {
    for (const locale of LOCALES) {
      const page = pages[locale];
      const hero = heroOf(page);
      const lazy = ' loading="lazy" decoding="async"';
      const tagOf = (src: string) =>
        [...page.matchAll(/<img\b[^>]*>/g)]
          .map(([tag]) => tag)
          .find((tag) => tag.includes(`src="${htmlText(src)}"`)) ?? '';

      for (const src of [
        presentationMascotSrc,
        rooftopShotSrcs[0],
        workingHardMascotSrc,
      ]) {
        expect(tagOf(src), locale).toContain(lazy);
        expect(tagOf(src), locale).toMatch(/\swidth="\d+"\sheight="\d+"/);
        expect(page, locale).not.toMatch(
          new RegExp(`<link rel="preload" as="image" href="${htmlText(src)}"`),
        );
      }
      for (const src of [stonksBillboardSrc, testimonialMascotSrc]) {
        expect(tagOf(src), locale).not.toMatch(/loading=|decoding=/);
      }
      expect(page, locale).not.toContain('fetchpriority');
      expect(hero, locale).not.toContain('loading=');
    }
  });

  it('open the doors on RB Compound and its small flow, then Rooftop, one screenshot, its sentences one per line and its note in italics', () => {
    for (const locale of LOCALES) {
      const doors = doorsOf(pages[locale]);
      const { rbCompound, rooftop } = getPageCopy(locale).landing.products;
      const { flow } = rbCompound;
      const [compound, roof] = doors.split('<div id="rooftop"');

      expect(compound).toContain('sk-sticker--green rb-door');
      expect(compound).toContain(
        `<span class="sk-tag rb-out">${htmlText(rbCompound.tag)}</span>`,
      );
      expect(compound).toContain(
        `<span class="rb-door-say">${markupOf(rbCompound.say)}</span>`,
      );
      expect(compound).toContain('class="sk-flow rb-flow rb-flow--mini');
      expect(
        [...compound.matchAll(/<strong class="rb-agent">([^<]*)</g)].map(
          ([, agent]) => agent,
        ),
      ).toEqual(
        [flow.epic, flow.story, flow.challenge, flow.code, flow.docs].map(
          (step) => step.agent,
        ),
      );
      expect(compound).toContain(
        `<img class="rb-flow-mascot" src="${htmlText(workingHardMascotSrc)}" width="720" height="720" loading="lazy" decoding="async" alt="${htmlText(flow.mascotAlt)}"/>`,
      );
      expect(compound).not.toMatch(/[€$£]/);

      expect(roof.match(/<img/g)).toHaveLength(1);
      expect(roof).toContain(
        `<span class="rb-door-say">${rooftop.say.map(markupOf).join('<br/>')}</span>`,
      );
      expect(roof).toContain(
        `<span class="rb-shot rb-shot--img rb-shot--whole"><img src="${htmlText(rooftopShotSrcs[0])}" width="964" height="272" loading="lazy" decoding="async" alt="${htmlText(rooftop.shotAlt)}"/></span>`,
      );
      expect(roof).toContain(
        `<span class="rb-door-note"><i>${htmlText(rooftop.note)}</i></span>`,
      );
    }
  });

  it('carry no copy for the SMEs of Toulouse (R-MULTILINGUAL-44)', () => {
    for (const page of Object.values(pages)) {
      expect(readableTexts(page).join(' ')).not.toMatch(
        /PME|Haute-Garonne|sur place|Renault|BCG/,
      );
    }
  });

  it('name neither EVM, Toptal, Oracle, remote, a price but the day rate of the workshop, a revenue threshold nor a dated availability (AC-LANDING-3)', () => {
    for (const locale of LOCALES) {
      const [dayRate] = getPageCopy(locale).landing.workshop.facts;
      const pitch = pages[locale]
        .replace(/class="rb-band"[\s\S]*?<\/section>/, '')
        .replace(/<section class="rb-wrap" id="masala">[\s\S]*?<\/section>/, '')
        .replace(htmlText(dayRate.strong), '');
      const text = readableTexts(pitch).join(' ');

      expect(text, locale).not.toMatch(
        /EVM|Toptal|Oracle|remote|chiffre d|[€$£]|\bq[1-4]\b|slots?|créneau|20[0-9]{2}/i,
      );
      expect(dayRate.strong, locale).toMatch(/2[ ,.]000 ?€|€2,000/);
    }
  });
});

describe('the calls to contact of the landing page', () => {
  it('show the decoy address, never the real one, header and head included: the browser reveals it after a delay', () => {
    for (const page of Object.values(pages)) {
      expect(page).toContain(contact.decoyEmail);
      expect(page).not.toContain(contact.email);
    }
  });

  it('are, in the hero, no button: its floors lead to Rooftop and RB Compound', () => {
    for (const locale of LOCALES) {
      expect(hrefs(heroOf(pages[locale]))).toEqual([
        rooftopOf(locale),
        rbCompoundUrl(locale),
      ]);
    }
  });

  it('are, on the doors, the page of RB Compound, then the popup of the waiting list of Rooftop, no mailto', () => {
    for (const locale of LOCALES) {
      expect(hrefs(doorsOf(pages[locale]))).toEqual([
        rbCompoundUrl(locale),
        WAITING_LIST,
      ]);
      expect(doorsOf(pages[locale])).not.toContain('mailto:');
    }
  });

  it('puts the two screens of the waiting list popup after main, outside every .rb-sec', () => {
    for (const locale of LOCALES) {
      const page = pages[locale];
      const afterMain = page.slice(page.indexOf('</main>'));

      expect(afterMain).toContain('id="rooftop-waiting-list"');
      expect(afterMain).toContain('id="rooftop-waiting-list-done"');
      expect(page.slice(0, page.indexOf('</main>'))).not.toContain('sk-popup');
      expect(hrefs(afterMain)).toContain(privacyOf(locale));
    }
  });

  it('is, in the workshop, the address itself leading to an email, then the LinkedIn profile', () => {
    for (const locale of LOCALES) {
      const { workshop } = getPageCopy(locale).landing;
      const closing = workshopOf(pages[locale]);

      expect(hrefs(closing)).toEqual([MAILTO, contact.linkedIn]);
      expect(closing).toContain(`>${htmlText(contact.decoyEmail)}<`);
      expect(closing).toContain(`>${htmlText(workshop.title)}<`);
    }
  });

  it('show the mascots and the screenshot of Rooftop from the design system, each with the alt text of its Locale', () => {
    for (const locale of LOCALES) {
      const { hero, products, workshop } = getPageCopy(locale).landing;
      const shown = [
        [stonksBillboardSrc, hero.billboardAlt],
        [workingHardMascotSrc, products.rbCompound.flow.mascotAlt],
        [rooftopShotSrcs[0], products.rooftop.shotAlt],
        [presentationMascotSrc, workshop.mascotAlt],
      ];

      for (const [src, alt] of shown)
        expect(pages[locale]).toMatch(
          new RegExp(
            `src="${escaped(htmlText(src))}"[^>]*alt="${escaped(htmlText(alt))}"`,
          ),
        );
    }
  });
});

describe('every link of the three landing pages', () => {
  it('leads to the contact email, the LinkedIn profile, Masala Parser’s repository and video, an anchor of the landing or a path buildUrl produces, header and footer included', async () => {
    const built = new Set(
      [
        ...landingPages(urlScheme),
        ...productPages(urlScheme),
        ...(await contentUrls()),
      ].map((url) => buildUrl(urlScheme, url)),
    );

    for (const locale of LOCALES) {
      const allowed = [
        MAILTO,
        WAITING_LIST,
        '#rooftop',
        privacyOf(locale),
        contact.linkedIn,
        MASALA_GITHUB,
        MASALA_VIDEO,
        rooftopOf(locale),
        masalaOf(locale),
        MATH_URL,
        ...built,
      ];

      expect(hrefs(pages[locale]).length, locale).toBeGreaterThan(0);
      for (const href of hrefs(pages[locale]))
        expect(allowed, locale).toContain(href);
    }
  });

  it('names in the header RB Compound and Rooftop in bold, then Masala Parser, then the articles of its Locale when it has some', () => {
    for (const locale of LOCALES) {
      const nav =
        /<nav class="rb-nav-links"[\s\S]*?<\/nav>/.exec(pages[locale])?.[0] ??
        '';
      const sections = [...nav.matchAll(/<a\b[^>]*>/g)]
        .map(([tag]) => [
          /\shref="([^"]*)"/.exec(tag)?.[1],
          /\sclass="([^"]*)"/.exec(tag)?.[1] ?? '',
        ])
        .filter(([, className]) => !/rb-lang|sk-btn/.test(className ?? ''));

      expect(sections, locale).toEqual([
        [rbCompoundUrl(locale), 'is-product'],
        [rooftopOf(locale), 'is-product'],
        [masalaOf(locale), ''],
        ...(WITH_NOTES.includes(locale)
          ? [[buildUrl(urlScheme, { kind: 'blog-home', locale, page: 1 }), '']]
          : []),
      ]);
    }
  });

  it('leads each note, the whole card, to its article, and names its Category by its label', async () => {
    for (const locale of WITH_NOTES) {
      const feed = await notesFeed({ locale, limit: 4 });
      const notes = notesOf(pages[locale]);

      for (const post of feed) {
        expect(anchorsTo(notes, post.url)).toEqual([
          `<a class="sk-box rb-post" href="${htmlText(post.url)}">`,
        ]);
        const tone = getCategoryTone(post.category ?? '');
        expect(notes).toContain(
          `<span class="sk-tag${tone === undefined ? '' : ` sk-tag--${tone}`}">${htmlText(getCategoryLabel(locale, post.category ?? ''))}</span>`,
        );
      }
    }
  });

  it('includes "all articles" pointing at the blog home of its Locale and the notes at their pages', async () => {
    for (const locale of WITH_NOTES) {
      const feed = await notesFeed({ locale, limit: 4 });
      const others = WITH_NOTES.filter((other) => other !== locale);

      const blogHome = (of: string) =>
        buildUrl(urlScheme, { kind: 'blog-home', locale: of, page: 1 });

      const notes = notesOf(pages[locale]);

      expect(anchorsTo(notes, blogHome(locale))).toHaveLength(1);
      for (const other of others)
        expect(anchorsTo(pages[locale], blogHome(other))).toHaveLength(0);
      for (const post of feed)
        expect(anchorsTo(pages[locale], post.url)).toHaveLength(1);
    }
  });
});

function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
