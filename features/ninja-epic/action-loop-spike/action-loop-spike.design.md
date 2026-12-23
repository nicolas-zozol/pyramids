---
lastUpdate: '2026-12-03'
feature: action-loop-spike
infix: ACTIONLOOP
status: IMPLEMENTED
statusDate: '2026-12-03'
commit: 'b3d5e4b'
sources: './action-loop-spike.story.md, ./action-loop-spike.brainstorm.md, ../ninja.epic.md, ../ninja-skeleton/ninja-skeleton.story.md'
---

# Design : spike de la boucle d'actions de Ninja

Status note: validated by boss atw

## Goal

Une nouvelle app `apps/ninja` (`@robusta/ninja`, Fastify 5, sans base) garde des actions `open-url` en mémoire et les rend par long-poll sur `GET /api/actions?after=<id>` ; Claude Code y dépose ses résultats et on les relit. Le code vit à plat sous `apps/ninja/src`, sur le modèle de `apps/api` ; `ninja-skeleton` le range sous `server/` et remplace le stockage par Postgres sans toucher aux routes. Le pourquoi : [la story](./action-loop-spike.story.md).

## Boundaries

```
  Arrow = uses the API of, labelled by its kind.

  Claude Code (shell loop), test
      │ HTTP, 127.0.0.1 only
      ↓
  package `http` [new] ──library──→ package `actions` [new]
      ↑                                  ↑
  src/main.ts, src/config.ts ──library───┘
  (entry of app `ninja` [new]: config, wiring, listen)
```

Rien ne dépend de l'app ; elle ne dépend d'aucun module.

### HTTP API of app `ninja` — new

Client code : Claude Code par la boucle shell ci-dessous, et un test qui joue l'UI. Sans auth, sans CORS, écoute sur `127.0.0.1` seulement (décision d'epic du 2026-12-03).

```
GET /api/actions?after=<id>
after        chiffres décimaux seuls, entier sûr >= 0
200          { "actions": Action[] }    id > after, par id croissant ; immédiat s'il en existe,
                                        sinon dès la première publication
200          {"actions":[]}             à l'échéance ; ce corps exact, sans espace
400          { "error": "bad-request" } after absent, vide, répété, négatif, décimal ou non numérique

POST /api/actions
Content-Type application/json
body         { "type": "open-url", "url": string }   champs en trop ignorés
201          Action
400          { "error": "bad-request" } corps non objet, type inconnu, url absente, non chaîne,
                                        relative ou d'un protocole autre que http: et https:
415          { "error": "media-type" }  autre Content-Type que JSON

POST /api/tasks/{id}/results
Content-Type application/json
body         toute valeur JSON
201          ActionResult
404          { "error": "not-found" }   id non entier ou d'aucune action
400, 415     JSON illisible ou corps vide ; autre Content-Type

GET /api/tasks/{id}/results
200          { "results": ActionResult[] }   ordre de dépôt ; [] pour une action sans résultat
404          { "error": "not-found" }   id non entier ou d'aucune action

toute autre route /api/*   404 { "error": "not-found" }
```

```ts
type Action = { id: number; type: 'open-url'; url: string; createdAt: string }
type ActionResult = { actionId: number; body: unknown; createdAt: string }
```

Garanties :

- `id` : entier à partir de 1, strictement croissant dans l'ordre d'enregistrement, jamais réutilisé tant que le processus vit. Un redémarrage repart de 1.
- `url` est rendue telle que reçue ; `createdAt` est un instant ISO 8601 en UTC (`toISOString`).
- Toutes les attentes ouvertes reçoivent la même publication, chacune avec les actions au-delà de son propre `after`.
- Un `after` supérieur au dernier identifiant attend sans erreur ; une action d'identifiant inférieur ou égal ne le réveille pas, il finit à l'échéance.
- Le délai de la QA se lit dans les données : `createdAt` du premier résultat moins `createdAt` de l'action.

Client code, la boucle shell que Claude Code garde en tâche d'arrière-plan, reprise par le README :

```sh
after=0   # le plus grand id déjà reçu ; 0 après un redémarrage du serveur
while :; do
  body=$(curl -sf "http://127.0.0.1:8080/api/actions?after=$after") || { sleep 1; continue; }
  [ "$body" = '{"actions":[]}' ] || { echo "$body"; break; }
done
```

