import { SkButton } from '@robusta/pyramids-design-system';
import { placeLabel } from '../forums/index.ts';
import { frDate } from './logic.ts';
import type { SubredditView } from './types.ts';

export interface PausedSectionProps {
  subreddits: SubredditView[];
  onReport: () => void;
}

/** « En pause »: each paused subreddit with the reason and its resume day, then the button that opens the removal form. */
export function PausedSection({ subreddits, onReport }: PausedSectionProps) {
  const paused = subreddits.filter((subreddit) => subreddit.pause !== null);
  return (
    <section className="fr-section" aria-labelledby="rd-paused-title">
      <h2 id="rd-paused-title" className="fr-title">
        En pause <span className="fr-count">{paused.length}</span>
      </h2>
      {paused.length === 0 ? <p className="fr-muted">Aucun subreddit en pause.</p> : null}
      <ul className="fr-list">
        {paused.map(({ place, pause }) =>
          pause === null ? null : (
            <li key={place.id} className="fr-list-item rd-paused">
              <span className="fr-mono">{placeLabel(place.key)}</span>
              <span>{pause.reason}</span>
              <span className="fr-muted">reprise possible le {frDate(pause.until)}</span>
            </li>
          ),
        )}
      </ul>
      <div className="fr-actions">
        <SkButton variant="ghost" onClick={onReport}>
          signaler un retrait
        </SkButton>
      </div>
    </section>
  );
}
