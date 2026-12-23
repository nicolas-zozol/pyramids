import { accountLines } from './logic.ts';
import type { RedditAccount } from './types.ts';

export interface RedditHeaderProps {
  /** null: the account was never deposited. */
  account: RedditAccount | null;
  now: Date;
}

/** The header of the Reddit tab: the account, its karma and the last shadowban check, in three distinct states. */
export function RedditHeader({ account, now }: RedditHeaderProps) {
  if (account === null) {
    return (
      <div className="rd-header">
        <span>Compte Reddit inconnu : Claude Code le dépose à la première tâche Reddit du jour.</span>
      </div>
    );
  }
  const lines = accountLines(account, now);
  return (
    <div className="rd-header">
      <span className="rd-identity">{lines.identity}</span>
      <span>{lines.karma}</span>
      {lines.shadowban.state === 'detected' ? (
        <span className="rd-alert" role="alert">
          {lines.shadowban.text}
        </span>
      ) : (
        <span className={lines.shadowban.state === 'ok' ? 'rd-ok' : 'rd-never'}>
          {lines.shadowban.text}
          {lines.shadowban.state === 'ok' ? <span className="rd-check"> ✓</span> : null}
        </span>
      )}
    </div>
  );
}
