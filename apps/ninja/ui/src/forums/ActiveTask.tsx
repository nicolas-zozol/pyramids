import { useState, type ReactNode } from 'react';
import { SkButton, SkCallout, SkInput, SkTag } from '@robusta/pyramids-design-system';
import { placeLabel, verdictText } from './logic.ts';
import type { AccountCounters, TaskView } from './types.ts';

export interface ActiveTaskProps {
  view: TaskView;
  /** Claude owes a result: the thread is being read or the draft written. */
  waiting: boolean;
  copied: boolean;
  onCopy: () => void;
  onPublish: () => void;
  onRedraft: () => void;
  onSkip: () => void;
  onReopen: () => void;
  onSaveCounters: (counters: AccountCounters) => void;
  /** Replaces the rules and counters block, for a platform with its own verdict. */
  rulesSlot?: ReactNode;
}

interface CounterFormProps {
  counters: AccountCounters;
  onSave: (counters: AccountCounters) => void;
}

function CounterForm({ counters, onSave }: CounterFormProps) {
  const [messages, setMessages] = useState(String(counters.messages));
  const [withLink, setWithLink] = useState(String(counters.messagesWithLink));
  return (
    <form
      className="fr-counters"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({
          messages: Number(messages),
          messagesWithLink: Number(withLink),
          ...(counters.lastMessageAt === undefined ? {} : { lastMessageAt: counters.lastMessageAt }),
        });
      }}
    >
      <label className="fr-field">
        <span>Messages du compte dans ce lieu</span>
        <SkInput type="number" min={0} value={messages} onChange={(event) => setMessages(event.target.value)} />
      </label>
      <label className="fr-field">
        <span>dont avec lien</span>
        <SkInput type="number" min={0} value={withLink} onChange={(event) => setWithLink(event.target.value)} />
      </label>
      <SkButton type="submit" variant="ghost">
        corriger les compteurs
      </SkButton>
    </form>
  );
}

/** The active task: what the thread asks, the place rules, the verdict, the counters, the target page and the draft. Thread and draft are text nodes. */
export function ActiveTask({
  view,
  waiting,
  copied,
  onCopy,
  onPublish,
  onRedraft,
  onSkip,
  onReopen,
  onSaveCounters,
  rulesSlot,
}: ActiveTaskProps) {
  const { task, site, place, reply } = view;
  const { thread, draft } = reply;
  const rules = place.place.rules;
  const verdict = place.verdict;
  return (
    <article className="fr-card" aria-labelledby="fr-task-title">
      <div className="fr-tags">
        <SkTag tone="green">répondre à un fil</SkTag>
        <SkTag>{site.name}</SkTag>
        <span className="fr-mono">{placeLabel(place.place.key)}</span>
      </div>
      <h3 id="fr-task-title" className="fr-task-title">
        {task.threadUrl}
      </h3>

      {waiting ? <p className="fr-status">Claude travaille dans le navigateur…</p> : null}

      {thread !== undefined && !thread.found ? (
        <SkCallout>fil illisible ou supprimé : passe la tâche.</SkCallout>
      ) : null}

      {thread?.found ? (
        <div className="fr-block">
          <p className="fr-label">ce que le fil demande</p>
          <p>{thread.ask}</p>
        </div>
      ) : null}

      {rulesSlot ?? (
        <div className="fr-block">
          <div className="fr-line">
            <h4 className="fr-subtitle">Règles du lieu</h4>
            <SkTag tone={verdict.allowed ? 'green' : 'pink'}>
              {verdictText(verdict, rules, place.counters.messages)}
            </SkTag>
          </div>
          <ul className="fr-rules">
            <li>
              {rules?.linkAfterMessages === undefined
                ? 'Seuil de liens : inconnu'
                : `Lien permis après ${rules.linkAfterMessages} messages`}
            </li>
            {rules?.dofollowCheckedOn === undefined ? null : <li>Dofollow vérifié le {rules.dofollowCheckedOn}</li>}
            {rules?.charter === undefined ? null : <li>{rules.charter}</li>}
          </ul>
          <CounterForm
            key={`${place.place.id}-${place.counters.messages}-${place.counters.messagesWithLink}`}
            counters={place.counters}
            onSave={onSaveCounters}
          />
        </div>
      )}

      {draft?.targetUrl === undefined ? null : (
        <div className="fr-block">
          <p className="fr-label">page cible</p>
          <p className="fr-mono">{draft.targetUrl}</p>
          <p className="fr-label">lien final</p>
          <p className="fr-mono">{draft.finalUrl}</p>
        </div>
      )}
      {draft?.noTarget === undefined ? null : (
        <SkCallout>Sitemap injoignable : brouillon sans page cible.</SkCallout>
      )}

      <div className="fr-block">
        <p className="fr-label">Brouillon</p>
        {draft === undefined ? (
          <p className="fr-muted">Claude écrit le brouillon après avoir lu le fil en entier.</p>
        ) : (
          <pre className="fr-draft">{draft.text}</pre>
        )}
      </div>

      <div className="fr-actions">
        <SkButton variant="primary" disabled={draft === undefined} onClick={onPublish}>
          j'ai publié <kbd className="fr-kbd">⌃P</kbd>
        </SkButton>
        <SkButton disabled={draft === undefined} onClick={onCopy}>
          {copied ? 'copié ✓' : 'copier le brouillon'} <kbd className="fr-kbd">⌃C</kbd>
        </SkButton>
        <SkButton onClick={onRedraft}>nouveau brouillon</SkButton>
        <SkButton variant="ghost" onClick={onSkip}>
          passer → <kbd className="fr-kbd">⌃S</kbd>
        </SkButton>
        <SkButton variant="ghost" onClick={onReopen}>
          rouvrir le fil <kbd className="fr-kbd">⌃O</kbd>
        </SkButton>
      </div>
    </article>
  );
}
