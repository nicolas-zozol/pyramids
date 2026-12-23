---
lastUpdate: '2026-12-03'
feature: reddit-ratio
infix: REDDITRATIO
status: IMPLEMENTED
statusDate: '2026-12-04'
commit: '0217540'
sources: '[story](reddit-ratio.story.md), [brainstorm](reddit-ratio.brainstorm.md), [epic](../ninja.epic.md), [design forum-reply](../forum-reply/forum-reply.design.md)'
---

# Design: Reddit, ratio 1/15 et pause après modération

Status note: validated by boss atw

## Goal

Un package `reddit` du serveur de `apps/ninja` fournit la `VerdictRule` des lieux de plateforme `reddit` (ratio, règles du subreddit, karma), la pause d'un lieu après un retrait signalé, et l'en-tête du compte Reddit. Le ratio et la pause sont dérivés à la lecture, jamais stockés comme compteurs : les publications des tâches (package `tasks` de `forum-reply`) et les retraits signalés sont les seules données. L'UI gagne l'onglet Reddit. Le pourquoi : [story](reddit-ratio.story.md).

## Boundaries

Zoom : les packages de l'app `ninja`. `ui` et Claude Code atteignent le serveur par l'API HTTP. Noms et types de `forum-reply` : [son design](../forum-reply/forum-reply.design.md).

```
  Nicolas ──→ package ui ──(HTTP /api)──┐
  Claude Code ──(HTTP /api)─────────────┤
                                        ↓
              package http [modified]
                 │ library
                 ├─→ package tasks [modified] ──→ places
                 ├─→ package places [modified]
                 └─→ package reddit [new] ──→ tasks, places
  tasks, places, reddit ──(SQL)──→ Postgres
```

`reddit` importe des types et des interfaces de `places` et de `tasks` ; ni `places` ni `tasks` n'importe `reddit`. `places` reçoit la `VerdictRule` de `reddit` et `tasks` ses pauses par injection, dans `server/src/main.ts`. Construction sans cycle : `PublicationLog` ne dépend que du pool, `reddit` de `PublicationLog`, `places` de `reddit`, `tasks` de `places` et de `reddit`. Le contrat de `VerdictRule` (asynchrone, une règle par plateforme autre que `forum`) est celui de `forum-reply`, décision D23 de [decisions-and-questions.md](../decisions-and-questions.md).

### HTTP API of app `ninja` — modified

Client code : package `ui`, Claude Code. Mêmes règles d'auth que les autres routes (`ninja-deploy`). Aucune API Reddit n'est appelée par le serveur. Erreurs au format de `forum-reply`, `{ "error": "<code>" }`.

Types de `forum-reply` modifiés :

```ts
type Platform = 'forum' | 'reddit'
type PlaceRules = {
  linkAfterMessages?: number;                              // ignoré sur un lieu reddit
  charter?: string;                                        // reddit : condition d'autopromotion, flair ; affiché, jamais bloquant
  selfPromotion?: 'allowed' | 'conditional' | 'forbidden'; // reddit seulement
  minCommentKarma?: number;                                // reddit seulement ; absent : aucun minimum
  // … dofollowCheckedOn
}
type VerdictReason = 'unknown-rule' | 'threshold-not-reached' | RedditBlock
type LinkVerdict = {
  allowed: boolean;
  reason?: VerdictReason; // reddit : le premier de blocks
  ratio?: Ratio;          // reddit seulement
  blocks?: RedditBlock[]; // reddit seulement, vide si allowed
}
```

Types ajoutés :

```ts
type Ratio = { count: number; required: 15 }
type RedditBlock =
  | 'ratio-below-required' | 'rules-unread' | 'self-promotion-forbidden'
  | 'karma-below-minimum' | 'karma-unknown'
type Pause = { until: string; reason: string; removedOn: string } // reason, removedOn : le retrait le plus récent
type SubredditView = PlaceView & { pause: Pause | null }

type RedditAccount = {
  username: string;
  ageDays: number;
  karma: { posts: number; comments: number };
  shadowban: ShadowbanCheck | null; // null : jamais contrôlé
  updatedAt: string;
}
type RedditAccountInput // RedditAccount sans updatedAt, shadowban facultatif
type ShadowbanCheck = { checkedAt: string; visibleLoggedOut: boolean } // false : shadowban détecté

type ModerationRemovalAction = {
  type: 'moderation-removal';
  placeId: number;
  removedOn: string; // YYYY-MM-DD
  reason: string;    // texte libre, non vide
  until?: string;    // YYYY-MM-DD, défaut removedOn + 14 jours
}
```

