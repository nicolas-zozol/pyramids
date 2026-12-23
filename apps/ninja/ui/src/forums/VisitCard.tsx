import { useState } from 'react';
import { SkButton, SkInput, SkTag } from '@robusta/pyramids-design-system';
import { ageOf, parisDay, lastVisitLabel, repliesLabel, THREAD_STATE_LABELS, verdictText } from './logic.ts';
import type { VisitTaskView } from './types.ts';

export interface VisitCardProps {
  view: VisitTaskView;
  /** Claude owes the spotted threads: the visit is under way. */
  waiting: boolean;
  /** The instant the ages and the last visit count from. */
  now: Date;
  onLaunch: () => void;
  onDone: () => void;
  onSkip: () => void;
  onAdd: (threadId: number) => void;
  onIgnore: (threadId: number) => void;
  onOpen: (url: string) => void;
  onCadence: (days: number) => void;
}

interface CadenceFormProps {
  days: number;
  onSave: (days: number) => void;
}

function CadenceForm({ days, onSave }: CadenceFormProps) {
  const [value, setValue] = useState(String(days));
  return (
    <form
      className="fr-counters"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(Number(value));
      }}
    >
      <label className="fr-field">
        <span>Cadence : tous les … jours</span>
        <SkInput type="number" min={1} value={value} onChange={(event) => setValue(event.target.value)} />
      </label>
      <SkButton type="submit" variant="ghost">
        changer la cadence
      </SkButton>
    </form>
  );
}

/** A visit task: the card of the source, its cadence, the threads Claude spotted with « ouvrir », « en faire une tâche » and « ignorer ». Titles and URLs are text nodes. */
export function VisitCard({ view, waiting, now, onLaunch, onDone, onSkip, onAdd, onIgnore, onOpen, onCadence }: VisitCardProps) {
  const { site, place, visit } = view;
  const { source, threads } = visit;
  const today = parisDay(now);
  const { forum } = source;
  const rules = place.place.rules;
  return (
    <article className="fr-card" aria-labelledby="fr-task-title">
      <div className="fr-tags">
        <SkTag tone="green">visiter une source</SkTag>
        <SkTag>{site.name}</SkTag>
        <span className="fr-mono">{place.place.key}</span>
      </div>
      <h3 id="fr-task-title" className="fr-task-title">
        Passer sur {place.place.key}
      </h3>
      <p className="fr-muted">
        Dernière visite : {lastVisitLabel(source.lastVisitOn, today)} · cadence : tous les {source.cadenceDays} jours
      </p>

      {waiting ? <p className="fr-status">Claude visite la source dans le navigateur…</p> : null}

      <dl className="fr-stats">
        <div className="fr-stat">
          <dt>Dernier message du forum</dt>
          <dd>{forum === null ? 'pas encore lu' : ageOf(forum.lastMessageAt, now)}</dd>
        </div>
        <div className="fr-stat">
          <dt>Messages sur 30 jours</dt>
          <dd>{forum === null ? 'pas encore lus' : forum.messagesLast30Days}</dd>
        </div>
        <div className="fr-stat">
          <dt>Ton compte ici</dt>
          <dd>
            {place.counters.messages} messages · {place.counters.messagesWithLink} lien
          </dd>
        </div>
      </dl>

      <div className="fr-line">
        <SkTag tone={place.verdict.allowed ? 'green' : 'pink'}>
          {verdictText(place.verdict, rules, place.counters.messages)}
        </SkTag>
      </div>

      <CadenceForm key={source.cadenceDays} days={source.cadenceDays} onSave={onCadence} />

      <div className="fr-block">
        <h4 className="fr-subtitle">Pendant la visite, Claude</h4>
        <ol className="fr-steps">
          <li>
            Ouvre les sections{' '}
            {source.sections.length === 0 ? '(aucune rubrique déclarée)' : source.sections.map((s) => `« ${s} »`).join(' et ')}
          </li>
          <li>Lit les fils des 7 derniers jours, en entier</li>
          <li>
            Te propose ceux où tu peux aider
            {place.verdict.allowed ? '' : ", sans lien tant que le seuil n'est pas atteint"}
          </li>
        </ol>
      </div>

      <div className="fr-block">
        <h4 className="fr-subtitle">
          Fils repérés <span className="fr-count">{threads.length}</span>
        </h4>
        {threads.length === 0 ? <p className="fr-muted">Aucun fil repéré pour l'instant.</p> : null}
        <ul className="fr-list">
          {threads.map((thread) => (
            <li key={thread.id} className="fr-list-item fr-thread">
              <span className="fr-thread-text">
                <span className="fr-thread-title">{thread.title}</span>
                <span className="fr-muted">
                  {repliesLabel(thread.replies)} · {ageOf(thread.lastPostAt, now)}
                </span>
              </span>
              <span className="fr-actions">
                <SkButton variant="ghost" onClick={() => onOpen(thread.url)}>
                  ouvrir
                </SkButton>
                {thread.state === 'spotted' ? (
                  <>
                    <SkButton onClick={() => onAdd(thread.id)}>en faire une tâche</SkButton>
                    <SkButton variant="ghost" onClick={() => onIgnore(thread.id)}>
                      ignorer
                    </SkButton>
                  </>
                ) : (
                  <span className="fr-mono">{THREAD_STATE_LABELS[thread.state]}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="fr-actions">
        <SkButton variant="primary" onClick={onDone}>
          visite faite <kbd className="fr-kbd">⌃P</kbd>
        </SkButton>
        <SkButton onClick={onLaunch}>
          lancer la visite <kbd className="fr-kbd">⌃O</kbd>
        </SkButton>
        <SkButton variant="ghost" onClick={onSkip}>
          passer → <kbd className="fr-kbd">⌃S</kbd>
        </SkButton>
      </div>
    </article>
  );
}
