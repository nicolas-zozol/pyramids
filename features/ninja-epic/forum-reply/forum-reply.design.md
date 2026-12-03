---
lastUpdate: '2026-12-03'
feature: forum-reply
infix: FORUMREPLY
status: APPROVED
statusDate: '2026-12-03'
sources: '[story](forum-reply.story.md), [brainstorm](forum-reply.brainstorm.md), [epic](../ninja.epic.md), [ninja-skeleton](../ninja-skeleton/ninja-skeleton.design.md)'
---

# Design: répondre à un fil de forum

Status note: validated by boss atw

## Goal

Le serveur de `apps/ninja` gagne la tâche `reply` et sa file, les sites et les lieux, le verdict de lien, le brouillon avec sa page cible, la version publiée avec son diff au mot, les compteurs et les exemples de style. Les résultats de Claude Code se rattachent désormais à une tâche. L'UI gagne les planches « répondre à un fil » et « j'ai publié » du canvas « Ninja ». Claude Code lit, rédige et relit dans le navigateur, et dépose tout en REST. Le pourquoi : [story](forum-reply.story.md).

## Boundaries

```
  Nicolas ──→ package ui ──(HTTP /api)──┐
  Claude Code ──(HTTP /api)─────────────┤
                                        ↓
              package http [modified]
                 │ library
                 ├─→ package actions [modified]
                 ├─→ package tasks [new] ──→ places, sites, word-diff
                 ├─→ package places [new]
                 ├─→ package sites [new] ──(HTTP: sitemap)──→ published sites
                 ├─→ package style-examples [new] ──→ tasks
                 └─→ package word-diff [new]
  actions, tasks, places, sites, style-examples ──(SQL)──→ Postgres
```

`tasks`, `places`, `sites`, `style-examples` et `word-diff` sont des packages de `apps/ninja/server/src`, à côté de `actions`, `db` et `http` de `ninja-skeleton`, chacun avec son point d'entrée `index.ts`. `server/src/main.ts` les construit, charge le seed après les migrations et avant l'écoute, et les passe à `buildServer`. `ui` n'atteint que l'API HTTP et n'importe aucun code de `server` : il redéclare les types HTTP qu'il lit. Aucun module nouveau (BR-PYRAMID-12).

### HTTP API of app `ninja` — modified

Client code : package `ui`, Claude Code. Corps JSON ; une erreur répond `{ "error": "<code>" }`, le code en kebab-case. Les routes de `ninja-skeleton` gardent leur contrat, sauf les deux routes de résultats : leur `{id}` est l'identifiant d'une tâche, plus celui d'une action.

Types :

```ts
type Platform = 'forum'                     // reddit-ratio ajoute 'reddit'
type TaskState = 'open' | 'published' | 'skipped'
type SkipReason = 'too-old' | 'answered' | 'off-topic' | 'tomorrow' | 'thread-gone'

type Site = { id: string; name: string; profile: string; sitemapUrl: string; /* … utmCampaign */ }
type Place = { id: number; key: string; platform: Platform; rules?: PlaceRules; rulesReadAt?: string }
type PlaceRules = { linkAfterMessages?: number; dofollowCheckedOn?: string; charter?: string }
type AccountCounters = { messages: number; messagesWithLink: number; lastMessageAt?: string }
type LinkVerdict = { allowed: boolean; reason?: 'unknown-rule' | 'threshold-not-reached' }
type PlaceView = { place: Place; counters: AccountCounters; verdict: LinkVerdict }

type Task = { id: number; threadUrl: string; siteId: string; placeId: number; state: TaskState; /* … type 'reply', skipReason, snoozedUntil, createdAt */ }
type TaskView = { task: Task; site: Site; place: PlaceView; reply: ReplyState }
type ReplyState = { thread?: ThreadRead; draft?: DraftView; publication?: Publication; lastPublishedRead?: { found: boolean; readAt: string } }
type DraftView = { text: string; targetUrl?: string; finalUrl?: string; noTarget?: 'sitemap-unreachable'; copiedAt?: string }
type Publication = { text: string; diff: TextDiff; hasLink: boolean; brokeVerdict: boolean; /* … messageUrl, note, readAt */ }
type TextDiff = { retouchedPct: number; ops: { op: 'same' | 'removed' | 'added'; text: string }[] }
type StyleExample = { id: number; platform: Platform; text: string; taskId: number; createdAt: string }
```

