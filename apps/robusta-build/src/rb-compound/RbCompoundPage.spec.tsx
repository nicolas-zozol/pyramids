import { beforeAll, describe, expect, it } from 'vitest';
import { Footer, Header, MATH_URL } from '../chrome/index.ts';
import {
  pmfMascotSrc,
  pmfMascotSrcSet,
  presentationMascotSrc,
  workingHardMascotSrc,
} from '../design-system/assets.ts';
import { localeRolls } from '../page-data/locale-rolls.ts';
import { pageCounterparts } from '../page-data/page-counterparts.ts';
import { contentUrls } from '../routing/content-urls.ts';
import { LOCALES, urlScheme, type Locale } from '../routing/scheme.ts';
import {
  buildUrl,
  landingPages,
  parseUrl,
  productPages,
} from '../routing/url-scheme/index.ts';
import { getPageCopy, getSeoPyramidsConfig } from '../seopyramids.config.ts';
import { hrefs, htmlText, readableTexts } from '../test-support/markup.ts';
import { renderInRouter } from '../test-support/render-in-router.tsx';
import { RbCompoundPage, rbCompoundHead, rbCompoundUrl } from './index.ts';
import { copyCommands } from './InstallConsole.tsx';

const { contact } = getSeoPyramidsConfig();
const MAILTO = `mailto:${contact.decoyEmail}`;
/** The texts of the chrome that come from no page copy: the brand's marks and wordmark, and the dot of the footer's line. */
const CHROME = ['💪🏗️', '💪', '🏗', 'Robusta Build', '·'];

/** The page of RB Compound as the prerender writes it, the chrome around it. */
async function rbCompoundPage(locale: Locale): Promise<string> {
  const page = { kind: 'product', locale, product: 'rb-compound' } as const;
  const rolls = await localeRolls({ locale });
  return renderInRouter(
    <>
      <Header
        locale={locale}
        counterparts={await pageCounterparts(page)}
        rolls={rolls}
      />
      <RbCompoundPage locale={locale} />
      <Footer locale={locale} rolls={rolls} />
    </>,
    buildUrl(urlScheme, page),
  );
}

function stringsOf(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (typeof value !== 'object' || value === null) return [];
  return Object.values(value).flatMap(stringsOf);
}

/** The texts of a run of words as the markup splits them: one per run, trimmed, the empty ones dropped. */
const runTexts = (runs: string | (string | Record<string, string>)[]) =>
  (typeof runs === 'string'
    ? [runs]
    : runs.map((run) => (typeof run === 'string' ? run : Object.values(run)[0]))
  )
    .map((text) => text.trim())
    .filter(Boolean);

/** The markup from the first `start` to the first `end` after it. */
const between = (html: string, start: string, end: string): string => {
  const from = html.indexOf(start);
  const to = html.indexOf(end, from + start.length);
  return from < 0 || to < 0 ? '' : html.slice(from, to);
};

/** The `<main>` of a page, its parts cut along the canvas boards. */
function boardsOf(page: string) {
  const main = /<main>([\s\S]*)<\/main>/.exec(page)?.[1] ?? '';
  const [agents, questions] = [
    ...main.matchAll(/<section class="rb-wrap">[\s\S]*?<\/section>/g),
  ].map(([section]) => section);
  return {
    main,
    hero: between(main, '<div class="rb-hero">', '<hr class="rb-rule"/>'),
    agents: agents ?? '',
    questions: questions ?? '',
    boss: /<section class="rb-sec">[\s\S]*?<\/section>/.exec(main)?.[0] ?? '',
    pmf:
      /<section class="rb-sec rb-pmf"[\s\S]*?<\/section>/.exec(main)?.[0] ?? '',
    end: main.slice(main.indexOf('<div class="rb-sec rb-sec--ruled">')),
  };
}

/** `texts` as the markup writes them: trimmed, escaped, the empty ones dropped. */
const written = (texts: string[]) =>
  texts
    .map((text) => text.trim())
    .filter(Boolean)
    .map(htmlText);

let pages: Record<Locale, string>;