La boucle ne se termine que sur une réponse qui porte une action : une échéance relance sans réveiller Claude Code, un serveur arrêté relance après une seconde.

### library API of package `actions` in app `ninja` — new

Path : `apps/ninja/src/actions`, point d'entrée `index.ts`. Client code : package `http`, et `src/main.ts` qui câble le stockage. La validation d'une action et l'attente vivent ici ; `http` ne fait que traduire en statuts.

Types :

```ts
type Action, ActionResult   // ci-dessus
type NewAction = { type: 'open-url'; url: string }
```

Interfaces :

```ts
/** stockage seul ; ninja-skeleton fournit une implémentation Postgres */
interface ActionStore {
  /** attribue l'id suivant et createdAt */
  add(action: NewAction): Promise<Action>
  /** id > after, par id croissant ; [] si aucune */
  listAfter(after: number): Promise<Action[]>
  /** undefined si aucune action n'a cet id */
  addResult(actionId: number, body: unknown): Promise<ActionResult | undefined>
  /** ordre de dépôt ; undefined si aucune action n'a cet id */
  resultsOf(actionId: number): Promise<ActionResult[] | undefined>
}

/** la boucle d'actions au-dessus d'un ActionStore, dans un seul processus */
interface ActionLoop {
  /** enregistre puis réveille toutes les attentes ouvertes */
  publish(action: NewAction): Promise<Action>
  /** listAfter si non vide ; sinon attend la prochaine publication au-delà de after ;
   *  [] à l'échéance, à l'abandon du signal ou à close() */
  waitAfter(after: number, timeoutMs: number, signal: AbortSignal): Promise<Action[]>
  addResult(actionId: number, body: unknown): Promise<ActionResult | undefined>
  resultsOf(actionId: number): Promise<ActionResult[] | undefined>
  /** attentes ouvertes ; 0 quand chaque client a été servi ou est parti */
  pendingWaits(): number
  /** répond [] à chaque attente ouverte */
  close(): void
}
```

Fabriques du point d'entrée : `createMemoryActionStore(): ActionStore`, `createActionLoop(store: ActionStore): ActionLoop`, `parseNewAction(body: unknown): NewAction | undefined`.

Client code, dans `apps/ninja/src/http` :

```ts
import { parseNewAction, type ActionLoop } from '../actions/index.ts';

const action = parseNewAction(request.body);
if (action === undefined) return reply.code(400).send({ error: 'bad-request' });
return reply.code(201).send(await loop.publish(action));
```

Garanties :

- Aucune publication perdue entre la lecture du stockage et la mise en attente : `waitAfter` inscrit l'attente avant de lire `listAfter`, et relit `listAfter(after)` au réveil. Avec un stockage asynchrone (Postgres), la règle tient sans changement.
- Une attente qui se termine, par réponse, échéance, abandon ou `close()`, libère son minuteur et sort du décompte de `pendingWaits`.
- `ActionStore` est la seule couture que `ninja-skeleton` remplace ; `ActionLoop` et `http` restent.

### library API of package `http` in app `ninja` — new

Path : `apps/ninja/src/http`, point d'entrée `index.ts`. Client code : `src/main.ts` et les tests.

```ts
type ServerConfig = {
  loop: ActionLoop;
  longPollTimeoutMs: number;
  logStream?: Writable;   // sortie standard par défaut
}

interface HttpPackage {
  /** le serveur construit, pas encore à l'écoute ; close() répond [] aux long-polls ouverts */
  buildServer(config: ServerConfig): FastifyInstance
}
```

Client code, dans un test :

```ts
import { createActionLoop, createMemoryActionStore } from '../actions/index.ts';
import { buildServer } from './index.ts';

const loop = createActionLoop(createMemoryActionStore());
const app = buildServer({ loop, longPollTimeoutMs: 50 });
const waiting = app.inject({ method: 'GET', url: '/api/actions?after=0' });
await app.inject({ method: 'POST', url: '/api/actions', payload: { type: 'open-url', url: 'https://example.com' } });
expect((await waiting).json().actions).toHaveLength(1);
```

### CLI API of app `ninja` — new

Path : `apps/ninja`. Client code : Nicolas en local.

```
yarn workspace @robusta/ninja run start   # node src/main.ts, Node 22.18 ou plus
yarn workspace @robusta/ninja run test    # vitest run
yarn workspace @robusta/ninja run check:types

env  PORT                   optionnel, 8080 par défaut, entier 0..65535 ; écoute sur 127.0.0.1
     LONG_POLL_TIMEOUT_MS   optionnel, 25000 par défaut, entier > 0

exit 1   variable refusée : une ligne sur stderr qui nomme la variable, jamais sa valeur
```

