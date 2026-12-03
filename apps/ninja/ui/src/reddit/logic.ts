import type { LinkVerdict } from '../forums/index.ts';
import type { Ratio, RedditAccount, RedditBlock, RemovalField } from './types.ts';

const BLOCK_LABELS: Record<RedditBlock, string> = {
  'ratio-below-required': "sans lien aujourd'hui",
  'rules-unread': 'règles non lues',
  'self-promotion-forbidden': 'autopromotion interdite',
  'karma-below-minimum': 'karma minimum non atteint',
  'karma-unknown': 'karma du compte inconnu',
};

/** The French label of a blocking rule. */
export const blockLabel = (block: RedditBlock): string => BLOCK_LABELS[block];

/** The sentence under the gauge. */
export function ratioText({ count, required }: Ratio): string {
  return count >= required
    ? `${count} / ${required} contributions sans lien : ratio atteint, un lien est possible dans cette réponse.`
    : `${count} contributions sans lien depuis ton dernier lien ici. Il en faut ${required} : encore ${required - count} avant le prochain.`;
}

/** One boolean per segment of the gauge: filled up to `count`. */
export const segmentsOf = ({ count, required }: Ratio): boolean[] =>
  Array.from({ length: required }, (_, index) => index < count);

/** « lien possible », « sans lien aujourd'hui » when the ratio alone blocks, « sans lien » otherwise. */
export function linkTag(verdict: LinkVerdict): { text: string; tone: 'green' | 'pink' | undefined } {
  if (verdict.allowed) {
    return { text: 'lien possible', tone: 'green' };
  }
  const blocks = verdict.blocks ?? [];
  return blocks.length === 1 && blocks[0] === 'ratio-below-required'
    ? { text: "sans lien aujourd'hui", tone: 'pink' }
    : { text: 'sans lien', tone: undefined };
}

const PARIS = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The Paris day of an instant, YYYY-MM-DD. */
export const dayOf = (at: Date): string => PARIS.format(at);

/** « 14 décembre » for a YYYY-MM-DD day. */
export const frDate = (day: string): string =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** The day `count` days after a YYYY-MM-DD day. */
export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** The removal date and the resume date a new form starts with. */
export const removalDefaults = (today: string): { removedOn: string; until: string } => ({
  removedOn: today,
  until: addDays(today, 14),
});

export type ShadowbanState = 'ok' | 'detected' | 'never';

/** The three lines of the account header. */
export function accountLines(
  account: RedditAccount,
  now: Date,
): { identity: string; karma: string; shadowban: { text: string; state: ShadowbanState } } {
  const years = Math.floor(account.ageDays / 365);
  const age = years >= 1 ? `${years} ${years > 1 ? 'ans' : 'an'}` : `${account.ageDays} ${account.ageDays > 1 ? 'jours' : 'jour'}`;
  const check = account.shadowban;
  let shadowban: { text: string; state: ShadowbanState };
  if (check === null) {
    shadowban = { text: 'Shadowban : jamais contrôlé', state: 'never' };
  } else if (!check.visibleLoggedOut) {
    shadowban = { text: `Shadowban : détecté le ${frDate(dayOf(new Date(check.checkedAt)))}`, state: 'detected' };
  } else {
    const days = Math.round((now.getTime() - Date.parse(check.checkedAt)) / 86_400_000);
    const when = days <= 0 ? "aujourd'hui" : `il y a ${days} j`;
    shadowban = { text: `Shadowban : contrôlé ${when}, visible hors connexion`, state: 'ok' };
  }
  return {
    identity: `u/${account.username} · compte de ${age}`,
    karma: `Karma : ${account.karma.posts} posts · ${account.karma.comments} commentaires`,
    shadowban,
  };
}

const REMOVAL_ERRORS: Record<string, [RemovalField, string]> = {
  'not-a-subreddit': ['placeId', "Ce lieu n'est pas un subreddit."],
  'place-not-found': ['placeId', 'Subreddit introuvable.'],
  'removal-date-in-future': ['removedOn', 'La date du retrait ne peut pas être dans le futur.'],
  'resume-date-in-past': ['until', 'La date de reprise est déjà passée.'],
  'invalid-action': ['reason', 'Renseigne une raison et des dates valides.'],
};

/** The field and the sentence of a refusal of a removal; the reason field for any other code. */
export const removalError = (code: string): [RemovalField, string] =>
  REMOVAL_ERRORS[code] ?? ['reason', "Le serveur n'a pas répondu."];