beforeAll(async () => {
  pages = Object.fromEntries(
    await Promise.all(
      LOCALES.map(async (locale) => [locale, await rbCompoundPage(locale)]),
    ),
  ) as Record<Locale, string>;
});

describe('the URL of the page of RB Compound', () => {
  it('is /rb-compound under the root of every Locale, and parses back to it', () => {
    expect(LOCALES.map(rbCompoundUrl)).toEqual([
      '/rb-compound',
      '/fr/rb-compound',
      '/es/rb-compound',
    ]);
    for (const locale of LOCALES)
      expect(parseUrl(urlScheme, rbCompoundUrl(locale))).toEqual({
        kind: 'product',
        locale,
        product: 'rb-compound',
      });
  });

  it('is declared indexable, canonical to itself, the two other Locales as versions', () => {
    for (const locale of LOCALES) {
      const head = rbCompoundHead(locale);
      const { title, description } = getPageCopy(locale).rbCompound.head;
      const links = head.links ?? [];

      expect(head.meta).toContainEqual({ title });
      expect(head.meta).toContainEqual({
        name: 'description',
        content: description,
      });
      expect(head.meta).toContainEqual({
        name: 'robots',
        content: 'noindex, nofollow',
      });
      expect(
        links
          .filter((link) => link.rel === 'alternate')
          .map((link) => link.hrefLang),
      ).toEqual(
        expect.arrayContaining(LOCALES.filter((other) => other !== locale)),
      );
    }
  });
});

describe('RbCompoundPage', () => {
  it('is one <main> of the canvas boards in the canvas order: the hero, the agents, their open questions, boss, pmf, the two ways to use it, the price', () => {
    for (const locale of LOCALES) {
      const { main } = boardsOf(pages[locale]);
      const order = [
        'class="rb-hero"',
        'class="sk-flow rb-flow rb-flow--mascot rb-flow--forks"',
        'class="rb-pair"',
        'class="sk-box rb-chart"',
        'id="pmf"',
        'class="rb-plans"',
        'class="rb-price"',
      ].map((marker) => main.indexOf(marker));

      expect(
        order.every((index) => index >= 0),
        locale,
      ).toBe(true);
      expect(
        [...order].sort((a, b) => a - b),
        locale,
      ).toEqual(order);
    }
  });

  it('wraps each board in the canvas’s named container, and draws no inline style', () => {
    for (const locale of LOCALES) {
      const { main } = boardsOf(pages[locale]);

      expect(
        [...main.matchAll(/class="(rb-sec[^"]*)"/g)].map(([, list]) => list),
        locale,
      ).toEqual(['rb-sec', 'rb-sec', 'rb-sec rb-pmf', 'rb-sec rb-sec--ruled']);
      expect(main, locale).not.toContain('style=');
    }
  });

  it('carries distinct ids, and no form and no field', () => {
    for (const page of Object.values(pages)) {
      const ids = [...page.matchAll(/\sid="([^"]*)"/g)].map(([, id]) => id);

      expect(ids.filter((id) => id === 'pmf')).toHaveLength(1);
      expect(new Set(ids).size).toBe(ids.length);
      expect(page).not.toMatch(/<form|<input|<textarea|<select/);
    }
  });
});