`loadConfig(env): { port: number; longPollTimeoutMs: number }` lève une `ConfigError`, comme `apps/api/src/config.ts`.

## Technical Constraints

- Node 22.18 exécute le TypeScript par effacement de types : `node src/main.ts`, aucune étape de build. `tsconfig.json` repris de `apps/api` (`erasableSyntaxOnly`, `allowImportingTsExtensions`, `verbatimModuleSyntax`) : ni `enum`, ni propriété de paramètre, ni `namespace`. Imports locaux en `.ts`, dossier par son `index.ts`.
- Manifeste `apps/ninja/package.json` : `@robusta/ninja`, `type: module`, `private`, scripts `start`, `test`, `check:types` ; `fastify` en dépendance ; `typescript`, `vitest`, `vite`, `@types/node` en dev, aux versions de `apps/api`, sans `pg`. `apps/*` est déjà dans les workspaces de la racine : aucun script racine dans ce spike, `yarn dev:ninja` vient avec `ninja-skeleton`.
- Déconnexion pendant l'attente : écouter `'close'` sur `reply.raw` et n'abandonner que si `reply.raw.writableFinished` est faux. `request.raw` émet `'close'` dès que la requête est lue, avant toute déconnexion.
- Fermeture : `loop.close()` dans le hook `preClose` de Fastify. `onClose` arrive après l'arrêt du serveur HTTP, qui attend les requêtes en cours : un long-poll ouvert bloquerait `app.close()` jusqu'à son échéance, tests compris.
- `app.inject` ne sait pas couper une connexion en cours : le test de déconnexion écoute sur `127.0.0.1`, port 0, avec un vrai client `node:http` qu'il détruit pendant l'attente, puis lit `pendingWaits()`.
- Les tests passent une échéance courte (quelques dizaines de millisecondes) à `buildServer` ; aucun test n'attend 25 secondes. Pas de base : `vitest.config.ts` sans `fileParallelism: false`.
- Un seul processus : le réveil des attentes est en mémoire. Plusieurs instances du serveur ne se réveilleraient pas entre elles ; l'epic prévoit un seul conteneur.

## Requirements

Dépôt d'une action :

- R-ACTIONLOOP-01 : `POST /api/actions` enregistre une action `open-url` dont l'`url` se lit par `new URL` avec le protocole `http:` ou `https:`, et répond 201 avec l'`Action` ; tout autre corps répond 400 et n'enregistre rien.
- R-ACTIONLOOP-02 : chaque action reçoit un `id` entier à partir de 1, strictement croissant dans l'ordre d'enregistrement, et un `createdAt` ISO 8601 en UTC ; l'`url` est gardée telle que reçue, les champs en trop ignorés.

Long-poll :

- R-ACTIONLOOP-21 : `GET /api/actions` exige un `after` fait de chiffres décimaux, entier sûr ; sinon 400.
- R-ACTIONLOOP-22 : s'il existe des actions d'`id` supérieur à `after`, la réponse est immédiate et les liste toutes, par `id` croissant.
- R-ACTIONLOOP-23 : sinon la requête attend ; une publication réveille toutes les attentes ouvertes, chacune répond avec les actions au-delà de son `after`, et aucune publication n'est perdue entre la lecture et la mise en attente.
- R-ACTIONLOOP-24 : à l'échéance, la réponse est 200 avec le corps exact `{"actions":[]}`.
- R-ACTIONLOOP-25 : un client qui se déconnecte pendant l'attente libère son attente et son minuteur, sans perdre d'action pour le client suivant.
- R-ACTIONLOOP-26 : la fermeture du serveur répond `{"actions":[]}` à chaque attente ouverte.

Résultats :

- R-ACTIONLOOP-41 : `POST /api/tasks/{id}/results` garde toute valeur JSON rattachée à l'action `id` et répond 201 avec l'`ActionResult` ; 404 si `id` n'est l'identifiant d'aucune action.
- R-ACTIONLOOP-42 : `GET /api/tasks/{id}/results` rend les résultats de l'action dans l'ordre de dépôt, `[]` s'il n'y en a aucun ; 404 si `id` n'est l'identifiant d'aucune action.

Serveur :

