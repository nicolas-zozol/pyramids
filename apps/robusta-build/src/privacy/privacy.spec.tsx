import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCALES } from '../routing/scheme.ts';
import { getPageCopy } from '../seopyramids.config.ts';
import { designSystemClassNames } from '../test-support/design-system-css.ts';
import {
  anchorsTo,
  classNames,
  hrefs,
  htmlText,
} from '../test-support/markup.ts';
import { renderInRouter } from '../test-support/render-in-router.tsx';
import {
  LeavePage,
  LeaveView,
  PrivacyPage,
  leaveHead,
  leaveUrl,
  privacyHead,
  privacyUrl,
  type LeaveState,
} from './index.ts';

const PRIVACY = {
  en: '/privacy',
  fr: '/fr/privacy',
  es: '/es/privacy',
} as const;
const LEAVE = { en: '/leave', fr: '/fr/leave', es: '/es/leave' } as const;

const tagsOf = (html: string, name: string) =>
  [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map(([tag]) => tag);

const viewIn = (
  locale: (typeof LOCALES)[number],
  state: LeaveState,
  hydrated = true,
) =>
  renderInRouter(
    <LeaveView
      locale={locale}
      state={state}
      hydrated={hydrated}
      onSubmit={() => undefined}
      onInput={() => undefined}
    />,
  );

// R-LEAVELIST-27
describe('privacyUrl and leaveUrl', () => {
  it.each(LOCALES)(
    'build the paths of the popup link and of the leave page in %s',
    (locale) => {
      expect(privacyUrl(locale)).toBe(PRIVACY[locale]);
      expect(leaveUrl(locale)).toBe(LEAVE[locale]);
    },
  );
});

// R-LEAVELIST-24, R-LEAVELIST-28
describe('privacyHead and leaveHead', () => {
  const metaOf = (head: ReturnType<typeof privacyHead>) =>
    Object.fromEntries(
      head.meta.flatMap((entry) =>
        'name' in entry && entry.name !== undefined
          ? [[entry.name, entry.content]]
          : 'title' in entry
            ? [['title', entry.title]]
            : [],
      ),
    );

  it.each(LOCALES)(
    'declares the privacy page indexable, with the two other Locales as versions, in %s',
    (locale) => {
      const head = privacyHead(locale);
      const { title, description } = getPageCopy(locale).privacy.head;

      expect(metaOf(head)).toMatchObject({ title, description });
      expect(head.links).toContainEqual({
        rel: 'canonical',
        href: `https://www.robusta.build${PRIVACY[locale]}`,
      });
      const alternates = head.links.filter((link) => link.rel === 'alternate');
      expect(alternates.map((link) => link.hrefLang)).toEqual([
        ...LOCALES,
        'x-default',
      ]);
    },
  );

  it.each(LOCALES)(
    'declares the leave page by its title and description alone, in %s',
    (locale) => {
      const head = leaveHead(locale);
      const { title, description } = getPageCopy(locale).leave.head;

      expect(head.meta).toEqual([
        { title },
        { name: 'description', content: description },
      ]);
      expect(head.links).toEqual([]);
      expect(head.scripts).toEqual([]);
    },
  );
});

// R-LEAVELIST-26, AC-LEAVELIST-5
describe('PrivacyPage', () => {
  const pageOf = (locale: (typeof LOCALES)[number]) =>
    renderInRouter(<PrivacyPage locale={locale} />);

  it.each(LOCALES)(
    'is one .sk-article with its h1 and lede, in %s',
    async (locale) => {
      const html = await pageOf(locale);
      const copy = getPageCopy(locale).privacy;

      expect(html).toMatch(
        /<main><article class="sk-article" lang="[a-z]{2}">/,
      );
      expect(html).toContain(`lang="${locale}"`);
      expect(tagsOf(html, 'h1')).toHaveLength(1);
      expect(html).toContain(`>${htmlText(copy.title)}</h1>`);
      expect(html).toMatch(/class="sk-article-lede"/);
    },
  );

  it.each(LOCALES)(
    'lists the three stored categories with their durations, then the logs line, in order, in %s',
    async (locale) => {
      const html = await pageOf(locale);
      const { stored, logs, why, anyone, contact } =
        getPageCopy(locale).privacy;

      expect(html.match(/<li>/g)).toHaveLength(3);
      const positions = [...stored, logs, why, anyone, contact].map((text) =>
        html.indexOf(htmlText(text)),
      );
      for (const position of positions) {
        expect(position).toBeGreaterThan(-1);
      }
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
    },
  );

  // R-HELLOVISITS-101, AC-HELLOVISITS-10
  const DURATIONS = {
    en: ['6 months', '30 minutes'],
    fr: ['6 mois', '30 minutes'],
    es: ['6 meses', '30 minutos'],
  } as const;

  it.each(LOCALES)(
    'has one paragraph on rb_visits, rb_seen and their duration right after the logs line, in %s',
    async (locale) => {
      const html = await pageOf(locale);
      const { logs, cookies, whyTitle } = getPageCopy(locale).privacy;

      expect(cookies).toContain('rb_visits');
      expect(cookies).toContain('rb_seen');
      for (const duration of DURATIONS[locale]) {
        expect(cookies).toContain(duration);
      }
      expect(html).toContain(
        `<p>${htmlText(logs)}</p><p>${htmlText(cookies)}</p><h2>${htmlText(whyTitle)}</h2>`,
      );
    },
  );

  it.each(LOCALES)(
    'links to the leave page of its Locale and to a mailto, with no class beyond the design system, in %s',
    async (locale) => {
      const html = await pageOf(locale);
      const copy = getPageCopy(locale).privacy;

      expect(anchorsTo(html, LEAVE[locale])).toHaveLength(1);
      expect(html).toContain(`>${htmlText(copy.leaveLink)}</a>`);
      expect(hrefs(html).filter((href) => href.startsWith('mailto:'))).toEqual([
        'mailto:fake@robusta.fake',
      ]);
      const known = await designSystemClassNames();
      expect(classNames(html).filter((name) => !known.has(name))).toEqual([]);
    },
  );

  it.each(LOCALES)(
    'names Robusta Build and no person, in %s',
    async (locale) => {
      const html = await pageOf(locale);

      expect(html).toContain('Robusta Build');
      expect(html).not.toMatch(/Nicolas|Zozol/);
    },
  );
});

// R-LEAVELIST-25, AC-LEAVELIST-3
describe('LeaveView', () => {
  it.each(LOCALES)(
    'is an .sk-article with a form without action, disabled before hydration, in %s',
    async (locale) => {
      const html = await viewIn(locale, 'idle', false);
      const copy = getPageCopy(locale).leave;

      expect(html).toMatch(
        /<main><article class="sk-article" lang="[a-z]{2}">/,
      );
      expect(tagsOf(html, 'h1')).toHaveLength(1);
      expect(html).toContain(`>${htmlText(copy.title)}</h1>`);
      for (const text of [
        copy.say,
        copy.label,
        copy.button,
        copy.addressError,
      ]) {
        expect(html, text).toContain(htmlText(text));
      }
      const [form] = tagsOf(html, 'form');
      expect(form).toMatch(/noValidate|novalidate/i);
      expect(form).not.toMatch(/\saction=|\smethod=/);
      expect(tagsOf(html, 'button')[0]).toMatch(/\sdisabled(=|\s|>)/);
      const email =
        tagsOf(html, 'input').find((tag) => /name="email"/.test(tag)) ?? '';
      expect(email).toMatch(/type="email"/);
      expect(email).toMatch(/\srequired/i);
      expect(email).toMatch(/autoComplete="email"|autocomplete="email"/i);
      expect(html).not.toContain('is-invalid');
      expect(html).not.toContain('role="status"');
    },
  );

  it('enables the button once hydrated, and disables it again while sending', async () => {
    const idle = await viewIn('en', 'idle');
    const sending = await viewIn('en', 'sending');

    expect(tagsOf(idle, 'button')[0]).not.toMatch(/\sdisabled(=|\s|>)/);
    expect(tagsOf(sending, 'button')[0]).toMatch(/\sdisabled(=|\s|>)/);
  });

  it.each(LOCALES)(
    'marks the field invalid, and links the error, on a wrong address, in %s',
    async (locale) => {
      const html = await viewIn(locale, 'wrong-address');

      expect(tagsOf(html, 'form')[0]).toMatch(/class="sk-field is-invalid"/);
      expect(
        tagsOf(html, 'input').find((tag) => /name="email"/.test(tag)),
      ).toMatch(/aria-invalid="true"/);
    },
  );

  it.each(LOCALES)(
    'adds the retry line in its own invalid field when the list failed, in %s',
    async (locale) => {
      const html = await viewIn(locale, 'failed');
      const { retry } = getPageCopy(locale).leave;

      expect(html).toMatch(
        /<div class="sk-field is-invalid"><p class="sk-field-error" role="status">/,
      );
      expect(html).toContain(htmlText(retry));
      expect(tagsOf(html, 'form')[0]).not.toMatch(/is-invalid/);
    },
  );

  it.each(LOCALES)(
    'replaces the form by the one confirmation, focusable, whatever the address, in %s',
    async (locale) => {
      const html = await viewIn(locale, 'left');
      const { done } = getPageCopy(locale).leave;

      expect(tagsOf(html, 'form')).toEqual([]);
      expect(html).toMatch(/<p role="status" tabindex="-1">/i);
      expect(html).toContain(`>${htmlText(done)}</p>`);
    },
  );

  it('uses class names of the design system and of the canvas stylesheet only', async () => {
    const known = await designSystemClassNames();

    for (const state of ['idle', 'wrong-address', 'failed', 'left'] as const) {
      const names = classNames(await viewIn('en', state));
      expect(
        names.filter((name) => !known.has(name)),
        state,
      ).toEqual([]);
    }
  });
});

describe('LeavePage', () => {
  it.each(LOCALES)(
    'prerenders the idle form, its button disabled until hydration, in %s',
    async (locale) => {
      const html = await renderInRouter(<LeavePage locale={locale} />);

      expect(tagsOf(html, 'form')).toHaveLength(1);
      expect(tagsOf(html, 'button')[0]).toMatch(/\sdisabled(=|\s|>)/);
    },
  );
});

// R-LEAVELIST-30: no style attribute, no media query, no responsive variant.
describe('the sources of the package', () => {
  it('set no style of their own', async () => {
    for (const file of ['PrivacyPage.tsx', 'LeaveView.tsx', 'LeavePage.tsx']) {
      const source = await readFile(
        join(process.cwd(), 'src/privacy', file),
        'utf8',
      );

      expect(source, file).not.toMatch(
        /style=|@media|\b(sm|md|lg|xl|2xl|mob):/,
      );
    }
  });
});
