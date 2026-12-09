import { useEffect, useRef } from 'react';
import type { FormEventHandler } from 'react';
import { getPageCopy } from '../seopyramids.config.ts';
import type { LeaveState } from './leave-state.ts';

export interface LeaveViewProps {
  locale: string;
  state: LeaveState;
  /** False at prerender and until the first effect: the button stays disabled, the address never enters the URL. */
  hydrated: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onInput: FormEventHandler<HTMLFormElement>;
}

/** The leave page in one of its five states: the form, the form with its error or its retry line, or the confirmation. */
export function LeaveView({
  locale,
  state,
  hydrated,
  onSubmit,
  onInput,
}: LeaveViewProps) {
  const copy = getPageCopy(locale).leave;
  const wrong = state === 'wrong-address';
  const confirmation = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state === 'left') {
      confirmation.current?.focus();
    }
  }, [state]);

  return (
    <main>
      <article className="sk-article" lang={locale}>
        <h1>{copy.title}</h1>
        <p className="sk-article-lede">{copy.say}</p>
        {state === 'left' ? (
          <p role="status" tabIndex={-1} ref={confirmation}>
            {copy.done}
          </p>
        ) : (
          <form
            className={wrong ? 'sk-field is-invalid' : 'sk-field'}
            noValidate
            onSubmit={onSubmit}
            onInput={onInput}
          >
            <label htmlFor="leave-email">{copy.label}</label>
            <div className="sk-field-row">
              <span className="sk-input-wrap">
                <input
                  className="sk-input"
                  id="leave-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder={copy.placeholder}
                  aria-invalid={wrong ? true : undefined}
                  aria-describedby={wrong ? 'leave-email-error' : undefined}
                />
                <span className="sk-check sk-field-ok" aria-hidden="true" />
              </span>
              <button
                className="sk-btn sk-btn--primary"
                type="submit"
                disabled={!hydrated || state === 'sending'}
              >
                {copy.button}
              </button>
            </div>
            <p className="sk-field-error" id="leave-email-error">
              <span className="sk-cross" aria-hidden="true" />
              <span>{copy.addressError}</span>
            </p>
            {state === 'failed' && (
              <div className="sk-field is-invalid">
                <p className="sk-field-error" role="status">
                  <span className="sk-cross" aria-hidden="true" />
                  <span>{copy.retry}</span>
                </p>
              </div>
            )}
          </form>
        )}
      </article>
    </main>
  );
}
