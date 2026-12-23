import { SkButton } from '@robusta/pyramids-design-system';
import { REPLY_SKIP_REASONS, SKIP_LABELS } from './logic.ts';
import type { SkipReason } from './types.ts';

export interface SkipReasonsProps {
  /** The reasons of the kind of task; those of a reply task by default. */
  reasons?: SkipReason[];
  onPick: (reason: SkipReason) => void;
  onCancel: () => void;
}

/** « Pourquoi passer ? » : one button per reason. */
export function SkipReasons({ reasons = REPLY_SKIP_REASONS, onPick, onCancel }: SkipReasonsProps) {
  return (
    <div className="fr-card">
      <h4 className="fr-subtitle">Pourquoi passer ?</h4>
      <p className="fr-muted">Le motif reste attaché à la tâche, sauf « à reprendre demain ».</p>
      <div className="fr-actions">
        {reasons.map((reason) => (
          <SkButton key={reason} onClick={() => onPick(reason)}>
            {SKIP_LABELS[reason]}
          </SkButton>
        ))}
      </div>
      <div className="fr-actions">
        <SkButton variant="ghost" onClick={onCancel}>
          annuler <kbd className="fr-kbd">Échap</kbd>
        </SkButton>
      </div>
    </div>
  );
}