Résultats déposés par Claude Code ; le corps nomme l'action à laquelle il répond (`{ actionId } & ReplyResult`) :

```ts
type ThreadRead = { kind: 'thread'; found: boolean; text: string; ask: string; rules?: PlaceRules }
type Draft = { kind: 'draft'; text: string; targetUrl?: string; noTarget?: 'sitemap-unreachable' }
type PublishedRead = { kind: 'published'; found: boolean; text: string; messageUrl?: string; note?: string }
type ReplyResult = ThreadRead | Draft | PublishedRead
type TaskResult = { actionId: number; body: ReplyResult; createdAt: string }
```

Actions ajoutées à `POST /api/actions`, toutes avec `taskId` :

```ts
type ReplyAction =
  | { type: 'task-open'; taskId: number }       // création, ⌃J, ⌃K, ⌃O : Claude ouvre le fil, le lit et rédige s'il n'y a rien
  | { type: 'draft-request'; taskId: number }   // un nouveau brouillon avant publication
  | { type: 'published'; taskId: number }       // « j'ai publié » : Claude relit la version publiée
  | { type: 'task-skip'; taskId: number; reason: SkipReason }
```

Routes :

- `POST /api/tasks`, corps `{ threadUrl, siteId, placeKey }` : 201 `TaskView`. 400 `invalid-url` si l'URL n'est pas absolue en `http` ou `https` ; 404 `site-not-found` ; 422 `thread-outside-place` si l'URL normalisée ne commence pas par la clé du lieu ; 409 `task-exists` avec `taskId` si une tâche non passée existe pour ce fil. Clé de lieu inconnue : le lieu est créé.
- `GET /api/tasks` : 200 `{ tasks: Task[] }`, la file : tâches `open` non reportées, par date de création. `?state=published|skipped` rend les autres.
- `GET /api/tasks/{id}` : 200 `TaskView` ; 404 `task-not-found`.
- `POST /api/tasks/{id}/results`, corps `{ actionId } & ReplyResult` : 201 `TaskView`. 400 `invalid-result` ; 404 `task-not-found` ; 422 `action-not-of-task` quand l'action n'appartient pas à la tâche ; 409 `task-not-open` pour un brouillon sur une tâche publiée ou passée ; 409 `no-draft` pour une version publiée sans brouillon ; 422 `link-forbidden` pour un `targetUrl` sous un verdict interdit ; 422 `target-not-in-sitemap` ; 503 `sitemap-unreachable` quand la relecture du sitemap échoue, rien n'est stocké.
- `GET /api/tasks/{id}/results` : 200 `{ results: TaskResult[] }`, tous les résultats de la tâche dans l'ordre de dépôt ; 404 `task-not-found`.
- `GET /api/tasks/{id}/target-pages` : 200 `{ pages: { url, finalUrl }[] }`, le sitemap lu maintenant ; 409 `link-forbidden` ; 502 `sitemap-unreachable`.
- `POST /api/tasks/{id}/draft/copied` : 204, date la première copie du brouillon courant ; 409 `no-draft`.
- `GET /api/sites` : 200 `{ sites: Site[] }`. `GET /api/places?platform=forum` : 200 `{ places: Place[] }`.
- `GET /api/places/{id}` : 200 `PlaceView` ; 404 `place-not-found`.
- `PATCH /api/places/{id}/counters`, corps `AccountCounters` : 200 `PlaceView`, verdict recalculé ; 400 `invalid-counters` (entier négatif, `messagesWithLink` > `messages`) ; 404.
- `POST /api/style-examples`, corps `{ taskId }` : 201 `StyleExample`, 200 s'il existe déjà pour la tâche ; 409 `no-publication`.
- `GET /api/style-examples?platform=forum` : 200 `{ examples: StyleExample[] }`, au plus trois, les plus récents d'abord ; 400 `invalid-platform`.
- `POST /api/actions` : les types ci-dessus en plus d'`open-url` ; 404 `task-not-found` et rien n'est publié. `task-skip` passe d'abord la tâche, puis publie l'action ; 409 `task-not-open` sur une tâche publiée, rien n'est publié. `published` sur une tâche sans brouillon : 409 `no-draft`.