- R-ACTIONLOOP-61 : le serveur écoute sur `127.0.0.1`, jamais sur une autre adresse ; le port et l'échéance se lisent dans `PORT` (8080) et `LONG_POLL_TIMEOUT_MS` (25000).
- R-ACTIONLOOP-62 : une variable refusée arrête le démarrage avec le code 1 et une ligne sur stderr qui nomme la variable, sans sa valeur.
- R-ACTIONLOOP-63 : une route `/api/*` inconnue répond 404 `{ "error": "not-found" }`.
- R-ACTIONLOOP-64 : le stockage n'est atteint que par `ActionStore` ; `http` ne connaît que `ActionLoop`.

## Acceptance Criteria

Testés automatiquement (serveur) :

- AC-ACTIONLOOP-1 : Given aucune action au-delà de `after`, When un client appelle `GET /api/actions?after=<id>`, Then la requête reste ouverte, et dès qu'une action est déposée par `POST /api/actions` elle répond avec cette action
- AC-ACTIONLOOP-2 : Given des actions d'identifiant supérieur à `after` déjà déposées, When un client appelle `GET /api/actions?after=<id>`, Then la réponse est immédiate et liste, dans l'ordre, exactement ces actions, jamais celles d'identifiant inférieur ou égal ; `after=0` rend tout l'historique
- AC-ACTIONLOOP-3 : Given une action `open-url` valide, When l'UI ou un test la dépose par `POST /api/actions`, Then le serveur lui attribue un identifiant strictement croissant et la renvoie ; une action sans type connu ou dont l'URL n'est pas absolue en `http` ou `https` (`javascript:`, `file:`…) est refusée et rien n'est stocké
- AC-ACTIONLOOP-4 : Given aucune action n'arrive avant l'échéance du long-poll (25 secondes par défaut, réglable par configuration), When l'échéance est atteinte, Then la requête se termine par une réponse vide valide, que le client relance avec le même `after`
- AC-ACTIONLOOP-5 : Given Claude Code qui a déposé un ou plusieurs résultats par `POST /api/tasks/{id}/results`, When on les relit par `GET /api/tasks/{id}/results`, Then ils sont là, rattachés à leur action et rendus dans l'ordre de dépôt
- AC-ACTIONLOOP-6 : Given les cas limites, When ils sont rejoués, Then deux clients en attente reçoivent la même action ; deux actions déposées dans le même instant reçoivent deux identifiants distincts et sortent dans l'ordre ; un client qui se déconnecte pendant l'attente ne perd aucune action et ne laisse aucune attente orpheline ; un `after` absent ou non numérique est refusé ; un `after` supérieur au dernier identifiant (serveur redémarré, identifiants repartis de 1) attend sans erreur, et le README dit de repartir de `after=0`

Testé à la main :

- AC-ACTIONLOOP-7 : Given Claude Code qui garde la boucle `curl` en arrière-plan, When Nicolas dépose une action `open-url`, Then Claude Code se réveille et ouvre l'URL dans Chrome, puis se remet en attente ; une échéance à vide ne le réveille pas (QA manuelle ci-dessus)

Edge cases to test:

- Deux clients en attente avec des `after` différents : une publication les réveille tous les deux, chacun avec les actions au-delà de son `after`.
- Deux publications lancées sans attendre l'une l'autre : deux identifiants distincts, rendus par `id` croissant à un client en attente comme à un client qui arrive après.
- Une action publiée pendant qu'aucun client n'attend (Claude Code agit dans Chrome) : la relance avec le dernier identifiant reçu la rend aussitôt.
- Un client qui se déconnecte pendant l'attente : `pendingWaits()` revient à 0, et l'action publiée ensuite est rendue au client suivant qui relance avec le même `after`.
- Un `after` supérieur au dernier identifiant : une action d'identifiant inférieur ou égal ne le réveille pas, la requête finit à l'échéance avec `{"actions":[]}`.
- Deux résultats déposés pour la même action : relus tous les deux, dans l'ordre de dépôt ; une action sans résultat rend `[]`.
- La fermeture du serveur pendant un long-poll : la requête répond `{"actions":[]}` et `app.close()` ne reste pas suspendu jusqu'à l'échéance.

## Dependencies

- Blocks : `ninja-skeleton`, qui déplace `src/` sous `apps/ninja/server/` et remplace `createMemoryActionStore` par un `ActionStore` Postgres.
