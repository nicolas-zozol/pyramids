import type { TextRun } from '@robusta/pyramids-design-system';
import { beforeAll, describe, expect, it } from 'vitest';
import { Footer, Header } from '../chrome/index.ts';
import {
  ctaMascotSrc,
  pmfMascotSrc,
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

const { contact } = getSeoPyramidsConfig();
const MAILTO = `mailto:${contact.decoyEmail}`;
const BRAND = ['💪', '🏗', 'Robusta Build'];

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
const runTexts = (runs: string | TextRun[]): string[] =>
  (typeof runs === 'string'
    ? [runs]
    : runs.map((run) => (typeof run === 'string' ? run : Object.values(run)[0]))
  )
    .map((text) => text.trim())
    .filter(Boolean);

const sectionOf = (html: string, marker: string): string =>
  new RegExp(`<section[^>]*${marker}[\\s\\S]*?</section>`).exec(html)?.[0] ??
  '';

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
  it('is one <main> of ProductHero, the agents, their open questions, boss, pmf, PrinciplesList and CTA, in this order', () => {
    for (const locale of LOCALES) {
      const main = /<main>([\s\S]*)<\/main>/.exec(pages[locale])?.[1] ?? '';
      const order = [
        'class="sk-product-hero"',
        'id="agents"',
        'id="open-questions"',
        'id="boss"',
        'id="pmf"',
        'class="sk-principles-list"',
        'class="sk-cta"',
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

  it('carries distinct ids, agents and boss once each', () => {
    for (const page of Object.values(pages)) {
      const ids = [...page.matchAll(/\sid="([^"]*)"/g)].map(([, id]) => id);

      expect(ids.filter((id) => id === 'agents')).toHaveLength(1);
      expect(ids.filter((id) => id === 'boss')).toHaveLength(1);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('carries no form and no field', () => {
    for (const page of Object.values(pages))
      expect(page).not.toMatch(/<form|<input|<textarea|<select/);
  });
});

describe('the two diagrams of the page', () => {
  it('take every text of the agents from the page copy of their Locale, in the order of the row and its fork', () => {
    for (const locale of LOCALES) {
      const { agents } = getPageCopy(locale).rbCompound;
      const written = [agents.eyebrow, agents.title, agents.intro ?? ''];
      agents.steps.forEach((step, i) => {
        if (step.side) return;
        const next = agents.steps[i + 1];
        const side = next?.side ? next : undefined;
        if (step.label !== 'tddman') written.push(String(step.n));
        written.push(step.label, step.sub);
        if (side)
          written.push(
            side.exchange ?? '',
            String(side.n),
            side.label,
            side.sub,
          );
        if (step.out) written.push(step.out);
        written.push((side ?? step).handoff ?? '');
      });
      written.push(...runTexts(agents.say ?? []));
      written.push(agents.example?.title ?? '');
      for (const line of agents.example?.lines ?? [])
        written.push(line.agent, ...runTexts(line.command), line.note);
      written.push(
        agents.caveat,
        agents.caveatLink?.lead ?? '',
        agents.caveatLink?.label ?? '',
        agents.mascotAlt ?? '',
      );

      expect(
        readableTexts(sectionOf(pages[locale], 'id="agents"')),
        locale,
      ).toEqual(written.filter(Boolean).map(htmlText));
    }
  });

  it('give tddman the mascot at its laptop in the place of its number', () => {
    for (const locale of LOCALES) {
      const agents = sectionOf(pages[locale], 'id="agents"');
      expect(agents).toContain(
        `src="${htmlText(workingHardMascotSrc)}" alt="${htmlText(getPageCopy(locale).rbCompound.agents.mascotAlt ?? '')}"`,
      );
    }
  });

  it('take every text of boss from the page copy of their Locale: the steps, then each run, its stop and its dots', () => {
    for (const locale of LOCALES) {
      const { boss } = getPageCopy(locale).rbCompound;
      const numbers = boss.steps.map((step) => String(step.n));
      const written = [
        boss.eyebrow,
        boss.title,
        boss.intro,
        boss.conductor,
        boss.say,
        ...boss.steps.flatMap((step) => [String(step.n), step.label, step.sub]),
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
      ];

      expect(
        readableTexts(sectionOf(pages[locale], 'id="boss"')),
        locale,
      ).toEqual(written.filter(Boolean).map(htmlText));
    }
  });

  it('say boss ships free with RB Compound, and lead to its code on GitHub with the mark of GitHub', () => {
    for (const locale of LOCALES) {
      const boss = sectionOf(pages[locale], 'id="boss"');
      expect(boss, locale).not.toMatch(/accompan|acompa|paid|payant|de pago/i);
      expect(hrefs(boss), locale).toEqual([
        'https://github.com/robusta-build/rb-compound',
      ]);
      expect(boss, locale).toContain('class="sk-github"');
    }
  });

  it('carry no mascot', () => {
    for (const page of Object.values(pages))
      expect(page).not.toContain('sk-flow-diagram__mascot');
  });

  it('open the link to the code of RB Compound in a new tab', () => {
    for (const page of Object.values(pages))
      expect(page).toContain(
        '<a class="sk-flow-diagram__caveat-link" href="https://github.com/robusta-build/rb-compound" target="_blank" rel="noopener noreferrer">',
      );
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
          ...[copy.rbCompound.agents, copy.rbCompound.boss].flatMap((flow) =>
            flow.steps.map((step) => String(step.n)),
          ),
          ...BRAND,
        ].map((text) => htmlText(text.trim())),
      );

      expect(
        readableTexts(pages[locale]).filter((text) => !supplied.has(text)),
        locale,
      ).toEqual([]);
    }
  });

  it('present RB Compound in the hero, its title in the one heading, and neither Nicolas nor "open source"', () => {
    for (const locale of LOCALES) {
      const { hero, head } = getPageCopy(locale).rbCompound;
      const top =
        /<section[^>]*class="sk-product-hero"[\s\S]*?<\/section>/.exec(
          pages[locale],
        )?.[0] ?? '';

      expect(top).toContain(`>${htmlText(hero.kicker)}<`);
      expect(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(pages[locale])?.[1]).toBe(
        htmlText(hero.title),
      );
      expect(hero.title).toMatch(/^RB Compound\b/);
      expect(readableTexts(top).join(' ')).not.toMatch(
        /Nicolas|Niktux|I’m|je suis|soy/i,
      );
      expect(top).not.toContain('<img');
      expect(head.description).not.toMatch(/open source/i);
    }
  });

  it('lay the documents of the agents down the hero, the reader’s approval before the code', () => {
    for (const locale of LOCALES) {
      const { hero, agents } = getPageCopy(locale).rbCompound;
      const top =
        /<section[^>]*class="sk-product-hero"[\s\S]*?<\/section>/.exec(
          pages[locale],
        )?.[0] ?? '';
      const [epic, stories, questions, design, docs] = hero.documents;
      const names = agents.steps.map((step) => step.label);

      expect(
        readableTexts(
          top.slice(top.indexOf('<ol class="sk-product-hero__cascade"')),
        ),
        locale,
      ).toEqual(
        [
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
        ].map(htmlText),
      );
    }
  });
});

describe('the pmf band of the page of RB Compound', () => {
  it('takes every text from the page copy of its Locale, the struck steps named for readers, and Niktux with his revolver', () => {
    for (const locale of LOCALES) {
      const { pmf } = getPageCopy(locale).rbCompound;
      const band = sectionOf(pages[locale], 'id="pmf"');
      const written = [
        pmf.pre,
        pmf.title,
        pmf.go,
        pmf.eyebrow,
        ...runTexts(pmf.lede),
        ...pmf.lines.flatMap((line) => [
          line.agent,
          line.command,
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
      ];

      expect(readableTexts(band), locale).toEqual(
        written.filter(Boolean).map((text) => htmlText(text.trim())),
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

describe('the links of the page of RB Compound', () => {
  it('show the decoy address, never the real one: the browser reveals it after a delay', () => {
    for (const page of Object.values(pages)) {
      expect(page).toContain(contact.decoyEmail);
      expect(page).not.toContain(contact.email);
    }
  });

  it('are the email, the LinkedIn profile, the code on GitHub, an anchor of the landing or a path buildUrl produces', async () => {
    const built = new Set(
      [
        ...landingPages(urlScheme),
        ...productPages(urlScheme),
        ...(await contentUrls()),
      ].map((url) => buildUrl(urlScheme, url)),
    );

    for (const locale of LOCALES) {
      const { agents, pmf } = getPageCopy(locale).rbCompound;
      const landing = buildUrl(urlScheme, { kind: 'landing', locale });
      const allowed = [
        MAILTO,
        contact.linkedIn,
        agents.caveatLink?.href ?? '',
        pmf.credit.href,
        `${landing}#rooftop`,
        `${landing}#masala`,
        `${rbCompoundUrl(locale)}#agents`,
        ...built,
      ];

      for (const href of hrefs(pages[locale]))
        expect(allowed, locale).toContain(href);
    }
  });

  it('show the mascot of the closing block, and not the one that presents Nicolas', () => {
    for (const page of Object.values(pages)) {
      expect(page).toContain(`src="${htmlText(ctaMascotSrc)}"`);
      expect(page).not.toContain(`src="${htmlText(presentationMascotSrc)}"`);
    }
  });

  it('lead from the hero to the code on GitHub, then down to the agents', () => {
    for (const locale of LOCALES) {
      const top =
        /<section[^>]*class="sk-product-hero"[\s\S]*?<\/section>/.exec(
          pages[locale],
        )?.[0] ?? '';

      expect(hrefs(top)).toEqual([
        'https://github.com/robusta-build/rb-compound',
        `${rbCompoundUrl(locale)}#agents`,
      ]);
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