Client code, Claude Code réveillé par `{ "id": 42, "type": "task-open", "taskId": 7 }` :

```sh
curl -s "$NINJA/api/tasks/7"                          # fil, site, lieu, verdict, état
# … lit le fil en entier dans Chrome …
curl -s -X POST "$NINJA/api/tasks/7/results" -H 'content-type: application/json' \
  -d '{"actionId":42,"kind":"thread","found":true,"text":"…","ask":"…","rules":{"linkAfterMessages":20}}'
curl -s "$NINJA/api/style-examples?platform=forum"
curl -s "$NINJA/api/tasks/7/target-pages"             # seulement si verdict.allowed
curl -s -X POST "$NINJA/api/tasks/7/results" -H 'content-type: application/json' \
  -d '{"actionId":42,"kind":"draft","text":"…","targetUrl":"https://robusta.build/…"}'
```

### library API of package `actions` in app `ninja` — modified

Path : `apps/ninja/server/src/actions`. Client code : package `http`, `server/src/main.ts`.

```ts
type ReplyAction // de l'API HTTP
type NewAction = { type: 'open-url'; url: string } | ReplyAction
type Action = NewAction & { id: number; createdAt: string }
```

- `parseNewAction` accepte les quatre types de `ReplyAction` ; il valide la forme, `http` vérifie que la tâche existe avant `publish`.
- `ActionStore` et `ActionLoop` perdent `addResult` et `resultsOf` : un résultat appartient à une tâche, et `tasks` l'écrit et le relit. Les autres fonctions ne changent pas.
- `open-url` reste une action du spike, sans tâche ; elle ne reçoit plus de résultat.

### library API of package `tasks` in app `ninja` — new

Path : `apps/ninja/server/src/tasks`. Client code : package `http`, package `style-examples` ; `source-visit` y ajoute la tâche `visit` et lit les tâches d'un fil.

```ts
type Task, TaskView, TaskResult, NewReplyTask, ReplyResult, SkipReason

interface TaskQueue {
  /** creates the place when its key is unknown */
  create(input: NewReplyTask): Promise<TaskView>;
  /** the queue: open and not snoozed, oldest first */
  open(): Promise<Task[]>;
  view(taskId: number): Promise<TaskView | undefined>;
  /** every task of a thread, the URL normalized first */
  byThread(threadUrl: string): Promise<Task[]>;
  skip(taskId: number, reason: SkipReason): Promise<Task>;
}

interface ReplyResults {
  /** the action must belong to the task; counts the message once per task, in one transaction */
  deposit(taskId: number, actionId: number, result: ReplyResult): Promise<TaskView>;
  /** deposit order; undefined when the task is unknown */
  results(taskId: number): Promise<TaskResult[] | undefined>;
}
```

Une erreur porte le `code` de la réponse HTTP (`task-not-found`, `action-not-of-task`, `link-forbidden`…) ; les routes le traduisent en statut.

### library API of package `places` in app `ninja` — new

Path : `apps/ninja/server/src/places`. Client code : `tasks`, package `http` ; `reddit-ratio` ajoute la règle d'un subreddit à `VerdictRule`.

```ts
type Place, PlaceRules, AccountCounters, LinkVerdict, PlaceView

interface PlaceBook {
  view(placeId: number): Promise<PlaceView | undefined>;
  setCounters(placeId: number, counters: AccountCounters): Promise<PlaceView>;
  /** replaces the rules read from the charter and dates them */
  recordRules(placeId: number, rules: PlaceRules): Promise<void>;
}

interface VerdictRule {
  verdict(place: Place, counters: AccountCounters): LinkVerdict;
}
```

### library API of package `sites` in app `ninja` — new

Path : `apps/ninja/server/src/sites`. Client code : `tasks`, package `http`, `server/src/main.ts`.

```ts
type Site

interface SiteBook {
  /** upserts the seed sites, creates the missing seed places; throws naming the bad entry */
  loadSeed(path: string): Promise<void>;
  list(): Promise<Site[]>;
  /** the <loc> URLs of the published sitemap, fetched now; throws sitemap-unreachable */
  pagesOf(siteId: string): Promise<string[]>;
  /** targetUrl with the UTM of the site and the place */
  finalUrl(site: Site, place: Place, targetUrl: string): string;
}
```