Nouvelles routes :

- `GET /api/reddit/account` : 200 `RedditAccount` ; 404 `reddit-account-unknown` avant le premier dépôt.
- `POST /api/reddit/account` : corps `RedditAccountInput`, déposé par Claude Code. 200 `RedditAccount` ; 400 `invalid-reddit-account`.
- `GET /api/reddit/subreddits` : 200 `{ subreddits: SubredditView[] }`, tous les lieux `reddit`, triés par clé.

Routes de `forum-reply` modifiées :

- `GET /api/places/{id}` et `TaskView.place` : pour un lieu `reddit`, `verdict` vient de la `VerdictRule` de `reddit` et porte `ratio` et `blocks`. Seule porte du verdict.
- `POST /api/tasks/{id}/results`, `ThreadRead.rules` sur un lieu `reddit` : `selfPromotion` obligatoire, sinon 400 `invalid-result` ; `minCommentKarma` et `charter` facultatifs.
- `POST /api/tasks` sur un lieu en pause : 409 `{ error: 'place-paused', until }`. Une clé de lieu inconnue qui se normalise par `threadKey` en `reddit.com/r/<nom>` crée un lieu `reddit`.
- `GET /api/tasks` : la file exclut les tâches d'un lieu en pause.
- `GET /api/places?platform=reddit` et `GET /api/style-examples?platform=reddit` sont acceptés.
- `POST /api/actions`, nouveau type `moderation-removal` : 201 `Action` ; 404 `place-not-found` ; 400 `not-a-subreddit`, `resume-date-in-past`, `removal-date-in-future`, `invalid-action`. Refusé : rien n'est stocké, ni l'action ni le retrait.
- La confirmation `published` et le résultat `published` de `forum-reply` ne changent pas : le ratio lit la publication qu'ils produisent.

### library API of package `places` in app `ninja` — modified

Path : `apps/ninja/server/src/places`. Client code : `tasks`, package `http`, `server/src/main.ts`. `VerdictRule`, `PlaceBook` et `PlaceBookDeps` gardent leur signature de `forum-reply` ; `Platform` gagnant `'reddit'`, `PlaceBookDeps.rules`, de type `Record<Exclude<Platform, 'forum'>, VerdictRule>`, exige `{ reddit: VerdictRule }`.

```ts
type Place, PlaceRules, AccountCounters, LinkVerdict, VerdictReason, PlaceView, Platform
type VerdictRule, PlaceBook, PlaceBookDeps // de forum-reply, inchangés
```

- `PlaceBook.ensure(key)` crée un lieu `reddit` quand la clé normalisée est `reddit.com/r/<nom>` (deux segments de chemin, le premier `r`), un lieu `forum` sinon. Même règle pour une clé du seed.
- `PlaceBook.recordRules` refuse des règles sans `selfPromotion` sur un lieu `reddit` (`invalid-result`).

### library API of package `tasks` in app `ninja` — modified

Path : `apps/ninja/server/src/tasks`. Client code : `reddit` (`PublicationLog`, `PlacePauses`), `server/src/main.ts`.

```ts
type Queryable // package db
type PlacePublication = { taskId: number; publishedAt: string; hasLink: boolean }

interface PublicationLog {
  /** one entry per published task of the place, its last found version, publishedAt ascending */
  byPlace(placeId: number): Promise<PlacePublication[]>;
}

interface PlacePauses {
  pausedPlaceIds(): Promise<number[]>;
  /** undefined when the place is not paused today */
  of(placeId: number): Promise<{ until: string } | undefined>;
}

interface TasksDeps {
  pool: Pool;
  places(db: Queryable): PlaceBook;
  pauses: PlacePauses;
}

interface TasksPackage {
  // … createTasks, threadKey : forum-reply
  createPublicationLog(db: Queryable): PublicationLog;
}
```

`publishedAt` est la date du dépôt de la première version trouvée, celle où le message est compté ; `hasLink` suit la dernière version trouvée. `TaskQueue.open` exclut les lieux de `pausedPlaceIds` ; `TaskQueue.create` lève `place-paused` avec `until`, après `PlaceBook.ensure`.

### library API of package `reddit` in app `ninja` — new

Path : `apps/ninja/server/src/reddit`, point d'entrée `index.ts`. Client code : package `http`, `server/src/main.ts`.