describe('the hero of the page of RB Compound', () => {
  it('presents RB Compound in the one heading, its name under its marker then its tagline, then its install commands, and no link, no Nicolas and no image', () => {
    for (const locale of LOCALES) {
      const { hero, head } = getPageCopy(locale).rbCompound;
      const { hero: top } = boardsOf(pages[locale]);
      const cascade = top.slice(top.indexOf('<ol class="rb-cascade"'));

      expect(
        readableTexts(top.slice(0, top.indexOf('<ol class="rb-cascade"'))),
      ).toEqual(
        written([
          hero.title,
          hero.tagline,
          ...hero.body.flatMap(runTexts),
          ...hero.install.commands,
          hero.install.label,
          hero.install.copyLabel,
          hero.install.copyLabel,
        ]),
      );
      expect(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(pages[locale])?.[1]).toBe(
        `<span class="rb-hero-marker">RB Compound</span> <span class="rb-hero-tagline">${htmlText(hero.tagline)}</span>`,
      );
      expect(hero.title).toBe('RB Compound');
      expect(hrefs(top)).toEqual([]);
      expect(readableTexts(top).join(' ')).not.toMatch(
        /Nicolas|Niktux|I’m|je suis|soy/i,
      );
      expect(top).not.toContain('<img');
      expect(head.description).not.toMatch(/open source/i);
      expect(cascade).toContain(`aria-label="${htmlText(hero.cascadeLabel)}"`);
    }
  });

  it('lays the documents of the agents down the hero, the reader’s approval before the code', () => {
    for (const locale of LOCALES) {
      const { hero, agents } = getPageCopy(locale).rbCompound;
      const { hero: top } = boardsOf(pages[locale]);
      const [epic, stories, questions, design, docs] = hero.documents;
      const names = agents.steps.map((step) => step.label);

      expect(
        readableTexts(top.slice(top.indexOf('<ol class="rb-cascade"'))),
        locale,
      ).toEqual(
        written([
          '1',
          epic,
          names[0],
          '2',
          stories,
          names[1],
          '3',
          questions,
          names[2],
          '4',
          design,
          names[3],
          hero.gate.label,
          hero.gate.say,
          hero.codeCommand,
          names[4],
          '6',
          docs,
          names[5],
          hero.cascadeLabel,
        ]),
      );
    }
  });
});

describe('the install commands of the hero of the page of RB Compound', () => {
  it('sit under the paragraphs, one line each, under the name of their list', () => {
    for (const locale of LOCALES) {
      const { install } = getPageCopy(locale).rbCompound.hero;
      const { hero: top } = boardsOf(pages[locale]);
      const block = between(
        top,
        '<div class="sk-console sk-console--compact sk-console--copy rb-hero-cmd">',
        '<ol class="rb-cascade"',
      );

      expect(top.indexOf('rb-hero-body'), locale).toBeLessThan(
        top.indexOf('rb-hero-cmd'),
      );
      expect(block, locale).toContain(
        `<ol class="sk-console-lines" aria-label="${htmlText(install.label)}">`,
      );
      expect(
        [
          ...block.matchAll(
            /<li class="sk-console-line"><code class="sk-console-cmd">([^<]*)<\/code><\/li>/g,
          ),
        ].map(([, command]) => command),
        locale,
      ).toEqual(written(install.commands));
    }
  });

  it('are the two commands that add the marketplace of RB Compound, then install rbc, the same in every Locale', () => {
    for (const locale of LOCALES)
      expect(getPageCopy(locale).rbCompound.hero.install.commands).toEqual([
        '/plugin marketplace add robusta-build/rb-compound',
        '/plugin install rbc@robusta-build',
      ]);
  });

  it('write the copy button hidden, named in the Locale, and an empty status line, until the script runs', () => {
    for (const locale of LOCALES) {
      const { install } = getPageCopy(locale).rbCompound.hero;
      const { hero: top } = boardsOf(pages[locale]);
      const button = /<button\b[^>]*>/.exec(top)?.[0] ?? '';

      expect(button, locale).toMatch(/\sclass="sk-console-copy"/);
      expect(button, locale).toMatch(/\stype="button"/);
      expect(button, locale).toMatch(/\shidden=""/);
      expect(button, locale).toContain(
        `aria-label="${htmlText(install.copyLabel)}"`,
      );
      expect(button, locale).toContain(
        `title="${htmlText(install.copyLabel)}"`,
      );
      expect(top, locale).toContain(
        '<span class="sk-copy" aria-hidden="true"></span><span class="sk-check" aria-hidden="true"></span></button><span class="rb-sr" role="status"></span>',
      );
    }
  });
});

describe('copyCommands', () => {
  const commands = ['/plugin marketplace add a/b', '/plugin install c@d'];

  it('puts the commands on the clipboard, one per line, without prompts', async () => {
    const pasted: string[] = [];
    const clipboard = {
      writeText: async (text: string) => {
        pasted.push(text);
      },
    };

    expect(await copyCommands(commands, clipboard)).toBe(true);
    expect(pasted).toEqual([
      '/plugin marketplace add a/b\n/plugin install c@d',
    ]);
  });

  it('reports a failure when the browser has no clipboard or refuses it', async () => {
    const refusing = {
      writeText: () => Promise.reject(new Error('NotAllowedError')),
    };

    expect(await copyCommands(commands, undefined)).toBe(false);
    expect(await copyCommands(commands, refusing)).toBe(false);
  });
});

