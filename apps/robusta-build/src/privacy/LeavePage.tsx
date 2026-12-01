import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { waitlistClient } from '../waitlist/index.ts';
import { LeaveView } from './LeaveView.tsx';
import { stateAfterLeave, type LeaveState } from './leave-state.ts';

export interface LeavePageProps {
  locale: string;
}

/** The leave page of a Locale: sends the typed address to the waiting list API and shows the one answer it gets. */
export function LeavePage({ locale }: LeavePageProps) {
  const [state, setState] = useState<LeaveState>('idle');
  const [hydrated, setHydrated] = useState(false);
  const sending = useRef(false);

  useEffect(() => setHydrated(true), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) {
      return;
    }
    const email = event.currentTarget.elements.namedItem(
      'email',
    ) as HTMLInputElement;
    sending.current = email.validity.valid;
    if (sending.current) {
      setState('sending');
    }
    const next = await stateAfterLeave(
      { valid: email.validity.valid, email: email.value },
      waitlistClient,
    );
    sending.current = false;
    setState(next);
  }

  return (
    <LeaveView
      locale={locale}
      state={state}
      hydrated={hydrated}
      onSubmit={submit}
      onInput={() => {
        if (state === 'wrong-address' || state === 'failed') {
          setState('idle');
        }
      }}
    />
  );
}