### library API of package `style-examples` in app `ninja` — new

Path : `apps/ninja/server/src/style-examples`. Client code : package `http`.

```ts
type StyleExample, Platform

interface StyleExamples {
  /** copies the task's published version; one example per task */
  keep(taskId: number): Promise<{ example: StyleExample; created: boolean }>;
  /** at most three, newest first */
  latest(platform: Platform): Promise<StyleExample[]>;
}
```

### library API of package `word-diff` in app `ninja` — new

Path : `apps/ninja/server/src/word-diff`. Sans état, sans base.

```ts
type TextDiff

interface WordDiffer {
  compare(draft: string, published: string): TextDiff;
}
```

### library API of package `http` in app `ninja` — modified

Path : `apps/ninja/server/src/http`. Client code : `server/src/main.ts`, les specs. Les routes de résultats passent d'`ActionLoop` à `ReplyResults`.

```ts
type ServerConfig = {
  tasks: TaskQueue & ReplyResults;
  places: PlaceBook;
  sites: SiteBook;
  styleExamples: StyleExamples;
  // … loop, longPollTimeoutMs, pool, uiDirectory, logStream : ninja-skeleton
}
```

### library API of package `shell` in package `ui` — modified

Path : `apps/ninja/ui/src/shell`. Client code : `ui/src/main.tsx`.

```ts
type ShellProps = {
  children: ReactNode; // the content area of the current tab
  // … platform, today, onSelect : ninja-skeleton
}
```

### library API of package `forums` in package `ui` — new

Path : `apps/ninja/ui/src/forums`. Client code : `ui/src/main.tsx`.

```ts
interface ForumsPackage {
  /** the queue, the creation form, the active task and the confirmation; talks to /api only */
  ForumsTab(): JSX.Element;
}
```

Client code, dans `ui/src/main.tsx` :

```tsx
import { ForumsTab } from './forums/index.ts';
import { Shell } from './shell/index.ts';

root.render(
  <Shell platform={platform} today={new Date()} onSelect={select}>
    {platform === 'forums' ? <ForumsTab /> : null}
  </Shell>,
);
```

## Technical Constraints