describe('the agents and their open questions', () => {
  it('take every text of the agents from the page copy of their Locale, in the order of the row and its fork, then the example epic and the license', () => {
    for (const locale of LOCALES) {
      const { agents, code } = getPageCopy(locale).rbCompound;
      const [epicman, storyman, bsman, designman, tddman, docman] =
        agents.steps;

      expect(readableTexts(boardsOf(pages[locale]).agents), locale).toEqual(
        written([
          agents.eyebrow,
          agents.title,
          agents.intro,
          String(epicman.n),
          epicman.label,
          epicman.sub,
          String(storyman.n),
          storyman.label,
          storyman.sub,
          agents.exchange.lead,
          agents.exchange.label,
          String(bsman.n),
          bsman.label,
          bsman.sub,
          String(designman.n),
          designman.label,
          designman.sub,
          agents.handoff.label,
          agents.handoff.rest,
          tddman.label,
          tddman.sub,
          String(docman.n),
          docman.label,
          docman.sub,
          ...agents.out,
          ...runTexts(agents.say),
          agents.example.title,
          ...agents.example.lines.flatMap((line) => [
            line.agent,
            ...runTexts(line.command),
            line.note,
          ]),
          agents.caveat,
          agents.codeLead,
          code.label,
          agents.mascotAlt,
        ]),
      );
    }
  });

  it('give tddman the mascot at its laptop in the place of its number, and lead to the code on GitHub, its mark behind the license', () => {
    for (const locale of LOCALES) {
      const { agents, code } = getPageCopy(locale).rbCompound;
      const section = boardsOf(pages[locale]).agents;

      expect(section).toContain(
        '<p class="sk-callout rb-offer-github"><span class="sk-github" aria-hidden="true"></span>',
      );

      expect(section).toContain(
        `src="${htmlText(workingHardMascotSrc)}" width="720" height="720" loading="lazy" decoding="async" alt="${htmlText(agents.mascotAlt)}"`,
      );
      expect(hrefs(section)).toEqual([code.href]);
    }
  });

  it('show the two open questions as their file writes them, rloq between the rationale and the resolution, then RLOQ', () => {
    for (const locale of LOCALES) {
      const { openQuestions: oq } = getPageCopy(locale).rbCompound;

      expect(readableTexts(boardsOf(pages[locale]).questions), locale).toEqual(
        written([
          oq.eyebrow,
          oq.title,
          oq.intro,
          oq.between,
          ...oq.entries.flatMap((entry) => [
            entry.tag,
            entry.name,
            entry.say,
            entry.key,
            entry.question,
            oq.labels.proposition,
            entry.proposition,
            oq.labels.rationale,
            entry.rationale,
            oq.labels.rloq,
            String(entry.rloq),
            oq.labels.resolution,
            entry.resolution,
          ]),
          oq.legend,
          oq.stop.sign,
          oq.stop.name,
          ...runTexts(oq.stop.say),
        ]),
      );
    }
  });
});

