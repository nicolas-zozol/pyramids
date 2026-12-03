import { SkButton } from '@robusta/pyramids-design-system';
import { SKIP_LABELS } from './logic.ts';
import type { SkipReason } from './types.ts';

export interface SkipReasonsProps {
  onPick: (reason: SkipReason) => void;
  onCancel: () => void;
}

/** « Pourquoi passer ? » : one button per reason. */
export function SkipReasons({ onPick, onCancel }: SkipReasonsProps) {
  return (
    <div className="fr-card">
      <h4 className="fr-subtitle">Pourquoi passer ?</h4>
      <p className="fr-muted">Le motif reste attaché à la tâche, sauf « à reprendre demain ».</p>
      <div className="fr-actions">
        {(Object.keys(SKIP_LABELS) as SkipReason[]).map((reason) => (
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
