import { useState } from 'react';
import { SkButton, SkInput } from '@robusta/pyramids-design-system';
import { placeLabel } from './logic.ts';
import type { Place, Site } from './types.ts';

export interface NewTaskFormProps {
  sites: Site[];
  places: Place[];
  busy: boolean;
  onCreate: (input: { threadUrl: string; siteId: string; placeKey: string }) => void;
  threadPlaceholder?: string;
  placePlaceholder?: string;
}

const NEW_PLACE = '';

/** The form of a new reply task: the thread URL pasted, a site, an existing place or a new place key. */
export function NewTaskForm({
  sites,
  places,
  busy,
  onCreate,
  threadPlaceholder = 'https://forum.example/forum/t/12',
  placePlaceholder = 'forum.example/forum',
}: NewTaskFormProps) {
  const [threadUrl, setThreadUrl] = useState('');
  const [siteId, setSiteId] = useState('');
  const [placeChoice, setPlaceChoice] = useState(NEW_PLACE);
  const [newKey, setNewKey] = useState('');
  const placeKey = placeChoice === NEW_PLACE ? newKey.trim() : placeChoice;
  const chosenSite = siteId === '' ? (sites[0]?.id ?? '') : siteId;
  const ready = threadUrl.trim() !== '' && chosenSite !== '' && placeKey !== '';
  return (
    <form
      className="fr-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) {
          onCreate({ threadUrl: threadUrl.trim(), siteId: chosenSite, placeKey });
        }
      }}
    >
      <h2 className="fr-title">Nouveau fil</h2>
      <label className="fr-field">
        <span>URL du fil</span>
        <SkInput
          type="text"
          value={threadUrl}
          placeholder={threadPlaceholder}
          onChange={(event) => setThreadUrl(event.target.value)}
        />
      </label>
      <label className="fr-field">
        <span>Site à promouvoir</span>
        <select
          className="fr-select"
          value={chosenSite}
          onChange={(event) => setSiteId(event.target.value)}
        >
          {sites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.name}
            </option>
          ))}
        </select>
      </label>
      <label className="fr-field">
        <span>Lieu</span>
        <select
          className="fr-select"
          value={placeChoice}
          onChange={(event) => setPlaceChoice(event.target.value)}
        >
          <option value={NEW_PLACE}>nouveau lieu…</option>
          {places.map((place) => (
            <option key={place.id} value={place.key}>
              {placeLabel(place.key)}
            </option>
          ))}
        </select>
      </label>
      {placeChoice === NEW_PLACE ? (
        <label className="fr-field">
          <span>Clé du nouveau lieu</span>
          <SkInput
            type="text"
            value={newKey}
            placeholder={placePlaceholder}
            onChange={(event) => setNewKey(event.target.value)}
          />
        </label>
      ) : null}
      <div className="fr-actions">
        <SkButton type="submit" variant="primary" disabled={!ready || busy}>
          créer la tâche
        </SkButton>
      </div>
    </form>
  );
}
