---
lastUpdate: '2026-12-03'
feature: source-visit
infix: SOURCEVISIT
status: IMPLEMENTED
statusDate: '2026-12-04'
commit: '80aa6b3'
sources: '[story](source-visit.story.md), [brainstorm](source-visit.brainstorm.md), [epic](../ninja.epic.md), [design forum-reply](../forum-reply/forum-reply.design.md)'
---

# Design : visiter une source, les fils repérés deviennent des tâches

Status note: validated by boss atw

## Goal

Le serveur de `apps/ninja` tient la cadence des sources et la mémoire des fils : il ouvre une tâche `visit` quand une source est échue, reçoit de Claude Code les fils repérés (`kind: 'spotted'`), et applique les décisions de Nicolas (ajouter, ignorer, visite faite, passer). Un fil ajouté devient une tâche `reply` de `forum-reply`. Le pourquoi : [story](source-visit.story.md).

## Boundaries

Packages de `apps/ninja/server/src`. `http`, `db` et `main.ts` viennent de `ninja-skeleton` ; `tasks`, `places`, `sites` et le fichier de seed viennent de [`forum-reply`](../forum-reply/forum-reply.design.md), dont ce design reprend les noms.

```
  Arrow = depends on, labelled with the kind of API.

  package ui            Claude Code
      │ HTTP                │ HTTP
      ↓                     ↓
  ┌─ app ninja, apps/ninja/server/src ───────────────────────────┐
  │  http [modified] ──library──→ visits [new], tasks, places    │
  │  main.ts ──library──→ tasks, sites, visits (seed file)       │
  │  visits ──library──→ tasks [modified], places                │
  └──────────────────────────────────────────────────────────────┘
      │ SQL
      ↓
  Postgres: source, source_thread, visit, visit_thread [new]
```

`visits` dépend de `tasks` et `places`, jamais l'inverse : la vue d'une tâche et le routage d'une action selon le type de la tâche se composent dans `http`.

### HTTP API of app `ninja` — modified

Client code : package `ui`, Claude Code. Erreurs en `{ "error": "<code>" }`, code en kebab-case, comme `forum-reply`. Une requête refusée ne stocke rien, ni action ni résultat.

- `GET /api/tasks` : ouvre d'abord une tâche `visit` par source échue (R-SOURCEVISIT-01, 02), puis rend la file de `forum-reply` ; une tâche `visit` y figure comme toute tâche.
- `GET /api/tasks/{id}` : la `TaskView` de `forum-reply`. Une tâche `visit` porte `visit: VisitView` et pas de `reply` ; une tâche `reply` porte `origin: { sourceId, visitTaskId } | null`.
- `POST /api/actions`, `{ type: 'task-open', taskId }` de `forum-reply` sur une tâche `visit` (« lancer la visite », ⌃O) : Claude Code lit la vue de la visite et visite la source.
- `POST /api/tasks/{id}/results`, `{id}` identifiant de tâche, corps `{ actionId } & SpottedResult` : 201 `TaskView` avec `deposit: DepositOutcome`. 400 `invalid-result` (URL non absolue en `http` ou `https`, `replies` non entier positif ou nul, date non ISO 8601) ; 404 `task-not-found` ; 422 `action-not-of-task` ; 409 `not-a-visit`, `task-not-open`.
- `POST /api/actions`, trois types nouveaux. 201 avec l'`Action` créée (contrat du spike) ; 404 `task-not-found`, `thread-not-found` (fil inconnu ou non rattaché à cette visite).
  - `{ type: 'thread-add', taskId, threadId }` : 409 `not-spotted`, `task-not-open`, `task-exists` avec `taskId` (une tâche de réponse non passée existe pour ce fil).
  - `{ type: 'thread-ignore', taskId, threadId }` : 409 `not-spotted`, `task-not-open`.
  - `{ type: 'visit-done', taskId }` : 409 `not-a-visit`, `task-not-open`.
- `{ type: 'task-skip', taskId, reason }` de `forum-reply` s'applique à une tâche `visit` sans changer de contrat ; `SkipReason` gagne `forum-asleep` (« forum en sommeil ») et `visited-this-week` (« déjà passé cette semaine »). Effets sur la source : R-SOURCEVISIT-62, 63.
- `PATCH /api/sources/{id}`, corps `{ cadenceDays }`, entier ≥ 1 : 200 `Source` ; 400 `invalid-cadence` ; 404 `source-not-found`.