```ts
type Place, VerdictRule // package places
type PublicationLog     // package tasks
type Ratio, RedditBlock, Pause, RedditAccount, RedditAccountInput, ModerationRemovalAction
type RemovalRejected = { code: 'not-a-subreddit' | 'resume-date-in-past' | 'removal-date-in-future' }
type Reddit = { verdictRule: VerdictRule; pauses: Pauses; accounts: RedditAccounts }

interface Pauses {
  pausedPlaceIds(): Promise<number[]>;
  /** undefined when the place is not paused today */
  of(placeId: number): Promise<Pause | undefined>;
  /** throws RemovalRejected; returns the resulting pause */
  report(place: Place, removal: ModerationRemovalAction): Promise<Pause>;
}

interface RedditAccounts {
  read(): Promise<RedditAccount | null>;
  write(input: RedditAccountInput): Promise<RedditAccount>;
}

interface RedditDeps { pool: Pool; publications: PublicationLog; today: () => string }
interface RedditPackage {
  createReddit(deps: RedditDeps): Reddit;
}
```

- `Pauses` satisfait `PlacePauses` de `tasks`.
- `moderation-removal` : la route résout le lieu par `PlaceBook.view` (404 `place-not-found`), appelle `report`, puis publie l'action, comme `task-skip` de `forum-reply` ; `ActionStore.add` ouvre sa propre transaction et ne rejoint pas celle d'un appelant. Un refus de `report` arrête tout avant la publication.
- La `VerdictRule` de `reddit` lit sur le pool, hors de la transaction de l'appelant : dans `ReplyResults.deposit`, elle voit les publications déjà validées, donc le ratio d'avant la version déposée (R-REDDITRATIO-25).

Client code, dans `server/src/main.ts` :

```ts
import { createPublicationLog, createTasks } from './tasks/index.ts';
import { createPlaceBook } from './places/index.ts';
import { createReddit } from './reddit/index.ts';

const reddit = createReddit({ pool, publications: createPublicationLog(pool), today: clock.today });
const placesOn = (db: Queryable) => createPlaceBook({ db, rules: { reddit: reddit.verdictRule } });
const tasks = createTasks({ pool, places: placesOn, pauses: reddit.pauses });
const app = buildServer({ tasks, places: placesOn(pool), reddit, /* … */ });
```

### library API of package `http` in app `ninja` — modified

Path : `apps/ninja/server/src/http`. Client code : `server/src/main.ts`, les specs.

```ts
type ServerConfig = {
  reddit: Reddit;
  // … tasks, places, sites, styleExamples : forum-reply ; loop, pool… : ninja-skeleton
}
```

### library API of package `reddit` in package `ui` — new

Path : `apps/ninja/ui/src/reddit`. Client code : `ui/src/main.tsx`, qui le rend dans la coquille quand l'onglet Reddit est choisi, comme `ForumsTab`.

```ts
interface RedditUiPackage {
  /** the account header, the queue with the ratio gauge, « En pause » and the removal form; talks to /api only */
  RedditTab(): JSX.Element;
}
```

## Technical Constraints

- Dates de calendrier `YYYY-MM-DD`, le jour courant pris en `Europe/Paris` par l'horloge injectée (`today`) : le conteneur tourne en UTC, et les tests fixent le jour.
- Aucun planificateur : la reprise d'une pause est une lecture au jour courant, pas un job.
- Une migration après celles de `forum-reply` crée une table du compte Reddit (une ligne) et une table des retraits (lieu, date du retrait, raison, date de reprise, création). Ni ratio ni pause stockés.
- Une action `moderation-removal` réveille le long-poll de Claude Code comme toute action ; Claude Code n'en fait rien.
- UI : primitives du design system selon `forum-reply` (BR-PYRAMID-6) ; `check:style` s'applique à `ui/src/reddit`.

## Requirements

### Ratio

- R-REDDITRATIO-01 : Le ratio d'un lieu `reddit` est le nombre de `PlacePublication` sans lien après la dernière avec lien, plafonné à 15 ; calculé à chaque lecture depuis `PublicationLog`, jamais stocké ni corrigé à la main. Un subreddit sans publication est à 0.
- R-REDDITRATIO-02 : Une publication avec lien (une adresse http ou https dans la dernière version trouvée, règle de `forum-reply`) remet le ratio à 0, quel que soit son niveau.
- R-REDDITRATIO-03 : Une tâche compte au plus une publication : une version introuvable n'en donne aucune, une version reconfirmée remplace celle de la tâche à sa place dans l'ordre, et le ratio se recalcule sur elle.
- R-REDDITRATIO-04 : Un retrait signalé ne change pas le ratio ; une publication pendant une pause est comptée.
- R-REDDITRATIO-05 : `required` vaut 15, constante du serveur renvoyée par l'API ; l'UI ne la recode pas.