- Serveur : Node 22.18, Fastify 5 et `pg`, comme `apps/api` ; disposition des dossiers, migrations et specs selon `ninja-skeleton` (base `ninja_test`, identifiants `integer`).
- Migration `0003_reply.sql` de `server/migrations` : crée `site`, `place`, `task`, `style_example` ; ajoute `task_id` à `action`, nullable (`open-url` n'a pas de tâche) ; supprime les lignes d'`action_result` dont l'action n'a pas de tâche, données du spike, puis y ajoute `task_id` obligatoire. Une contrainte de la base garantit que l'action d'un résultat appartient à sa tâche.
- Sitemap : `fetch` de Node avec `AbortSignal.timeout(5000)` pour toute la lecture, redirections suivies, un niveau de `<sitemapindex>` dans le même délai, corps plafonné à 5 Mo. Aucune dépendance ajoutée pour lire `<loc>`. Aucun cache : `target-pages` et le dépôt d'un brouillon avec `targetUrl` relisent chacun le sitemap. En test, le sitemap est servi par un serveur HTTP local du test.
- Comptage : `deposit` d'une version publiée verrouille la ligne de la tâche (`SELECT … FOR UPDATE`) ; deux dépôts simultanés ne comptent qu'un message.
- « À reprendre demain » : minuit du lendemain, fuseau `Europe/Paris`.
- Seed : un fichier JSON versionné dans `apps/ninja/server/`, copié dans l'image Docker. Les fiches de site sont écrites par Nicolas ; les données du canvas ne sont jamais reprises. Un seed invalide arrête le démarrage, une ligne sur stderr qui nomme l'entrée, exit 1, comme les autres échecs de démarrage de `ninja-skeleton`.
- Copie : `navigator.clipboard.writeText`, qui exige un contexte sécurisé : `localhost` en local, HTTPS en prod.
- UI : React et Vite selon `ninja-skeleton`, primitives `SkButton`, `SkTag`, `SkCallout`, `SkInput` de `@robusta/pyramids-design-system`, aucune couleur ni espacement hors du design system (BR-PYRAMID-6) ; `check:style` s'applique à `ui/src/forums`.
- Contenu non fiable : le texte du fil et la version publiée sont stockés et rendus en nœuds texte React, jamais par `dangerouslySetInnerHTML`, jamais transformés en liens cliquables.

## Requirements

Tâche et file :

- R-FORUMREPLY-01 : `POST /api/tasks` crée une tâche `reply` ouverte ; l'URL du fil est normalisée (sans fragment, sans `utm_*`, `fbclid`, `gclid`) avant tout contrôle et tout stockage.
- R-FORUMREPLY-02 : une seule tâche non passée par fil normalisé ; une seconde création répond 409 avec l'identifiant de la tâche existante.
- R-FORUMREPLY-03 : l'URL normalisée du fil commence par la clé du lieu, sinon 422 ; une clé inconnue crée un lieu `forum` sans règle, compteurs à 0.
- R-FORUMREPLY-04 : la file est la liste des tâches `open` dont `snoozedUntil` est absent ou passé, de la plus ancienne à la plus récente.
- R-FORUMREPLY-05 : `task-skip` enregistre la raison sur la tâche et la passe à `skipped` ; `tomorrow` la laisse `open` avec `snoozedUntil` au lendemain.
- R-FORUMREPLY-06 : chaque action de la story porte `taskId` ; une tâche inconnue refuse l'action et rien n'est publié.
- R-FORUMREPLY-07 : `{id}` de `POST` et `GET /api/tasks/{id}/results` est l'identifiant d'une tâche ; un résultat nomme l'action à laquelle il répond (`actionId`), qui doit appartenir à la tâche.
- R-FORUMREPLY-08 : une action `open-url` ne reçoit plus de résultat ; la migration supprime les résultats du spike, rattachés à une action sans tâche.

Sites et lieux :

- R-FORUMREPLY-21 : au démarrage, le seed met à jour les sites (le seed gagne) et crée les lieux absents, sans jamais écraser règles ni compteurs ; un seed invalide empêche le démarrage et nomme l'entrée fautive.
- R-FORUMREPLY-22 : un `ThreadRead` qui porte `rules` remplace les règles du lieu et date leur lecture ; sans `rules`, le lieu ne change pas.
- R-FORUMREPLY-23 : un lieu a un seul jeu de compteurs, celui du compte de Nicolas ; `PATCH` les remplace et le verdict suit aussitôt.

Verdict de lien :

- R-FORUMREPLY-41 : verdict calculé à chaque lecture, jamais stocké : sans `linkAfterMessages`, interdit `unknown-rule` ; `messages` sous le seuil, interdit `threshold-not-reached` ; sinon permis.
- R-FORUMREPLY-42 : `GET /api/places/{id}` et la vue de tâche rendent le même verdict, par `VerdictRule`.

Brouillon et page cible :

- R-FORUMREPLY-61 : `target-pages` rend les URL `<loc>` du sitemap lu maintenant, chacune avec son lien final ; verdict interdit : 409 ; sitemap injoignable ou plus lent que 5 s : 502.
- R-FORUMREPLY-62 : un brouillon avec `targetUrl` exige un verdict permis et une URL égale à un `<loc>` du sitemap relu au dépôt ; sinon refusé, rien n'est stocké.
- R-FORUMREPLY-63 : `noTarget: 'sitemap-unreachable'` est stocké avec le brouillon et affiché ; `targetUrl` et `noTarget` ensemble : 400.
- R-FORUMREPLY-64 : lien final = `targetUrl` plus `utm_source` (la clé du lieu), `utm_medium` (la plateforme), `utm_campaign` (le site, depuis le seed), la requête existante conservée.
- R-FORUMREPLY-65 : un brouillon déposé sur une tâche `open` remplace le brouillon courant ; les précédents restent dans les résultats.
- R-FORUMREPLY-66 : `draft/copied` date la première copie du brouillon courant ; Claude Code la lit dans la vue de tâche pour choisir le message publié après elle.

Version publiée, diff et compteurs :

- R-FORUMREPLY-81 : un `PublishedRead` `found: false` est stocké, rien n'est compté, l'état de la tâche ne change pas ; l'UI le dit et laisse rejouer « j'ai publié ».
- R-FORUMREPLY-82 : la première version trouvée compte, dans une transaction : `messages` + 1, `messagesWithLink` + 1 si le texte contient `http://` ou `https://`, `lastMessageAt` à l'heure du dépôt, tâche `published`.
- R-FORUMREPLY-83 : `brokeVerdict` vaut vrai quand la version a un lien et que le verdict, calculé avec les compteurs d'avant ce message, est interdit.
- R-FORUMREPLY-84 : une version trouvée suivante remplace la publication et recalcule le diff, sans recompter le message ; `messagesWithLink` suit la présence d'un lien dans la dernière version.
- R-FORUMREPLY-85 : le diff compare le brouillon courant à la version publiée, mot par mot : mots séparés par les blancs, casse et ponctuation gardées, plus longue sous-suite commune.
- R-FORUMREPLY-86 : `retouchedPct` = arrondi de 100 × (retirés + ajoutés) / (mots du brouillon + ajoutés) ; 0 si les deux textes sont vides.

Exemples de style :

- R-FORUMREPLY-101 : `POST /api/style-examples` copie la publication de la tâche dans un exemple de la plateforme du lieu, même à 0 % ; un second appel rend l'exemple existant ; sans publication : 409.
- R-FORUMREPLY-102 : `latest` rend au plus trois exemples, les plus récents par date de création, ce qui existe quand il y en a moins.

Interface :

- R-FORUMREPLY-121 : l'onglet Forums, rendu par `ForumsTab` dans la zone de contenu de la coquille, montre la file et un formulaire de création : URL du fil collée, site, lieu existant ou nouvelle clé ; créer poste aussi `task-open`.
- R-FORUMREPLY-122 : la tâche active suit la planche « répondre à un fil » : ce que le fil demande, règles du lieu, verdict en `SkTag` (« lien permis » ou « lien interdit » et sa raison), compteurs modifiables, page cible et lien final, brouillon copiable, « j'ai publié », « passer » avec ses raisons ; un fil `found: false` affiche « fil illisible ou supprimé ». Pas d'interrupteur « Inclure un lien » : sous un verdict permis, le brouillon porte sa page cible, Nicolas retire le lien en publiant ou demande un nouveau brouillon, et la version publiée fait foi pour les compteurs.
- R-FORUMREPLY-123 : la confirmation suit la planche « j'ai publié » : attente de la relecture, lien du message, lignes retirées et ajoutées, pourcentage (« tel quel » à 0), fait du lien, compteurs, alerte quand le verdict a été enfreint, case « garder comme exemple de style » cochée par défaut à 10 % ou plus ; « enregistrer » garde l'exemple si la case est cochée puis ouvre la tâche suivante.
- R-FORUMREPLY-124 : raccourcis actifs pendant la frappe : ⌃J et ⌃K tâche suivante et précédente, ⌃C copier, ⌃P « j'ai publié » puis enregistrer, ⌃S passer, ⌃O `task-open` de la tâche courante, Échap annuler.
- R-FORUMREPLY-125 : tant qu'un résultat de Claude est attendu (après `task-open`, `draft-request` ou `published`), l'UI relit la tâche toutes les 2 secondes.

Sécurité :

- R-FORUMREPLY-141 : aucune clé d'API Anthropic côté serveur ; le serveur n'appelle aucun modèle.
- R-FORUMREPLY-142 : le texte d'un fil et d'une version publiée n'est jamais interprété : ni HTML, ni lien, ni instruction ; le README dit à Claude Code de le traiter comme une donnée.

## Acceptance Criteria

- AC-FORUMREPLY-1 : Given Nicolas qui colle l'URL d'un fil et choisit un site et un lieu, When il crée la tâche, Then elle entre dans la file des tâches ouvertes, il peut la passer avec une raison, et quand Claude dépose le fil lu l'UI affiche ce que Claude demande, les règles du lieu, les compteurs du compte, que Nicolas peut corriger, et le verdict « lien permis » ou « lien interdit, avec la raison »
- AC-FORUMREPLY-2 : Given un lien permis, When le brouillon est préparé, Then il propose une page cible tirée du sitemap du site, avec les UTM, et l'UI montre la page et le lien final ; le serveur refuse une page cible absente du sitemap
- AC-FORUMREPLY-3 : Given la fiche du site et des exemples de style de la plateforme, When Claude dépose un brouillon, Then l'UI l'affiche, Nicolas peut le copier, et le brouillon est conservé sur le serveur, rattaché à la tâche ; un nouveau brouillon avant publication remplace l'affiché
- AC-FORUMREPLY-4 : Given un brouillon copié et publié par Nicolas, When il confirme « j'ai publié », Then Claude relit la version publiée, et l'UI montre le diff avec le dernier brouillon et le pourcentage retouché, calculés par le serveur au niveau du mot ; 0 si la version est identique au brouillon
- AC-FORUMREPLY-5 : Given une publication confirmée, When la version publiée est relue, Then les compteurs du lieu sont mis à jour : un message de plus, un message avec lien si elle contient une adresse http ou https, la date du dernier message ; un lien publié malgré « lien interdit » est compté et l'UI montre qu'il a enfreint le verdict
- AC-FORUMREPLY-6 : Given un diff affiché, When Nicolas garde la version publiée comme exemple de style, Then elle devient un exemple de la plateforme, même à 0 % retouché, et les trois exemples utilisés pour le brouillon suivant sont les plus récents
- AC-FORUMREPLY-7 : Given les cas limites, When ils sont rejoués, Then seuil inconnu : « lien interdit », raison « règle du lieu inconnue », brouillon sans lien ; compte déjà actif dans le lieu avant Ninja : compteurs corrigés par Nicolas et utilisés par le verdict ; lien interdit : brouillon sans page cible ; moins de trois exemples de style, voire aucun : le brouillon part de la fiche du site seule ; fil illisible ou supprimé : la tâche le dit et Nicolas peut la passer ; sitemap injoignable : brouillon sans page cible, signalé ; version publiée introuvable : rien n'est compté et la confirmation reste rejouable ; double « j'ai publié » : un seul message compté ; publication modifiée puis reconfirmée : version remplacée, diff recalculé, message compté une fois ; plusieurs messages de Nicolas dans le fil : Claude relit le plus récent, publié après la copie du brouillon, et le dit dans son résultat

Edge cases to test:

- Compteurs exactement au seuil : lien permis.
- Seuil connu, puis une relecture de la charte sans seuil : le verdict repasse à « lien interdit », raison « règle du lieu inconnue ».
- Lien publié vers une page hors sitemap ou un autre site : compté comme message avec lien.
- Lien publié malgré « lien interdit » : compté, `brokeVerdict` affiché ; le verdict suivant utilise les compteurs à jour.
- Deux dépôts simultanés d'une version publiée trouvée : un seul message compté.
- Reconfirmation qui ajoute ou retire le lien : `messages` inchangé, `messagesWithLink` suit la dernière version.
- Version introuvable puis trouvée : comptée une fois, à la version trouvée.
- Nouveau brouillon après publication : refusé, le diff reste calculé contre le brouillon publié.
- Brouillon vide et version publiée vide : 0 % ; brouillon vide et version non vide : 100 %.
- Même fil collé deux fois, avec et sans fragment ou `utm_*` : une seule tâche.
- Fil passé, puis recollé : nouvelle tâche permise.
- « À reprendre demain » : absente de la file jusqu'à minuit, heure de Paris, puis de retour.
- Exemple de style gardé deux fois pour la même tâche : un seul exemple.
- Quatre exemples sur la plateforme : les trois plus récents ; un exemple d'une autre plateforme n'est jamais rendu.
- Base qui porte des résultats du spike : la migration les supprime, les actions `open-url` restent.

## Dependencies

- Depends on : `ninja-skeleton` (packages `actions`, `db`, `http`, `shell`, migrations, Postgres), donc `action-loop-spike`.
- Blocks : `source-visit` (tâche, file, passage, `TaskQueue.byThread`, résultats par tâche), `reddit-ratio` (`VerdictRule`, confirmation `published`, compteurs).