Types de corps :

```ts
type SpottedThread = {
  url: string;        // absolute http(s), as read by Claude
  title: string;
  replies: number;
  lastPostAt: string; // ISO 8601, the thread's last message
};

type SpottedResult = {
  kind: 'spotted';
  threads: SpottedThread[];  // may be empty
  forum?: { lastMessageAt: string; messagesLast30Days: number };
};

type DepositOutcome = {
  attached: number;
  skipped: { url: string; reason: 'out-of-scope' | 'ignored' | 'answered' }[];
};
```

Client code, Claude Code réveillé par `{ "id": 57, "type": "task-open", "taskId": 12 }` :

```bash
curl -s "$NINJA/api/tasks/12"   # source, rubriques, verdict, fils déjà rattachés
# … ouvre les rubriques et lit les fils des 7 derniers jours dans Chrome …
curl -sf -X POST "$NINJA/api/tasks/12/results" -H 'content-type: application/json' \
  -d '{"actionId":57,"kind":"spotted","threads":[{"url":"https://forum.example/viewtopic.php?t=2210",
       "title":"Colle sans solvant ?","replies":0,"lastPostAt":"2026-12-02T18:04:00Z"}],
       "forum":{"lastMessageAt":"2026-12-03T09:40:00Z","messagesLast30Days":186}}'
```

### library API of package `visits` in app `ninja` — new

Path : `apps/ninja/server/src/visits`. Client code : package `http`, `server/src/main.ts`. `main.ts` appelle `createVisits` une fois, avec le `Tasks` rendu par `createTasks`. Chaque écriture ouvre sa transaction sur `pool`, y verrouille la source et y prend `tasks.createTaskQueue(client)` et `places(client)` ; de `tasks/index.ts`, `visits` n'importe que `threadKey` et des types.

Types :

```ts
type Day = string; // 'YYYY-MM-DD', Europe/Paris
type Queryable;                  // package db
type Tasks, SkipReason;          // package tasks
type PlaceBook;                  // package places

type Source = {
  id: number;
  placeId: number;     // the forum-reply place, its key bounds the scope
  sections: string[];  // the forum sections Claude opens
  cadenceDays: number;
  lastVisitOn: Day | null;
  // … siteId, lastPassedOn, forum stats and their reading day
};

type ThreadState = 'spotted' | 'added' | 'ignored' | 'in-session'; // in-session derived

type VisitThread = {
  id: number;
  url: string;
  title: string;
  replies: number;
  state: ThreadState;
  // … lastPostAt
};

type VisitView = { source: Source; dueOn: Day; threads: VisitThread[] };

type VisitErrorCode = 'task-not-found' | 'thread-not-found' | 'source-not-found'
  | 'not-a-visit' | 'task-not-open' | 'not-spotted' | 'task-exists';
type Refused = { status: 'refused'; error: VisitErrorCode; taskId?: number }; // taskId with task-exists
```

Interfaces :

```ts
interface VisitSchedule {
  /** one open visit per due source, never two, even under concurrent reads */
  openDue(today: Day): Promise<void>;
  /** closes the task as done and dates the last visit; spotted threads stay spotted */
  done(taskId: number, today: Day): Promise<{ status: 'done' } | Refused>;
  /** skips through tasks; any reason but 'tomorrow' dates lastPassedOn; one transaction */
  pass(taskId: number, reason: SkipReason, today: Day): Promise<{ status: 'passed' } | Refused>;
  setCadence(sourceId: number, days: number): Promise<Source | Refused>;
  /** reads the sources of the seed file, after SiteBook.loadSeed; throws naming the bad entry */
  loadSeed(path: string): Promise<void>;
}

interface VisitThreads {
  view(taskId: number, today: Day): Promise<VisitView | Refused>;
  /** logs the raw result on the task; idempotent per thread key, a replay changes nothing */
  deposit(taskId: number, actionId: number, result: SpottedResult): Promise<DepositOutcome | Refused>;
  /** creates the reply task through tasks, in the same transaction */
  add(taskId: number, threadId: number): Promise<{ status: 'added'; replyTaskId: number } | Refused>;
  ignore(taskId: number, threadId: number): Promise<{ status: 'ignored' } | Refused>;
  /** null for a reply task created by hand */
  originOf(replyTaskId: number): Promise<{ sourceId: number; visitTaskId: number } | null>;
}

interface VisitsDeps {
  pool: Pool;
  /** createTasks's result; visits takes its TaskQueue by tasks.createTaskQueue(client) */
  tasks: Tasks;
  /** the place book on the db a write runs on, as in TasksDeps */
  places(db: Queryable): PlaceBook;
}

interface VisitsPackage {
  /** called once, by server/src/main.ts */
  createVisits(deps: VisitsDeps): { schedule: VisitSchedule; threads: VisitThreads };
}
```