### Verdict de lien

- R-REDDITRATIO-21 : Sur un lieu `reddit`, la règle du seuil de messages de `forum-reply` ne s'applique pas ; `allowed` est vrai si et seulement si `blocks` est vide, et `reason` est le premier de `blocks`.
- R-REDDITRATIO-22 : `blocks` contient, dans cet ordre : `ratio-below-required` si le ratio est sous 15 ; `rules-unread` si `rulesReadAt` est absent ; `self-promotion-forbidden` si `selfPromotion` vaut `forbidden` (`conditional` ne bloque pas, `charter` s'affiche) ; `karma-below-minimum` si `minCommentKarma` dépasse le karma de commentaires de l'en-tête ; `karma-unknown` si `minCommentKarma` est non nul et qu'aucun compte n'a été déposé, une règle inconnue n'étant pas une permission.
- R-REDDITRATIO-23 : Libellés des `blocks` dans l'UI : « sans lien aujourd'hui », « règles non lues », « autopromotion interdite », « karma minimum non atteint », « karma du compte inconnu ».
- R-REDDITRATIO-24 : `GET /api/places/{id}`, la vue de tâche et `GET /api/reddit/subreddits` rendent le verdict de `PlaceBook.view`, donc de la même `VerdictRule` : un seul calcul.
- R-REDDITRATIO-25 : `brokeVerdict` (`forum-reply`) se calcule sur un lieu `reddit` avec le verdict d'avant la publication : un lien publié sous 15 sur 15 l'enfreint.
- R-REDDITRATIO-26 : Une clé de lieu inconnue, collée ou du seed, que `threadKey` normalise en `reddit.com/r/<nom>` (R-FORUMREPLY-09) crée un lieu `reddit` sans règle : `https://www.reddit.com/r/<nom>/` et `reddit.com/r/<nom>` désignent le même lieu. L'UI l'affiche `r/<nom>`. Le lien final porte `utm_medium=reddit` et `utm_source=reddit.com/r/<nom>`.

### Pause

- R-REDDITRATIO-41 : `moderation-removal` n'est accepté que sur un lieu `reddit`, avec une date de retrait au plus aujourd'hui et une raison non vide.
- R-REDDITRATIO-42 : La date de reprise vaut par défaut la date du retrait plus 14 jours ; une date de reprise avant aujourd'hui est refusée, qu'elle soit saisie ou calculée.
- R-REDDITRATIO-43 : Un lieu est en pause au jour J si un de ses retraits a une date de reprise après J. `Pause.until` est la plus lointaine de ces dates ; `reason` et `removedOn` sont ceux du retrait le plus récent.
- R-REDDITRATIO-44 : La file exclut les tâches ouvertes d'un lieu en pause ; elles y reviennent le jour de la reprise. Passer une tâche reste possible pendant la pause, et une tâche passée ne revient pas.
- R-REDDITRATIO-45 : `POST /api/tasks` sur un lieu en pause répond 409 avec la date de reprise.

### En-tête du compte

- R-REDDITRATIO-61 : Un seul compte Reddit. `POST /api/reddit/account` valide `username` non vide, `ageDays` entier positif ou nul, karma entiers (négatifs admis) ; il remplace nom, âge et karma, et un `shadowban` absent garde le contrôle précédent.
- R-REDDITRATIO-62 : Trois états du contrôle shadowban : `null` jamais contrôlé, `visibleLoggedOut: true` réussi, `false` détecté. Un shadowban détecté ne change ni la file ni le verdict.
- R-REDDITRATIO-63 : Le dépôt de l'en-tête suit une routine du README de Claude Code, sans type d'action nouveau : à la première tâche Reddit du jour, Claude Code lit l'âge et le karma et les dépose ; il contrôle le shadowban hors connexion quand le dernier contrôle date de plus de 7 jours.

### Interface

- R-REDDITRATIO-81 : L'en-tête de l'onglet Reddit reprend le prototype : « u/<nom> · compte de N ans », « Karma : P posts · C commentaires », « Shadowban : contrôlé il y a N j, visible hors connexion » avec ✓ ; « Shadowban : détecté le <date> » en alerte ; « Shadowban : jamais contrôlé » ; un compte inconnu (404) le dit.
- R-REDDITRATIO-82 : La tâche d'un subreddit montre la jauge de `required` segments et le texte du prototype (« N contributions sans lien depuis ton dernier lien ici. Il en faut 15 : encore M avant le prochain. », ou « 15 / 15 contributions sans lien : ratio atteint, un lien est possible dans cette réponse. »), l'étiquette « lien possible », « sans lien aujourd'hui » (ratio seul bloquant) ou « sans lien », et une ligne par élément de `blocks`.
- R-REDDITRATIO-83 : La section « En pause » liste chaque subreddit en pause : `r/<nom>`, raison, « reprise possible le <date> ».
- R-REDDITRATIO-84 : Sous « En pause », un bouton « signaler un retrait » ouvre un formulaire : subreddit (liste de `GET /api/reddit/subreddits`), date du retrait (aujourd'hui par défaut), raison, date de reprise préremplie à 14 jours ; il poste `moderation-removal`. Une erreur 400 s'affiche sur le champ en cause.

## Acceptance Criteria

- AC-REDDITRATIO-1 : Given un subreddit au ratio 9 sur 15, When Nicolas confirme un commentaire publié sans lien, Then le ratio passe à 10 sur 15 et le brouillon de la tâche suivante dans ce subreddit reste sans lien
- AC-REDDITRATIO-2 : Given un subreddit à 15 sur 15 dont les règles permettent le lien, When Claude prépare un brouillon, Then la tâche annonce « lien possible » et le brouillon peut porter la page cible avec UTM
- AC-REDDITRATIO-3 : Given un commentaire avec lien publié et confirmé, y compris sous 15 sur 15 (ratio 6 par exemple), When les compteurs se mettent à jour, Then le ratio du subreddit repart à 0 sur 15 et les compteurs de compte comptent un message avec lien
- AC-REDDITRATIO-4 : Given un subreddit à 15 sur 15 dont les règles interdisent l'autopromotion, dont le karma minimum n'est pas atteint ou dont les règles n'ont jamais été lues, When la tâche s'affiche, Then elle reste sans lien et nomme chaque règle bloquante
- AC-REDDITRATIO-5 : Given un commentaire retiré par la modération, When Nicolas le signale, Then le subreddit passe en pause jusqu'à la date de reprise, ses tâches ouvertes sortent de la file, rien n'y est reproposé avant cette date, et la raison et la date s'affichent dans « En pause »
- AC-REDDITRATIO-6 : Given un compte Reddit connu, When l'écran Reddit s'affiche, Then l'en-tête montre l'âge du compte, le karma et le dernier contrôle du shadowban ; un contrôle réussi, un contrôle positif et un contrôle absent s'affichent de trois façons distinctes
- AC-REDDITRATIO-7 : Given les cas limites, When ils sont rejoués, Then un ratio déjà à 15 reste à 15 sans lien ; une pause arrivée à sa date de reprise rend le subreddit à la file avec ses tâches encore ouvertes ; une publication sans lien dans un subreddit en pause est comptée mais ne lève pas la pause ; un subreddit jamais visité démarre à 0 sur 15 ; un second retrait garde la date de reprise la plus lointaine ; un retrait signalé laisse le ratio inchangé ; un double « j'ai publié » ou une version publiée introuvable ne bouge pas le ratio ; une date de reprise passée est refusée

Edge cases to test:

- Ratio à 15, publication sans lien : reste à 15, lien toujours possible.
- Ratio à 6, publication avec lien : 0 sur 15, `brokeVerdict` vrai.
- 15 sur 15 avec autopromotion interdite et karma insuffisant : les deux règles nommées.
- 15 sur 15, règles jamais lues : « règles non lues ».
- Karma minimum exigé, aucun compte déposé : « karma du compte inconnu ».
- Dernière publication reconfirmée avec un lien ajouté : le ratio repart à 0 ; lien retiré : le ratio se recalcule sans lui.
- Second retrait pendant la pause, date de reprise plus proche : la date la plus lointaine reste, la raison affichée est la nouvelle.
- Jour de la reprise : les tâches ouvertes reviennent, une tâche passée pendant la pause ne revient pas.
- Nouvelle tâche sur un subreddit en pause : refusée avec la date de reprise.
- Retrait ancien dont la reprise par défaut est déjà passée : refusé.
- Shadowban détecté : alerte, file et verdict inchangés.
- Clé collée `https://www.reddit.com/r/<nom>/`, puis `reddit.com/r/<nom>` : un seul lieu `reddit`.

## Dependencies

- Depends on : `forum-reply` (packages `places` et `tasks`, `VerdictRule`, `PlaceBookDeps.rules`, `TasksDeps`, `threadKey`, `ThreadRead.rules`, confirmation `published`, file, `POST /api/tasks`, `GET /api/places/{id}`), `ninja-skeleton` (serveur, package `actions`, migrations, coquille de l'UI), `ninja-deploy` (auth des routes).