describe('the boss board of the page of RB Compound', () => {
  it('takes every text of boss from the page copy of its Locale: the steps, then each run, its stop and its dots', () => {
    for (const locale of LOCALES) {
      const { boss } = getPageCopy(locale).rbCompound;
      const numbers = boss.steps.map((step) => String(step.n));

      expect(readableTexts(boardsOf(pages[locale]).boss), locale).toEqual(
        written([
          boss.eyebrow,
          boss.title,
          boss.intro,
          boss.conductor,
          boss.say,
          ...boss.steps.flatMap((step) => [
            String(step.n),
            step.label,
            step.sub,
          ]),
          ...boss.runs.flatMap((run) => [
            run.name,
            ...runTexts(run.say),
            run.sign ?? '',
            ...numbers,
          ]),
          boss.example.lead,
          boss.example.struck ?? '',
          boss.example.rest ?? '',
          ...boss.example.lines.flatMap((line) => [
            line.agent,
            ...runTexts(line.command),
            line.note,
          ]),
          boss.caveat,
          boss.actionLabel,
          ...boss.runs.map((run) => run.label),
        ]),
      );
    }
  });

  it('runs the dots each run reaches, and stops on a check, the flag, then a question', () => {
    for (const locale of LOCALES) {
      const { boss } = getPageCopy(locale).rbCompound;
      const runs = [
        ...boardsOf(pages[locale]).boss.matchAll(
          /<div class="rb-run rb-run--(\d)"[\s\S]*?<\/div>/g,
        ),
      ];

      expect(runs.map(([, reach]) => Number(reach))).toEqual(
        boss.runs.map((run) => run.reach),
      );
      runs.forEach(([run], i) =>
        expect(run.match(/rb-run-dot is-run/g)).toHaveLength(
          boss.runs[i]?.reach ?? 0,
        ),
      );
      expect(
        runs.map(([run]) => /sk-mark--ok|sk-flag|sk-mark--you/.exec(run)?.[0]),
      ).toEqual(['sk-mark--ok', 'sk-flag', 'sk-mark--you']);
    }
  });

  it('says boss ships free with RB Compound, and leads to its code on GitHub', () => {
    for (const locale of LOCALES) {
      const { code } = getPageCopy(locale).rbCompound;
      const boss = boardsOf(pages[locale]).boss;

      expect(boss, locale).not.toMatch(/accompan|acompa|paid|payant|de pago/i);
      expect(hrefs(boss), locale).toEqual([code.href]);
    }
  });
});

describe('the images of the page of RB Compound', () => {
  it('serve the pmf mascot in two sizes and load it, with the mascot of the agents, lazily and without preload', () => {
    for (const locale of LOCALES) {
      const page = pages[locale];
      const { pmf } = getPageCopy(locale).rbCompound;

      expect(pmfMascotSrcSet).toMatch(/^\S+ 560w, \S+ 720w$/);
      expect(pmfMascotSrcSet.split(', ')[1]).toBe(`${pmfMascotSrc} 720w`);
      expect(boardsOf(page).pmf, locale).toContain(
        `<img class="rb-pmf-tux" src="${htmlText(pmfMascotSrc)}" srcSet="${htmlText(pmfMascotSrcSet)}" sizes="(min-width: 1024px) 24rem, 17rem" width="720" height="720" loading="lazy" decoding="async" alt="${htmlText(pmf.mascotAlt)}"/>`,
      );
      for (const src of [pmfMascotSrc, workingHardMascotSrc]) {
        expect(page, locale).not.toMatch(
          new RegExp(`<link rel="preload" as="image" href="${htmlText(src)}"`),
        );
      }
      expect(page, locale).not.toMatch(/fetchpriority/i);
    }
  });
});

describe('the pmf band of the page of RB Compound', () => {
  it('takes every text from the page copy of its Locale, the struck steps named for readers, and Niktux with his revolver', () => {
    for (const locale of LOCALES) {
      const { pmf } = getPageCopy(locale).rbCompound;
      const band = boardsOf(pages[locale]).pmf;

      expect(readableTexts(band), locale).toEqual(
        written([
          pmf.pre,
          pmf.title,
          pmf.go,
          pmf.eyebrow,
          ...runTexts(pmf.lede),
          ...pmf.lines.flatMap((line) => [
            line.agent,
            line.command ?? '',
            ...runTexts(line.note),
          ]),
          ...pmf.facts,
          pmf.lane.tab,
          ...pmf.lane.steps.flatMap((step) =>
            step.kept
              ? [String(step.n), step.name, step.who ?? '']
              : [String(step.n), pmf.lane.skipped, step.name],
          ),
          pmf.lane.again,
          pmf.credit.lead,
          pmf.credit.label,
          pmf.mascotAlt,
          pmf.lane.label,
        ]),
      );
      expect(band, locale).toContain(`src="${htmlText(pmfMascotSrc)}"`);
    }
  });

  it('leaves the reader responsible for the work: no promise', () => {
    expect(getPageCopy('en').rbCompound.pmf.facts).toContain(
      'no promise. at the end, you’re still responsible for the work.',
    );
  });
});

