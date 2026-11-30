import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { SiteLink } from '../components/SiteLink.tsx';
import { urlScheme } from '../routing/scheme.ts';
import { getPageCopy } from '../seopyramids.config.ts';
import { waitlistClient } from '../waitlist/index.ts';
import { type PopupState, stateAfterSubmit } from './waitlist-state.ts';

export interface WaitlistPopupProps {
  locale: string;
  /** The id of the Rooftop door: where the way out leads. */
  rooftopId: string;
  /** The page of RB Compound in the Locale. */
  rbCompoundHref: string;
}

/** The id of the first screen, which the button of the Rooftop door opens. */
export const WAITLIST_ANCHOR = 'rooftop-waiting-list';

const DONE_ANCHOR = `${WAITLIST_ANCHOR}-done`;

/** The privacy notice of a Locale, a page that does not exist yet. */
export function privacyHref(locale: string): string {
  return locale === urlScheme.defaultLocale ? '/privacy' : `/${locale}/privacy`;
}

/** The canvas boards Waitlist and WaitlistDone: the two screens of the popup, side by side and opened by `:target`, the form sent by script. */
export function WaitlistPopup({
  locale,
  rooftopId,
  rbCompoundHref,
}: WaitlistPopupProps) {
  const { form, done, decoyLabel } =
    getPageCopy(locale).landing.products.rooftop.waitlist;
  const [state, setState] = useState<PopupState>('idle');
  const [hydrated, setHydrated] = useState(false);
  const sending = useRef(false);
  const doneTitle = useRef<HTMLHeadingElement>(null);
  const out = `#${rooftopId}`;
  const wrong = state === 'wrong-address';

  useEffect(() => setHydrated(true), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) {
      return;
    }
    const fields = event.currentTarget.elements;
    const email = fields.namedItem('email') as HTMLInputElement;
    const website = fields.namedItem('website') as HTMLInputElement;
    sending.current = email.validity.valid;
    if (sending.current) {
      setState('sending');
    }
    const next = await stateAfterSubmit(
      {
        valid: email.validity.valid,
        email: email.value,
        website: website.value,
      },
      waitlistClient,
    );
    sending.current = false;
    setState(next);
    if (next === 'joined') {
      window.location.replace(`#${DONE_ANCHOR}`);
      doneTitle.current?.focus();
    }
  }

  return (
    <>
      <div
        className="sk-popup"
        id={WAITLIST_ANCHOR}
        role="dialog"
        aria-labelledby="wl-title"
      >
        <a
          className="sk-popup-veil"
          href={out}
          aria-hidden="true"
          tabIndex={-1}
        />
        <div className="sk-box sk-sticker sk-popup-card sk-popup-card--wide">
          <div className="rb-waitlist">
            <div className="rb-waitlist-head">
              <p className="rb-eyebrow">{form.eyebrow}</p>
              <h2 className="sk-popup-title" id="wl-title">
                {form.title}
              </h2>
              <p className="rb-waitlist-say">{form.say}</p>
            </div>

            <form
              className={`sk-field rb-waitlist-form${wrong ? 'is-invalid' : ''}`}
              noValidate
              onSubmit={submit}
              onInput={() => {
                if (state === 'wrong-address' || state === 'failed') {
                  setState('idle');
                }
              }}
            >
              <label htmlFor="wl-email">{form.label}</label>
              <div className="sk-field-row">
                <span className="sk-input-wrap">
                  <input
                    className="sk-input"
                    id="wl-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder={form.placeholder}
                    aria-invalid={wrong ? true : undefined}
                    aria-describedby={
                      wrong ? 'wl-email-error wl-email-note' : 'wl-email-note'
                    }
                  />
                  <span className="sk-check sk-field-ok" aria-hidden="true" />
                </span>
                <button
                  className="sk-btn sk-btn--primary"
                  type="submit"
                  disabled={!hydrated || state === 'sending'}
                >
                  {form.button}
                </button>
              </div>
              <p className="sk-field-error" id="wl-email-error">
                <span className="sk-cross" aria-hidden="true" />
                <span>{form.addressError}</span>
              </p>
              <p className="sk-field-note" id="wl-email-note">
                {form.note} <a href={privacyHref(locale)}>{form.privacyLink}</a>
              </p>
              <div className="rb-offscreen" aria-hidden="true">
                <label htmlFor="wl-website">{decoyLabel}</label>
                <input
                  id="wl-website"
                  name="website"
                  type="text"
                  autoComplete="off"
                  tabIndex={-1}
                />
              </div>
              {state === 'failed' && (
                <div className="sk-field is-invalid">
                  <p className="sk-field-error" role="status">
                    <span className="sk-cross" aria-hidden="true" />
                    <span>{form.retry}</span>
                  </p>
                </div>
              )}
            </form>

            <div className="sk-sticker sk-sticker--yellow rb-waitlist-fyi">
              <p className="rb-waitlist-label">{form.promisesLabel}</p>
              <ul className="rb-waitlist-promises">
                {form.promises.map((promise) => (
                  <li key={promise}>{promise}</li>
                ))}
              </ul>
            </div>

            <div className="rb-waitlist-why">
              <p className="rb-waitlist-label">{form.benefitsLabel}</p>
              <ul className="rb-ticks">
                {form.benefits.map((benefit) => (
                  <li key={benefit}>
                    <span className="sk-check" aria-hidden="true" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <a className="sk-popup-close" href={out}>
            <span className="sk-cross" aria-hidden="true" />
            <span className="rb-sr">{form.close}</span>
          </a>
        </div>
      </div>

      <div
        className="sk-popup"
        id={DONE_ANCHOR}
        role="dialog"
        aria-labelledby="wl-done-title"
      >
        <a
          className="sk-popup-veil"
          href={out}
          aria-hidden="true"
          tabIndex={-1}
        />
        <div className="sk-box sk-sticker sk-popup-card sk-popup-card--small">
          <div className="rb-done">
            <span
              className="sk-step sk-step--primary rb-done-mark"
              aria-hidden="true"
            >
              <span className="sk-check" />
            </span>
            <h2
              className="sk-popup-title"
              id="wl-done-title"
              tabIndex={-1}
              ref={doneTitle}
            >
              {done.title}
            </h2>
            <p className="rb-waitlist-say">{done.say}</p>
            <div className="rb-actions">
              <a className="sk-btn sk-btn--primary" href={out}>
                {done.close}
              </a>
              <SiteLink className="rb-go" href={rbCompoundHref}>
                {done.rbCompoundLink}
              </SiteLink>
            </div>
          </div>

          <a className="sk-popup-close" href={out}>
            <span className="sk-cross" aria-hidden="true" />
            <span className="rb-sr">{form.close}</span>
          </a>
        </div>
      </div>
    </>
  );
}
