import type { LinkVerdict, PlaceRules, ReplyActionType, SkipReason, TaskResult } from './types.ts';

export type Shortcut = 'next' | 'previous' | 'copy' | 'publish' | 'skip' | 'reopen' | 'cancel';

/** The shortcut of a key press: Ctrl+J, K, C, P, S, O, and Escape alone. */
export function shortcutOf(event: { ctrlKey: boolean; key: string }): Shortcut | undefined {
  if (event.key === 'Escape') {
    return 'cancel';
  }
  if (!event.ctrlKey) {
    return undefined;
  }
  const byKey: Record<string, Shortcut> = {
    j: 'next',
    k: 'previous',
    c: 'copy',
    p: 'publish',
    s: 'skip',
    o: 'reopen',
  };
  return byKey[event.key.toLowerCase()];
}

export type Command =
  | 'next'
  | 'previous'
  | 'copy'
  | 'publish'
  | 'save'
  | 'askSkip'
  | 'reopen'
  | 'back';

/** The command a shortcut runs in a mode: Ctrl+P publishes while editing and saves while confirming, Escape does nothing while editing. */
export function commandOf(shortcut: Shortcut, mode: 'edit' | 'confirm' | 'skip'): Command | undefined {
  switch (shortcut) {
    case 'publish':
      return mode === 'confirm' ? 'save' : 'publish';
    case 'skip':
      return 'askSkip';
    case 'cancel':
      return mode === 'edit' ? undefined : 'back';
    default:
      return shortcut;
  }
}

/** The id after or before the current one in the queue, undefined at the ends and when the current is absent. */
export function neighbour(ids: number[], current: number | undefined, step: 1 | -1): number | undefined {
  const index = current === undefined ? -1 : ids.indexOf(current);
  return index === -1 ? undefined : ids[index + step];
}

/** Whether the result Claude owes for this action is there: the thread unreadable or a draft after task-open, a draft after draft-request, a version read after published. */
export function isAnswered(type: ReplyActionType, actionId: number, results: TaskResult[]): boolean {
  const ofAction = results.filter((result) => result.actionId === actionId);
  switch (type) {
    case 'task-open':
      return ofAction.some(
        (result) =>
          result.body.kind === 'draft' || (result.body.kind === 'thread' && result.body.found === false),
      );
    case 'draft-request':
      return ofAction.some((result) => result.body.kind === 'draft');
    case 'published':
      return ofAction.some((result) => result.body.kind === 'published');
  }
}

/** The share retouched from which the published version is kept as a style example by default. */
export const KEEP_EXAMPLE_FROM_PCT = 10;

/** Whether the style-example box starts checked once the version read is known. */
export const keepAfterRead = (publication: { diff: { retouchedPct: number } } | undefined): boolean =>
  keepByDefault(publication?.diff.retouchedPct ?? 0);

export const keepByDefault = (retouchedPct: number): boolean => retouchedPct >= KEEP_EXAMPLE_FROM_PCT;

export const SKIP_LABELS: Record<SkipReason, string> = {
  'too-old': 'trop ancien',
  answered: 'déjà répondu',
  'off-topic': 'hors sujet',
  tomorrow: 'à reprendre demain',
  'thread-gone': 'fil supprimé',
};

/** « lien permis » or « lien interdit » with its reason in French. */
export function verdictText(verdict: LinkVerdict, rules: PlaceRules | undefined, messages: number): string {
  if (verdict.allowed) {
    return 'lien permis';
  }
  switch (verdict.reason) {
    case 'unknown-rule':
      return 'lien interdit, règle du lieu inconnue';
    case 'threshold-not-reached':
      return `lien interdit, seuil non atteint (${messages} sur ${rules?.linkAfterMessages ?? '?'} messages)`;
    default:
      return verdict.reason === undefined ? 'lien interdit' : `lien interdit, ${verdict.reason}`;
  }
}

export const retouchedLabel = (pct: number): string => (pct === 0 ? 'tel quel' : `${pct} % retouché`);

const ERROR_TEXT: Record<string, string> = {
  'invalid-url': 'URL du fil invalide : elle doit commencer par http ou https.',
  'invalid-place-key': 'Clé de lieu invalide.',
  'site-not-found': 'Site inconnu.',
  'thread-outside-place': 'Ce fil n\'est pas dans le lieu choisi.',
  'task-exists': 'Une tâche existe déjà pour ce fil.',
  'task-not-open': 'La tâche n\'est plus ouverte.',
  'no-draft': 'Il n\'y a pas encore de brouillon.',
  'invalid-counters': 'Compteurs invalides : des entiers, avec lien au plus égal aux messages.',
};

/** The French sentence for a code of the API. */
export const errorText = (code: string): string => ERROR_TEXT[code] ?? 'Le serveur n\'a pas répondu.';
