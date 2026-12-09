import { describe, expect, it } from 'vitest';
import { LOCALES } from '../routing/scheme.ts';
import { getPageCopy } from '../seopyramids.config.ts';
import { classNames, hrefs, htmlText } from '../test-support/markup.ts';
import { renderInRouter } from '../test-support/render-in-router.tsx';
import * as popup from './WaitlistPopup.tsx';
import { WaitlistPopup } from './WaitlistPopup.tsx';

const PRIVACY = {
  en: '/privacy',
  fr: '/fr/privacy',
  es: '/es/privacy',
} as const;

const popupOf = (locale: (typeof LOCALES)[number]) =>
  renderInRouter(
    <WaitlistPopup
      locale={locale}
      rooftopId="rooftop"
      rbCompoundHref={`/${locale}/rb-compound`}
    />,
  );

const tagsOf = (html: string, name: string) =>
  [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map(([tag]) => tag);

// R-JOINLIST-63: the boards Waitlist, WaitlistDone and WaitlistField, beside main, without the mock-only parts.
describe('WaitlistPopup markup', () => {
  it.each(LOCALES)(
    'is two dialogs opened by :target, with no script state, in %s',
    async (locale) => {
      const html = await popupOf(locale);

      const popups = tagsOf(html, 'div').filter((tag) =>
        /\bsk-popup\b(?!-)/.test(tag),
      );
      expect(popups).toHaveLength(2);
      expect(popups[0]).toContain('id="rooftop-waiting-list"');
      expect(popups[1]).toContain('id="rooftop-waiting-list-done"');
      for (const popup of popups) {
        expect(popup).toContain('role="dialog"');
        expect(popup).not.toMatch(/is-open|style=/);
      }
      expect(html).not.toMatch(/\bstyle=|\bis-open\b|readonly|\svalue=|inert/i);
    },
  );

  it.each(LOCALES)(
    'holds a form without action, a submit button disabled until hydration, and an email input, in %s',
    async (locale) => {
      const html = await popupOf(locale);

      const [form] = tagsOf(html, 'form');
      expect(form).toMatch(/noValidate|novalidate/i);
      expect(form).not.toMatch(/\saction=|\smethod=/);
      expect(
        tagsOf(html, 'button').filter((tag) => /type="submit"/.test(tag)),
      ).toHaveLength(1);
      expect(tagsOf(html, 'button')[0]).toMatch(/\sdisabled(=|\s|>)/);
      const email =
        tagsOf(html, 'input').find((tag) => /name="email"/.test(tag)) ?? '';
      expect(email).toMatch(/type="email"/);
      expect(email).toMatch(/autoComplete="email"|autocomplete="email"/i);
      expect(email).toMatch(/\srequired/i);
    },
  );

  it.each(LOCALES)(
    'reproduces the text of its Locale, privacy notice as a link and no bracket, in %s',
    async (locale) => {
      const html = await popupOf(locale);
      const { form, done } =
        getPageCopy(locale).landing.products.rooftop.waitlist;

      for (const text of [
        form.eyebrow,
        form.title,
        form.say,
        form.label,
        form.button,
        form.addressError,
        form.note,
        form.promisesLabel,
        form.benefitsLabel,
        ...form.promises,
        ...form.benefits,
        form.close,
        done.title,
        done.say,
        done.close,
        done.rbCompoundLink,
      ]) {
        expect(html, text).toContain(htmlText(text));
      }
      expect(hrefs(html)).toContain(PRIVACY[locale]);
      expect(html).toContain(`>${htmlText(form.privacyLink)}</a>`);
      expect(html).not.toMatch(/\[|\]|PRIVACY NOTICE|CONFIRM ADDRESSES/);
    },
  );

  it('copies the English of the boards as it is', async () => {
    const copy = getPageCopy('en').landing.products.rooftop.waitlist;

    expect(copy.form.title).toBe('Know the day Rooftop opens.');
    expect(copy.form.say).toBe(
      'Rooftop is not out yet. Leave your email and you get one message, the day it is ready to install.',
    );
    expect(copy.form.addressError).toBe(
      'This does not look like an email address. Example: name@example.com.',
    );
    expect(copy.form.promises).toEqual([
      'one message, no newsletter',
      'never sold, never shared',
      'one click to leave the list',
    ]);
    expect(copy.done.title).toBe('You are on the list.');
    expect(copy.done.say).toBe(
      'Thank you. You get one message, the day Rooftop opens.',
    );
  });

  it.each(LOCALES)(
    'leads the way out to the Rooftop door, and the thanks to RB Compound, in %s',
    async (locale) => {
      const html = await popupOf(locale);

      expect(hrefs(html).filter((href) => href === '#rooftop')).toHaveLength(5);
      expect(hrefs(html)).toContain(`/${locale}/rb-compound`);
    },
  );

  it('renders the retry line nowhere before a failure, and the address error shown by CSS alone', async () => {
    const html = await popupOf('en');

    expect(html).not.toContain('role="status"');
    expect(html).not.toContain('is-invalid');
  });
});

// R-LEAVELIST-27: the link of the popup comes from the privacy package.
describe('the privacy link of the popup', () => {
  it('has no helper of its own any more', () => {
    expect(popup).not.toHaveProperty('privacyHref');
  });
});

// R-JOINLIST-65, AC-JOINLIST-3
describe('the decoy field', () => {
  it.each(LOCALES)(
    'is an off-screen text input named website in an aria-hidden container, in %s',
    async (locale) => {
      const html = await popupOf(locale);
      const { decoyLabel } =
        getPageCopy(locale).landing.products.rooftop.waitlist;

      const container = new RegExp(
        `<div class="rb-offscreen" aria-hidden="true"><label for="wl-website">${htmlText(decoyLabel).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</label><input [^>]*></div>`,
      ).exec(html);
      expect(container, locale).not.toBeNull();
      const input = /<input [^>]*>/.exec(container?.[0] ?? '')?.[0] ?? '';
      expect(input).toMatch(/id="wl-website"/);
      expect(input).toMatch(/name="website"/);
      expect(input).toMatch(/type="text"/);
      expect(input).toMatch(/autoComplete="off"|autocomplete="off"/i);
      expect(input).toMatch(/tabIndex="-1"|tabindex="-1"/i);
      expect(input).not.toMatch(/required|hidden|style=|value=/i);
    },
  );

  it('comes after the address field inside the form, and carries no word of the trap', async () => {
    const html = await popupOf('en');

    expect(html.indexOf('name="email"')).toBeLessThan(
      html.indexOf('name="website"'),
    );
    expect(html.indexOf('name="website"')).toBeLessThan(
      html.indexOf('</form>'),
    );
    expect(html).not.toMatch(/honeypot/i);
    expect(classNames(html)).toContain('rb-offscreen');
  });

  it('has its label in the three Locales, each its own', () => {
    const labels = LOCALES.map(
      (locale) =>
        getPageCopy(locale).landing.products.rooftop.waitlist.decoyLabel,
    );

    expect(new Set(labels).size).toBe(LOCALES.length);
    for (const label of labels) {
      expect(label.length).toBeGreaterThan(0);
    }
  });
});