Client code, dans `server/src/main.ts` ; `ServerConfig` de `http` gagne `visits` :

```ts
import { createTasks } from './tasks/index.ts';
import { createVisits } from './visits/index.ts';

const tasks = createTasks({ pool, places: placesOn });
const visits = createVisits({ pool, tasks, places: placesOn });
await sites.loadSeed(seedPath);
await visits.schedule.loadSeed(seedPath);
const app = buildServer({ tasks, visits, places: placesOn(pool), sites /* … */ });
```

Client code, dans `http`, la lecture de la file :

```ts
app.get('/api/tasks', async () => {
  await config.visits.schedule.openDue(clock.today());
  return { tasks: await config.tasks.createTaskQueue(config.pool).open() };
});
```

`http` route selon le type de la tâche : un résultat `spotted` va à `visits.threads.deposit`, les autres à `Tasks.results.deposit` ; `task-skip` et `visit-done` sur une tâche `visit` passent par `visits.schedule.pass` et `visits.schedule.done`, jamais par `TaskQueue.skip` dans une transaction de `http` : la date de la source suit la tâche dans la même transaction.

### library API of package `tasks` in app `ninja` — modified

Path : `apps/ninja/server/src/tasks`. Client code : package `visits`. `createTasks`, `Tasks`, `TaskQueue` (`create`, `open`, `view`, `byThread`, `skip`) et `threadKey` sont ceux de `forum-reply` ; la clé d'un fil est R-FORUMREPLY-09. Ce design n'y ajoute que la tâche `visit` (D25).

```ts
type Queryable;                                   // package db
type Task, TaskView, NewReplyTask;                // forum-reply's; Task.threadUrl absent on a visit
type TaskType = 'reply' | 'visit';                // 'visit' added
type TaskState = 'open' | 'published' | 'skipped' | 'done'; // 'done' added, a visit only
type SkipReason;   // forum-reply's, with 'forum-asleep' and 'visited-this-week'
type NewVisitTask = { siteId: string; placeId: number };

interface TaskQueue {
  // forum-reply's: create, open, view, byThread, skip
  /** an open visit task, in the queue; the visit row is the caller's */
  openVisit(input: NewVisitTask): Promise<Task>;
  /** closes a visit task as done */
  finish(taskId: number): Promise<Task>;
  /** appends a raw result to the task's log; throws action-not-of-task */
  logResult(taskId: number, actionId: number, body: unknown): Promise<void>;
}
```

Comme celles de `forum-reply`, `openVisit`, `finish` et `logResult` n'ouvrent aucune transaction : elles s'exécutent sur le `db` passé à `createTaskQueue` (D25). Une erreur porte le `code` de la réponse HTTP.

## Technical Constraints

