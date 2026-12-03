import { useState } from 'react';
import { SkButton, SkInput } from '@robusta/pyramids-design-system';
import { placeLabel } from '../forums/index.ts';
import { addDays, removalDefaults } from './logic.ts';
import type { RemovalField, RemovalInput, SubredditView } from './types.ts';

export interface RemovalFormProps {
  subreddits: SubredditView[];
  /** Today, YYYY-MM-DD: the default removal day. */
  today: string;
  errors: Partial<Record<RemovalField, string>>;
  busy: boolean;
  onSubmit: (input: RemovalInput) => void;
  onCancel: () => void;
}

function FieldError({ text }: { text: string | undefined }) {
  return text === undefined ? null : (
    <p className="fr-alert" role="alert">
      {text}
    </p>
  );
}

/** The form that reports a removal by the moderators: subreddit, removal day, reason and resume day (14 days after by default). */
export function RemovalForm({ subreddits, today, errors, busy, onSubmit, onCancel }: RemovalFormProps) {
  const defaults = removalDefaults(today);
  const [placeId, setPlaceId] = useState(subreddits[0]?.place.id ?? 0);
  const [removedOn, setRemovedOn] = useState(defaults.removedOn);
  const [until, setUntil] = useState(defaults.until);
  const [untilTouched, setUntilTouched] = useState(false);
  const [reason, setReason] = useState('');
  return (
    <form
      className="fr-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ placeId, removedOn, reason: reason.trim(), until });
      }}
    >
      <h3 className="fr-subtitle">Signaler un retrait</h3>
      <label className="fr-field">
        <span>Subreddit</span>
        <select className="fr-select" value={placeId} onChange={(event) => setPlaceId(Number(event.target.value))}>
          {subreddits.map(({ place }) => (
            <option key={place.id} value={place.id}>
              {placeLabel(place.key)}
            </option>
          ))}
        </select>
      </label>
      <FieldError text={errors.placeId} />
      <label className="fr-field">
        <span>Date du retrait</span>
        <SkInput
          type="date"
          value={removedOn}
          onChange={(event) => {
            setRemovedOn(event.target.value);
            if (!untilTouched && event.target.value !== '') {
              setUntil(addDays(event.target.value, 14));
            }
          }}
        />
      </label>
      <FieldError text={errors.removedOn} />
      <label className="fr-field">
        <span>Raison</span>
        <SkInput type="text" value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <FieldError text={errors.reason} />
      <label className="fr-field">
        <span>Reprise possible le</span>
        <SkInput
          type="date"
          value={until}
          onChange={(event) => {
            setUntil(event.target.value);
            setUntilTouched(true);
          }}
        />
      </label>
      <FieldError text={errors.until} />
      <div className="fr-actions">
        <SkButton type="submit" variant="primary" disabled={busy || placeId === 0 || reason.trim() === ''}>
          signaler le retrait
        </SkButton>
        <SkButton variant="ghost" onClick={onCancel}>
          annuler
        </SkButton>
      </div>
    </form>
  );
}