describe('the two ways to use RB Compound and its price', () => {
  it('take every text from the page copy of their Locale: the two plans, then the commercial license on its tag', () => {
    for (const locale of LOCALES) {
      const { plans, price } = getPageCopy(locale).rbCompound;

      expect(readableTexts(boardsOf(pages[locale]).end), locale).toEqual(
        written([
          plans.eyebrow,
          plans.title,
          plans.byAgent.name,
          plans.byAgent.price,
          ...plans.byAgent.ticks,
          plans.byAgent.note,
          plans.byAgent.codeLabel,
          plans.withBoss.name,
          plans.withBoss.price,
          ...plans.withBoss.ticks,
          price.eyebrow,
          price.title,
          ...price.ticks.flatMap(runTexts),
          price.tag.name,
          price.tag.amount,
          price.tag.chip,
          price.tag.note,
          price.tag.fine,
        ]),
      );
    }
  });

  it('carry no buy button and no bracketed placeholder until the payment link and the VAT line exist, and lead to the code on GitHub alone', () => {
    for (const locale of LOCALES) {
      const { code } = getPageCopy(locale).rbCompound;
      const { end } = boardsOf(pages[locale]);

      expect(hrefs(end), locale).toEqual([code.href]);
      expect(pages[locale], locale).not.toMatch(/\[[A-Z][A-Z :,]*\]|#buy/);
    }
  });
});

describe('the words of the page of RB Compound', () => {
  it('reach a reader with no text the site does not supply, header, footer and alt texts included', () => {
    for (const locale of LOCALES) {
      const copy = getPageCopy(locale);
      const supplied = new Set(
        [
          ...stringsOf(copy),
          ...LOCALES.filter((other) => other !== locale).map(
            (other) => getPageCopy(other).localeName,
          ),
          contact.decoyEmail,
          ...['1', '2', '3', '4', '5', '6', 'true', 'false'],
          ...CHROME,
        ].map((text) => htmlText(text.trim())),
      );

      expect(
        readableTexts(pages[locale]).filter((text) => !supplied.has(text)),
        locale,
      ).toEqual([]);
    }
  });
});

describe('the links of the page of RB Compound', () => {
  it('show the decoy address, never the real one: the browser reveals it after a delay', () => {
    for (const page of Object.values(pages)) {
      expect(page).toContain(contact.decoyEmail);
      expect(page).not.toContain(contact.email);
    }
  });

  it('are the email, the code on GitHub, the PMF Manifesto, an anchor of the landing or a path buildUrl produces', async () => {
    const built = new Set(
      [
        ...landingPages(urlScheme),
        ...productPages(urlScheme),
        ...(await contentUrls()),
      ].map((url) => buildUrl(urlScheme, url)),
    );

    for (const locale of LOCALES) {
      const { code, pmf } = getPageCopy(locale).rbCompound;
      const landing = buildUrl(urlScheme, { kind: 'landing', locale });
      const allowed = [
        MAILTO,
        code.href,
        pmf.credit.href,
        `${landing}#rooftop`,
        `${landing}#masala`,
        MATH_URL,
        ...built,
      ];

      for (const href of hrefs(pages[locale]))
        expect(allowed, locale).toContain(href);
    }
  });

  it('show the mascot of tddman and the one of pmf, and not the one that presents Nicolas', () => {
    for (const page of Object.values(pages)) {
      expect(page).toContain(`src="${htmlText(workingHardMascotSrc)}"`);
      expect(page).toContain(`src="${htmlText(pmfMascotSrc)}"`);
      expect(page).not.toContain(`src="${htmlText(presentationMascotSrc)}"`);
    }
  });

  it('lead to the same page in the two other Locales from the header', () => {
    for (const locale of LOCALES) {
      const header = /<header[\s\S]*?<\/header>/.exec(pages[locale])?.[0] ?? '';
      for (const other of LOCALES.filter((o) => o !== locale))
        expect(hrefs(header), locale).toContain(rbCompoundUrl(other));
    }
  });
});