- Transactions : aucune fonction de `TaskQueue` n'ouvre de transaction (D25). `openDue`, `deposit`, `add`, `ignore`, `done`, `pass` et `setCadence` ouvrent la leur dans `visits` et y prennent `tasks.createTaskQueue(client)` et `places(client)` sur le même client.
- Concurrence : l'UI et Claude Code lisent la file et postent en même temps. `openDue`, `deposit`, `add`, `done` et `pass` verrouillent la ligne de la source (`SELECT … FOR UPDATE`) dans leur transaction ; c'est ce verrou qui garantit une seule visite ouverte par source et une seule tâche de réponse par fil, pas une vérification hors transaction. Une création à la main concurrente (`POST /api/tasks`) ne prend pas ce verrou : `TaskQueue.create` lève alors `task-exists` par l'index unique de `forum-reply`, `add` annule sa transaction et rend `Refused` `task-exists`, le fil reste `spotted`.
- Temps : une horloge injectée (`Clock`, `today(): Day`) ; les jours se comptent en `Europe/Paris` par `Intl.DateTimeFormat`, le conteneur tournant en UTC. « À reprendre demain » est le `snoozedUntil` de `forum-reply`, minuit du lendemain à Paris. Les tests fixent l'horloge.
- URL : la clé d'un fil vient de `threadKey` de `tasks` ; le contrôle `http` ou `https` absolu passe par le `URL` WHATWG de Node, sans bibliothèque.
- Titres et URL déposés sont du contenu de forum, non fiable : React les affiche en nœuds texte, jamais en HTML ni en lien cliquable hors du bouton « ouvrir » ; Claude Code les traite comme des données (R-FORUMREPLY-142).
- Migration du dossier du squelette, après `0003_reply.sql` de `forum-reply` : `source` (une par lieu, avec son site), `source_thread` (unique par source et clé de fil), `visit` (clé : la tâche, avec sa source), `visit_thread` (fils rattachés à une visite). `task.type` accepte `visit`, `task.state` accepte `done`, `task.thread_url` et `task.thread_key` deviennent nullables, vides sur une tâche `visit` ; l'index unique partiel de `forum-reply` reste limité aux tâches `reply`.
- Seed : le fichier JSON de `forum-reply` gagne une section `sources`, entrées `{ placeKey, siteId, sections, cadenceDays }`. `main.ts` appelle `SiteBook.loadSeed` puis `VisitSchedule.loadSeed` sur le même chemin.
- Tests : vitest sur la base `ninja_test` du squelette, et un faux Claude Code qui dépose en REST.

## Requirements

Échéance et tâche de visite :

- R-SOURCEVISIT-01 : une source est échue quand elle n'a aucune tâche `visit` ouverte et que `today` ≥ max(`lastVisitOn`, `lastPassedOn`) + `cadenceDays` ; une source sans aucune des deux dates est échue d'emblée. `dueOn` se calcule, il n'est pas stocké : un changement de cadence le déplace aussitôt.
- R-SOURCEVISIT-02 : la lecture de la file ouvre une tâche `visit` par source échue par `TaskQueue.openVisit`, avant de rendre la file, sans planificateur ; une tâche `visit` ouverte, même reportée au lendemain, empêche toute seconde visite de la même source.
- R-SOURCEVISIT-03 : `TaskView.visit` rend la source (rubriques, cadence, dernière visite ou `null` pour « jamais visitée », statistiques du forum), `dueOn` et les fils rattachés à cette visite avec leur état. Lieu, règle de lien, compteurs du compte et verdict sont le `place: PlaceView` de la `TaskView` de `forum-reply` ; l'UI compose les trois étapes de Claude à partir des rubriques et du verdict.
- R-SOURCEVISIT-04 : les statistiques du forum (dernier message, messages sur 30 jours) viennent du dernier dépôt qui les porte, avec leur jour de lecture ; avant le premier, elles valent `null` et l'UI affiche « pas encore lus ». Les compteurs du compte s'affichent toujours, depuis le lieu.
- R-SOURCEVISIT-05 : `PATCH /api/sources/{id}` change la cadence seule, entier ≥ 1, sans plafond ; il ne touche ni aux dates ni à une visite ouverte.

Dépôt des fils repérés :

