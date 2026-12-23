import { SkButton, SkCallout } from '@robusta/pyramids-design-system';
import { retouchedLabel } from './logic.ts';
import type { TaskView } from './types.ts';

export interface ConfirmationProps {
  view: TaskView;
  /** Claude is rereading the published version. */
  waiting: boolean;
  keepExample: boolean;
  onKeepChange: (keep: boolean) => void;
  onSave: () => void;
  onBack: () => void;
  onReplay: () => void;
}

/** « j'ai publié » : the version Claude read, its diff against the draft, the counters, then the choice to keep it as a style example. */
export function Confirmation({ view, waiting, keepExample, onKeepChange, onSave, onBack, onReplay }: ConfirmationProps) {
  const { publication, lastPublishedRead } = view.reply;
  const counters = view.place.counters;
  return (
    <div className="fr-card" aria-labelledby="fr-confirm-title">
      <h4 id="fr-confirm-title" className="fr-subtitle">
        Enregistrer la contribution
      </h4>

      {waiting ? <p className="fr-status">Claude relit ton message publié…</p> : null}

      {!waiting && publication === undefined ? (
        <>
          <SkCallout>
            {lastPublishedRead?.found === false
              ? 'Version publiée introuvable : rien n\'est compté.'
              : 'Aucune version publiée relue pour l\'instant.'}
          </SkCallout>
          <div className="fr-actions">
            <SkButton variant="primary" onClick={onReplay}>
              rejouer « j'ai publié »
            </SkButton>
            <SkButton variant="ghost" onClick={onBack}>
              revenir au brouillon <kbd className="fr-kbd">Échap</kbd>
            </SkButton>
          </div>
        </>
      ) : null}

      {publication === undefined ? null : (
        <>
          {publication.messageUrl === undefined ? null : (
            <div className="fr-block">
              <p className="fr-label">Lien de ton message</p>
              <p className="fr-mono">{publication.messageUrl}</p>
            </div>
          )}
          <div className="fr-block">
            <div className="fr-line">
              <span className="fr-label">Version publiée, relue par Claude</span>
              <span className="fr-mono">{retouchedLabel(publication.diff.retouchedPct)}</span>
            </div>
            <div className="fr-diff">
              {publication.diff.retouchedPct === 0 ? <p className="fr-muted">Publié tel quel, sans retouche.</p> : null}
              {publication.diff.ops
                .filter((op) => op.op !== 'same')
                .map((op, index) => (
                  <p key={index} className={op.op === 'removed' ? 'fr-removed' : 'fr-added'}>
                    {op.op === 'removed' ? '− ' : '+ '}
                    {op.text}
                  </p>
                ))}
            </div>
          </div>
          <ul className="fr-rules">
            <li>Lien : {publication.hasLink ? 'la version publiée contient un lien' : 'pas de lien dans la version publiée'}</li>
            <li>
              Compteurs : {counters.messages} messages, dont {counters.messagesWithLink} avec lien
            </li>
          </ul>
          {publication.brokeVerdict ? (
            <SkCallout>Attention : le lien publié enfreint le verdict « lien interdit ».</SkCallout>
          ) : null}
          <label className="fr-check">
            <input
              type="checkbox"
              checked={keepExample}
              onChange={(event) => onKeepChange(event.target.checked)}
            />
            <span>garder comme exemple de style</span>
          </label>
          <div className="fr-actions">
            <SkButton variant="primary" onClick={onSave}>
              enregistrer <kbd className="fr-kbd">⌃P</kbd>
            </SkButton>
            <SkButton variant="ghost" onClick={onBack}>
              revenir au brouillon <kbd className="fr-kbd">Échap</kbd>
            </SkButton>
          </div>
        </>
      )}
    </div>
  );
}
