import type { LinkVerdict, PlaceRules, ReplyActionType, SkipReason, TaskResult, ThreadState } from './types.ts';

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
          result.body.kind === 'spotted' ||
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

export const REPLY_SKIP_REASONS: SkipReason[] = ['too-old', 'answered', 'off-topic', 'tomorrow', 'thread-gone'];
export const VISIT_SKIP_REASONS: SkipReason[] = ['forum-asleep', 'visited-this-week', 'tomorrow'];

export const SKIP_LABELS: Record<SkipReason, string> = {
  'forum-asleep': 'forum en sommeil',
  'visited-this-week': 'déjà passé cette semaine',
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

export const THREAD_STATE_LABELS: Record<ThreadState, string> = {
  spotted: '',
  'in-session': 'déjà dans la session',
  added: 'ajouté à la session',
  ignored: 'ignoré',
};

/** The day of an instant in Europe/Paris, « YYYY-MM-DD ». */
export const parisDay = (at: Date): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);

/** « il y a 40 min », « il y a 3 h », « il y a 2 j » for an instant, against `now`. */
export function ageOf(iso: string, now: Date): string {
  const minutes = Math.max(0, Math.round((now.getTime() - Date.parse(iso)) / 60_000));
  if (minutes < 60) {
    return `il y a ${minutes} min`;
  }
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `il y a ${hours} h` : `il y a ${Math.round(hours / 24)} j`;
}

/** « 0 réponse », « 1 réponse », « 6 réponses ». */
export const repliesLabel = (replies: number): string => `${replies} ${replies > 1 ? 'réponses' : 'réponse'}`;

/** « il y a 5 jours » for a day of the source against today, « jamais visitée » for none. */
export function lastVisitLabel(day: string | null, today: string): string {
  if (day === null) {
    return 'jamais visitée';
  }
  const days = Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000);
  return days <= 0 ? "aujourd'hui" : `il y a ${days} ${days > 1 ? 'jours' : 'jour'}`;
}

const ERROR_TEXT: Record<string, string> = {
  'not-spotted': 'Ce fil a déjà été traité.',
  'thread-not-found': 'Fil introuvable dans cette visite.',
  'not-a-visit': "Cette tâche n'est pas une visite.",
  'invalid-cadence': 'Cadence invalide : un nombre entier de jours, 1 au minimum.',
  'source-not-found': 'Source introuvable.',
  'invalid-url': 'URL du fil invalide : elle doit commencer par http ou https.',
  'invalid-place-key': 'Clé de lieu invalide.',
  'site-not-found': 'Site inconnu.',
  'thread-outside-place': 'Ce fil n\'est pas dans le lieu choisi.',
  'task-exists': 'Une tâche existe déjà pour ce fil.',
  'task-not-open': 'La tâche n\'est plus ouverte.',
  'no-draft': 'Il n\'y a pas encore de brouillon.',
  'invalid-counters': 'Compteurs invalides : des entiers, avec lien au plus égal aux messages.',
};

/** The French sentence for a code of the API; `until` is the resume day of a paused place. */
export function errorText(code: string, until?: string): string {
  if (code === 'place-paused') {
    return until === undefined ? 'Ce subreddit est en pause.' : `Ce subreddit est en pause jusqu'au ${until}.`;
  }
  return ERROR_TEXT[code] ?? 'Le serveur n\'a pas répondu.';
}

/** « r/saas » for the key of a subreddit, the key itself for any other place. */
export const placeLabel = (key: string): string => key.replace(/^reddit\.com\/r\//, 'r/');