- R-SOURCEVISIT-21 : `kind: 'spotted'` n'est accepté que sur une tâche `visit` ouverte, avec l'`actionId` d'une action de cette tâche ; le dépôt brut entre dans le journal des résultats de la tâche par `TaskQueue.logResult`. Plusieurs dépôts par visite sont permis et s'additionnent, quelle que soit l'action (⌃O relancé, reprise le lendemain) ; une liste vide est valide.
- R-SOURCEVISIT-22 : la clé d'un fil est celle de `threadKey`, R-FORUMREPLY-09, la même pour un fil déposé et pour une tâche créée à la main. L'URL gardée pour l'ouvrir est celle du premier dépôt, sans fragment ni paramètres de suivi.
- R-SOURCEVISIT-23 : un fil est dans le périmètre de la source quand sa clé commence par la clé du lieu suivie de `/`, `?` ou de rien, comme R-FORUMREPLY-03 ; sinon il est écarté, `out-of-scope`.
- R-SOURCEVISIT-24 : un fil ignoré est écarté, `ignored`, même avec de nouvelles réponses ; un fil dont une tâche de réponse, ajoutée ou créée à la main, est `published` (après la confirmation `published` de `forum-reply`) ou `skipped` est écarté, `answered`. Une tâche passée « à reprendre demain » reste `open` et n'écarte rien. Les tâches d'un fil se lisent par `TaskQueue.byThread`.
- R-SOURCEVISIT-25 : un fil déposé deux fois, dans le même dépôt, dans un dépôt rejoué ou sous une autre forme d'URL de même clé, n'est rattaché qu'une fois à la visite ; titre, réponses et date du dernier message prennent la valeur du dernier dépôt ; un état déjà décidé ne change pas.
- R-SOURCEVISIT-26 : état affiché d'un fil rattaché : `in-session` quand il est `spotted` et que `byThread` rend une tâche `open`, sinon son état stocké (`spotted`, `added`, `ignored`).

Trier les fils :

- R-SOURCEVISIT-41 : `thread-add` part d'un fil `spotted` ; dans une transaction, il est refusé `task-exists`, avec l'identifiant de la tâche, si `byThread` rend une tâche `open` ou `published` ; sinon il crée la tâche `reply` par `TaskQueue.create` (URL du fil, site et clé du lieu de la source), la note sur le fil et passe le fil à `added`. Un second `thread-add`, double clic compris, est refusé `not-spotted` et ne crée rien.
- R-SOURCEVISIT-42 : `thread-ignore` passe un fil `spotted` à `ignored`, pour toutes les visites suivantes de la source ; aucun retour à `spotted`.
- R-SOURCEVISIT-43 : une tâche de réponse née d'une visite rend `origin` (source et visite) ; une tâche créée à la main rend `null`.
- R-SOURCEVISIT-44 : les actions sur les fils sont refusées `task-not-open` sur une visite fermée ; un fil `spotted` laissé à la fermeture reste `spotted` au niveau de la source, et un dépôt d'une visite suivante le rattache de nouveau.

Clore ou passer la visite :

- R-SOURCEVISIT-61 : `visit-done` ferme la tâche à l'état `done` par `TaskQueue.finish` et date `lastVisitOn` à `today`, qu'un dépôt ait eu lieu ou non.
- R-SOURCEVISIT-62 : `task-skip` d'une visite avec une raison autre que `tomorrow` la passe à `skipped` avec sa raison par `TaskQueue.skip` et date `lastPassedOn` à `today`, dans la même transaction ; `lastVisitOn` ne bouge pas.
- R-SOURCEVISIT-63 : `task-skip` d'une visite avec `tomorrow` la laisse `open` avec le `snoozedUntil` de `forum-reply`, hors de la file jusqu'au lendemain, avec ses fils rattachés et leurs états ; aucune date de la source ne bouge.
- R-SOURCEVISIT-64 : sans dépôt ni action, la tâche reste ouverte : rien n'est daté, aucune tâche de réponse n'est créée.

Sources :

- R-SOURCEVISIT-81 : les sources sont déclarées dans la section `sources` du fichier de seed de `forum-reply` ; au démarrage, après les sites et les lieux, `loadSeed` crée les sources manquantes, met à jour rubriques et site des existantes, garde leur cadence et leurs dates. Une clé de lieu ou un site absents du fichier font refuser le démarrage, l'entrée nommée.

Interface :

- R-SOURCEVISIT-101 : une tâche `visit` suit la planche « visiter une source » : fiche de la source, cadence modifiable, fils repérés avec « ouvrir », « ajouter à la session » et « ignorer », « lancer la visite » (`task-open`) ; ⌃P y poste `visit-done`, ⌃S propose les raisons de la visite (`forum-asleep`, `visited-this-week`, `tomorrow`). Après `task-open`, l'UI relit la tâche toutes les 2 secondes, comme R-FORUMREPLY-125.

## Acceptance Criteria

- AC-SOURCEVISIT-1 : Given une source dont la cadence est échue, When Nicolas ouvre la file, Then une tâche « visiter une source » l'attend, avec la date de la dernière visite (« jamais visitée » pour une source neuve, échue d'emblée), la cadence et les statistiques de la source ; une source dont la cadence n'est pas échue n'en propose pas, et une visite déjà ouverte ne donne jamais une seconde tâche pour la même source.
- AC-SOURCEVISIT-2 : Given une visite ouverte, When Claude dépose le résultat de la visite, Then les fils où Nicolas peut aider sont attachés à la visite, chacun avec son titre, son nombre de réponses, son âge et son lien ; la lecture des rubriques et des fils des 7 derniers jours relève de la QA manuelle.
- AC-SOURCEVISIT-3 : Given les fils repérés, When Nicolas ajoute un fil, Then une tâche « répondre à un fil » rattachée à la source et à la visite entre dans la session, et le fil passe à « ajouté à la session » sans pouvoir être ajouté deux fois.
- AC-SOURCEVISIT-4 : Given les fils repérés, When Nicolas en ignore un, Then il passe à « ignoré », ne devient pas une tâche, et n'est pas reproposé aux visites suivantes de la source.
- AC-SOURCEVISIT-5 : Given une visite terminée, When Nicolas choisit « visite faite », Then la dernière visite de la source est datée, la prochaine échéance se calcule à partir d'elle avec la cadence, et la tâche sort de la file ; les fils ni ajoutés ni ignorés ne sont pas ignorés pour autant.
- AC-SOURCEVISIT-6 : Given une visite que Nicolas passe avec une raison, When la raison est enregistrée, Then elle reste attachée à la tâche et la source n'est pas reproposée avant la date du passage plus la cadence ; avec « à reprendre demain », elle revient le lendemain, ses fils déjà décidés conservés.
- AC-SOURCEVISIT-7 : Given les cas limites, When ils sont rejoués, Then une visite sans fil trouvé se termine proprement et se date quand même ; un fil déjà répondu par Nicolas ou déjà dans la session n'est pas reproposé ; un fil trouvé deux fois dans la même visite, ou par un dépôt de résultat rejoué, n'apparaît qu'une fois ; une visite interrompue (navigateur fermé, forum hors ligne) laisse la tâche ouverte, sans dater de dernière visite ni créer de tâche partielle.

Cas limites à tester :

- Deux lectures de la file simultanées sur une source échue : une seule visite ouverte.
- Visite ouverte non terminée, cadence toujours échue le lendemain : pas de seconde visite.
- Cadence modifiée de 7 à 3 jours, dernière visite il y a 4 jours : la source devient échue à la lecture suivante.
- « Visite faite » avec trois fils dont un ajouté : les deux autres restent `spotted`, et un dépôt de la visite suivante les rattache.
- « Visite faite » avant tout dépôt : la visite se date comme une visite sans fil.
- Passage `forum-asleep` : source absente de la file jusqu'au jour du passage plus la cadence, dernière visite inchangée.
- Passage `tomorrow` : la même visite revient le lendemain, fils et états conservés, sans seconde visite entre-temps.
- Deux dépôts de la même visite par deux actions `task-open` : fils additionnés, chaque dépôt dans le journal de la tâche.
- Fil ignoré qui revient avec de nouvelles réponses : écarté, `ignored`.
- Fil ajouté dont la tâche de réponse a été passée `answered` (« déjà bien répondu ») : écarté à la visite suivante.
- Fil dont Nicolas a créé la tâche à la main et publié : écarté, `answered` ; tâche à la main encore ouverte : rattaché `in-session`, `thread-add` refusé `task-exists`.
- Même fil sous `…?t=2210#p31877`, `…?t=2210&utm_source=x` et `www.` : une seule entrée.
- Fil d'un autre forum dans le dépôt : écarté, `out-of-scope`, le reste du dépôt rattaché.
- Double `thread-add` : une seule tâche de réponse.

## Dependencies

- Depends on : `forum-reply` (`createTasks` et `Tasks`, `TaskQueue` et `byThread`, `threadKey` de R-FORUMREPLY-09, `Queryable` du package `db`, `TaskView`, `task-open`, `task-skip` et ses raisons, confirmation `published`, `PlaceBook`, `SiteBook.loadSeed` et le fichier de seed) ; `ninja-skeleton` (packages `http` et `db`, migrations, actions).
- La clé d'un lieu est de la forme hôte plus chemin, sans schéma (`forum.example/forum`), comme les lieux de `forum-reply` ; R-SOURCEVISIT-23 repose dessus.
