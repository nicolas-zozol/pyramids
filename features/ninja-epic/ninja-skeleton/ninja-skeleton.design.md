---
lastUpdate: '2026-12-03'
feature: ninja-skeleton
infix: NINJASKELETON
status: IMPLEMENTED
statusDate: '2026-12-03'
commit: '3dbd69b'
sources: '[story](ninja-skeleton.story.md), [brainstorm](ninja-skeleton.brainstorm.md), [epic](../ninja.epic.md), [spike](../action-loop-spike/action-loop-spike.design.md)'
---

# Design: Squelette de l'app Ninja

Status note: validated by boss atw

## Goal

Ranger `apps/ninja` en une app à un seul manifeste et deux packages, `server` (le serveur du spike, déplacé, sur Postgres) et `ui` (une coquille Vite et React sur le design system), avec un Postgres local en docker-compose, une image Docker et une origine. Le pourquoi est dans la [story](ninja-skeleton.story.md) ; le serveur repris est celui du [design du spike](../action-loop-spike/action-loop-spike.design.md) ; les conventions de serveur sont celles de `apps/api` (`apps/api/api.archi.md`).

## Boundaries

Arborescence de l'app après le squelette :

```
apps/ninja/
  package.json            @robusta/ninja, seul manifeste
  README.md, .gitignore
  docker-compose.yml      Postgres local, projet compose `ninja`
  Dockerfile, Dockerfile.dockerignore
  vitest.config.ts
  scripts/                dev.mjs, check-style.mjs (outillage de l'app)
  server/                 package server : tsconfig.json, src/main.ts, migrations/
    src/config.ts, src/db/, src/http/, src/actions/, src/test-support/
  ui/                     package ui : tsconfig.json, vite.config.ts, index.html, src/main.tsx
    src/shell/, src/styles/
```

Packages de l'app `ninja` :

```
  package ui ──(HTTP /api ; proxy Vite en dev)──→ package http [modified]
  package ui ──(build : ui/dist)────────────────→ package http [modified]
  package http ──(library : ActionLoop)──→ package actions [modified]
  server/src/main.ts ──(library)──→ packages actions, http, db [new]
  package actions ──(SQL)──→ Postgres
  package db ──(SQL)───────→ Postgres
```

`server` n'importe aucun code de `ui` ; `ui` n'importe aucun code de `server`. Le module `robusta-design-system` est consommé par `ui` sans changement, par ses exports `./colors_and_type.css`, `./sketch.css`, `./fonts.css` et son point d'entrée.

### HTTP API of app `ninja` — modified

Client code : package `ui`, Claude Code. Les routes du spike gardent leur contrat (statuts, corps, long-poll) ; elles passent sur Postgres, et les identifiants ne repartent plus de 1 au redémarrage. Aucune CORS : une origine en prod, le proxy Vite en dev.

- Écoute sur `HOST`, `127.0.0.1` par défaut. L'image pose `HOST=0.0.0.0` et se lance avec `-p 127.0.0.1:8080:8080` : côté hôte, le port reste sur la boucle locale jusqu'à l'auth de `ninja-deploy`.
- `GET /api/health` : `SELECT 1` sous 2 s. 200 `{ "status": "ok" }` ; 503 `{ "status": "unavailable" }` si la base ne répond pas.
- `/api/*` inconnue, toute méthode : 404 `{ "error": "not-found" }`.
- Une erreur de la base sur une route d'actions : 500 `{ "error": "unavailable" }`, le gestionnaire d'erreurs du spike.
- En production seulement (`NODE_ENV=production`), le serveur sert `ui/dist` :
  - `GET /assets/<fichier>` : le fichier, `Cache-Control: public, max-age=31536000, immutable` ; absent : 404.
  - tout autre `GET` hors `/api` et `/assets` (`/`, `/forums`, `/reddit`, `/x`…) : `ui/dist/index.html`, 200, `Cache-Control: no-cache`.
  - une autre méthode hors `/api` : 404.
- En dev, le serveur ne sert aucune interface : hors `/api`, 404.
- `POST /api/tasks/{id}/results` : un corps JSON qui contient `\u0000` dans une chaîne est refusé en 400 (`jsonb` le rejette).

Config lue au démarrage par `loadConfig(env): Config` de `server/src/config.ts`, qui lève la `ConfigError` du spike :

```ts
type Config = {
  databaseUrl: string;       // DATABASE_URL, obligatoire
  port: number;              // PORT, 8080 par défaut
  host: string;              // HOST, 127.0.0.1 par défaut ; 0.0.0.0 dans l'image
  longPollTimeoutMs: number; // LONG_POLL_TIMEOUT_MS, 25000 par défaut, du spike
  serveUi: boolean;          // NODE_ENV === 'production'
}
```

### CLI API of app `ninja` — modified

Depuis la racine du dépôt :

- `yarn dev:ninja` : construit le module `robusta-design-system`, puis `yarn workspace @robusta/ninja run dev`.
- `yarn build:ninja` : construit le module, puis `build` de l'app.

Scripts de `apps/ninja/package.json` :

- `db:up` : `docker compose up -d --wait` sur `docker-compose.yml`. Exit 0 quand Postgres est sain ; non nul si le démon Docker est arrêté ou si `127.0.0.1:5443` est pris. Ne touche que le projet compose `ninja`.
- `db:down` : `docker compose down`, sans `-v` : le volume `ninja-postgres` reste.
- `dev` (`node scripts/dev.mjs`) : lance `db:up` ; en échec, écrit `Postgres could not start: docker compose up failed` sur stderr et sort en 1 sans lancer le serveur. Sinon lance le serveur (`node --watch server/src/main.ts`, `PORT=8081` pour laisser 8080 à `apps/api`, `DATABASE_URL` local par défaut si absent de l'environnement) et Vite (`vite ui`, son port par défaut, le suivant s'il est pris). Dès qu'un des deux s'arrête, l'autre est arrêté et `dev` sort avec le code du premier.
- `build` : `check:types`, `check:style`, puis `vite build ui` vers `ui/dist`.
- `check:types` : `tsc -p server` puis `tsc -p ui`.
- `check:style` (`node scripts/check-style.mjs`) : exit 1 et une ligne `path:line reason` par offense sur stderr, exit 0 sinon (règles en R-NINJASKELETON-64).
- `test` : `vitest run`, specs de `server`, `ui` et `scripts`, sur la base `ninja_test`.
- `start` : `node server/src/main.ts`.

Démarrage du serveur (`server/src/main.ts`), dans l'ordre : config, connexion à la base, migrations, présence de `ui/dist/index.html` si `serveUi`, écoute. Chaque échec écrit une ligne sur stderr et sort en 1 :

- `DATABASE_URL is required` ; `PORT must be a port number` ; `LONG_POLL_TIMEOUT_MS must be a positive integer` ; une variable refusée est nommée, jamais sa valeur.
- `cannot reach the database of DATABASE_URL` : la base ne répond pas, la valeur n'est pas écrite (elle porte le mot de passe).
- `migration <nom> failed` : la migration en cause, rien n'écoute.
- `UI build missing: <chemin>/index.html, run yarn build:ninja` : production sans interface construite.

SIGTERM et SIGINT ferment le serveur Fastify, ce qui répond `{"actions":[]}` aux long-polls ouverts, puis le pool ; exit 0.

Image : `docker build -f apps/ninja/Dockerfile .` depuis la racine ; `docker run -p 127.0.0.1:8080:8080 -e DATABASE_URL=postgres://ninja:ninja@host.docker.internal:5443/ninja <image>`, ligne reprise par le README.

### library API of package `actions` in app `ninja` — modified

Path : `apps/ninja/server/src/actions`, point d'entrée `index.ts`. Client code : package `http`, `server/src/main.ts`.

`ActionStore` et `ActionLoop` sont ceux du spike, inchangés. `ActionStore` reçoit une implémentation Postgres ; `createMemoryActionStore` et son fichier sont supprimés.

Types :

```ts
type Action, ActionResult, NewAction // du spike, inchangés
```

Interfaces :

```ts
/** du spike ; implémentée sur Postgres */
interface ActionStore {
  /** serialized by a transaction advisory lock; resolves after the commit, ids follow commit order */
  add(action: NewAction): Promise<Action>
  listAfter(after: number): Promise<Action[]>
  addResult(actionId: number, body: unknown): Promise<ActionResult | undefined>
  resultsOf(actionId: number): Promise<ActionResult[] | undefined>
}

interface ActionLoop // du spike, inchangée : publish, waitAfter, addResult, resultsOf, pendingWaits, close

interface ActionsPackage {
  createPostgresActionStore(pool: Pool): ActionStore
  createActionLoop(store: ActionStore): ActionLoop     // du spike
  parseNewAction(body: unknown): NewAction | undefined // du spike
}
```

Client code, dans `server/src/main.ts` :

```ts
import { createActionLoop, createPostgresActionStore } from './actions/index.ts';
import { buildServer } from './http/index.ts';

const loop = createActionLoop(createPostgresActionStore(pool));
const app = buildServer({ loop, pool, longPollTimeoutMs: config.longPollTimeoutMs, uiDirectory });
await app.listen({ host: config.host, port: config.port });
```

Garanties :

- `add` ne se résout qu'après le commit : `publish` réveille les attentes ensuite, et le `listAfter` relu au réveil voit l'action.
- Deux `add` simultanés ne se croisent pas : un verrou advisory de transaction les sérialise, l'identifiant suit l'ordre de commit, aucun long-poll ne saute un identifiant.
- Le réveil reste dans le processus, par `ActionLoop`, sans `LISTEN`/`NOTIFY` : un seul processus serveur, en local comme dans le conteneur. Une attente ne tient aucune connexion du pool ; chaque `listAfter` en prend une et la rend.
- `createdAt` est rendu en ISO 8601 UTC, comme dans le spike.

### library API of package `db` in app `ninja` — new

Path : `apps/ninja/server/src/db`, point d'entrée `index.ts`. Client code : `server/src/main.ts`, `server/src/test-support`.

```ts
interface DbPackage {
  /** a pool whose first `SELECT 1` answered, else DatabaseUnreachableError */
  connectDatabase(databaseUrl: string): Promise<Pool>
  /** applies once each numbered .sql file of `directory`, in order, under an advisory lock; MigrationError names the file */
  migrate(pool: Pool, directory: string): Promise<void>
}
// errors: DatabaseUnreachableError, MigrationError
```

`migrate` et `MigrationError` sont la copie de `apps/api/src/db/migrate.ts`, avec une clé de verrou propre à Ninja. Pas de module partagé : l'epic n'en crée aucun au départ, une extraction réécrirait `apps/api`, et elle se décide hors de cette story. Schéma, dans `server/migrations/` :

- `0001_schema_migration.sql` : la table `schema_migration` de `apps/api`.
- `0002_action.sql` : `action` (`id integer` identity, `type`, `url`, `created_at timestamptz`) et `action_result` (`id integer` identity, `action_id` clé étrangère vers `action`, `body jsonb`, `created_at timestamptz`).

### library API of package `http` in app `ninja` — modified

Path : `apps/ninja/server/src/http`, point d'entrée `index.ts`. Client code : `server/src/main.ts`, les specs.

```ts
type ServerConfig = {
  loop: ActionLoop;          // du spike
  longPollTimeoutMs: number; // du spike
  pool: Pool;                // GET /api/health
  uiDirectory?: string;      // ui/dist in production; absent: no UI route
  // … logStream, du spike
}

interface HttpPackage {
  /** built, not listening; close() answers [] to the open long-polls */
  buildServer(config: ServerConfig): FastifyInstance
}
```

### library API of package `shell` in package `ui` — new

Client code : `ui/src/main.tsx`.

```ts
type Platform = 'forums' | 'reddit' | 'x';
type ShellProps = {
  platform: Platform;
  today: Date;
  onSelect: (platform: Platform) => void;
};

interface ShellPackage {
  /** header, the three tabs, an empty content area */
  Shell(props: ShellProps): JSX.Element;
  /** '/' and any unknown path read 'forums' */
  platformOfPath(path: string): Platform;
}
```

Client code, dans `ui/src/main.tsx` :

```tsx
import { Shell, platformOfPath, type Platform } from './shell/index.ts';

const select = (platform: Platform) => {
  history.pushState(null, '', `/${platform}`);
  render(platform);
};
root.render(<Shell platform={platformOfPath(location.pathname)} today={new Date()} onSelect={select} />);
```

## Technical Constraints

- Node ≥ 22.18 exécute le TypeScript du serveur par effacement des types, sans build : `erasableSyntaxOnly`, ni `enum` ni `namespace` ni propriété de paramètre, comme le spike et `apps/api`. Le Dockerfile part de `node:22-alpine`.
- Imports : extension `.ts` ou `.tsx` dans les deux packages. `server/tsconfig.json` et `ui/tsconfig.json` sont en `module`/`moduleResolution` `NodeNext` avec `allowImportingTsExtensions` : `check:types` refuse un import local sans extension, sans copier le `check:source` de `robusta-build`.
- `pg` rend un `int8` en chaîne : les identifiants sont `integer`. Un `timestamptz` arrive en `Date`, sérialisé en ISO 8601.
- `jsonb` ne garde pas l'ordre des clés d'un corps de résultat ni les clés en double, et refuse `\u0000` (code Postgres `22P05`) : le contenu rendu est égal en JSON, pas au caractère près.
- Pool `pg` avec `connectionTimeoutMillis` de 2 s : ni `/api/health` ni le démarrage ne restent bloqués sur une base absente.
- Les verrous advisory sont propres à une base ; la clé de Ninja diffère quand même de celle de `apps/api` (`4_870_001`).
- `@fastify/static` 8 pour Fastify 5, en `dependencies`.
- Dans un conteneur, `127.0.0.1` n'est pas joignable depuis l'hôte, d'où `HOST=0.0.0.0` dans l'image ; `--network host` est écarté, il dépend de la version de Docker Desktop. Depuis le conteneur, le Postgres local de l'hôte est `host.docker.internal:5443`.
- `docker compose up --wait` demande Compose v2.1 ou plus, et s'appuie sur le healthcheck `pg_isready`.
- Yarn 4 dans l'image : l'étape de build fait `workspaces focus @robusta/ninja @robusta/pyramids-design-system` (le module a besoin de ses devDependencies pour `tsc`), l'étape finale `workspaces focus @robusta/ninja --production`.
- Le long-poll de 25 s reste sous le `requestTimeout` de Node (300 s) ; le proxy Vite n'en impose aucun.
- Les specs touchent une base : `vitest.config.ts` passe à `fileParallelism: false`.

## Requirements

Disposition et scripts :

- R-NINJASKELETON-01 : `apps/ninja` garde un seul manifeste, `@robusta/ninja` ; le code du spike, sous `apps/ninja/src`, passe sous `apps/ninja/server/src`, ses specs avec lui ; le `tsconfig.json` de l'app laisse place à ceux de `server/` et `ui/`, qui portent chacun leur point d'entrée (`server/src/main.ts`, `ui/src/main.tsx`) ; les `workspaces` de la racine ne changent pas.
- R-NINJASKELETON-02 : `fastify`, `pg` et `@fastify/static` sont en `dependencies` ; Vite, React, `@vitejs/plugin-react`, `@robusta/pyramids-design-system`, TypeScript, vitest et les types sont en `devDependencies`, hors de l'image.
- R-NINJASKELETON-03 : la racine gagne `dev:ninja` et `build:ninja`, qui construisent le module `robusta-design-system` avant d'appeler l'app ; l'app porte `dev`, `build`, `test`, `db:up`, `db:down`, `check:types`, `check:style`, `start`.
- R-NINJASKELETON-04 : `docker-compose.yml` déclare le projet compose `ninja`, `postgres:16-alpine` sur `127.0.0.1:5443`, utilisateur, mot de passe et base `ninja`, le volume nommé explicitement `ninja-postgres` et un healthcheck `pg_isready`.
- R-NINJASKELETON-05 : `dev` ne lance le serveur que si `db:up` a réussi, sinon il nomme Postgres et sort en 1 ; serveur et Vite s'arrêtent ensemble.
- R-NINJASKELETON-06 : `test` tourne sur une base `ninja_test` du même conteneur, créée si absente par `server/src/test-support`, migrée et vidée avant chaque spec ; il ne touche jamais la base `ninja`, qui porte le vrai travail de Nicolas. Les fichiers de spec tournent l'un après l'autre.
- R-NINJASKELETON-07 : `ui/dist` est ignoré par git.

Persistance :

- R-NINJASKELETON-21 : les migrations `0001_schema_migration.sql` et `0002_action.sql` de `server/migrations` créent `schema_migration`, `action` et `action_result`.
- R-NINJASKELETON-22 : le serveur applique les migrations au démarrage, avant d'écouter ; un second démarrage sur une base migrée ne réapplique rien ; une migration en échec arrête le démarrage et la nomme.
- R-NINJASKELETON-23 : `createPostgresActionStore(pool)` implémente l'`ActionStore` du spike ; `createMemoryActionStore` est supprimée et les specs des packages `actions` et `http` tournent sur Postgres.
- R-NINJASKELETON-24 : les dépôts d'actions sont sérialisés par un verrou advisory de transaction : l'identifiant suit l'ordre de commit, et `add` ne se résout qu'après le commit.
- R-NINJASKELETON-25 : l'attente du long-poll reste dans le processus, dans l'`ActionLoop` du spike, inchangée : elle réveille les attentes après `add`, et une attente ne tient aucune connexion du pool.
- R-NINJASKELETON-26 : un résultat référence son action par clé étrangère et se relit dans l'ordre de dépôt ; actions et résultats survivent à un redémarrage.

Serveur HTTP :

- R-NINJASKELETON-41 : `GET /api/health` répond 200 `{ "status": "ok" }` quand `SELECT 1` répond sous 2 s, 503 `{ "status": "unavailable" }` sinon.
- R-NINJASKELETON-42 : en production, le serveur sert `ui/dist` : fichiers d'`/assets/` en cache immuable, 404 s'ils manquent ; tout autre `GET` hors `/api` rend `index.html` en `no-cache` ; `/api/*` inconnue répond 404 `{ "error": "not-found" }`.
- R-NINJASKELETON-43 : en dev, le serveur ne sert aucune interface.
- R-NINJASKELETON-44 : le démarrage suit l'ordre config, connexion, migrations, contrôle de `ui/dist`, écoute ; chaque échec écrit une ligne qui nomme sa cause (variable, `DATABASE_URL`, migration, chemin de l'interface) et sort en 1.
- R-NINJASKELETON-45 : la config lit `DATABASE_URL` (obligatoire), `PORT` (8080), `HOST` (`127.0.0.1`), `LONG_POLL_TIMEOUT_MS` (25000) et `NODE_ENV` ; le serveur écoute sur `HOST`, qui remplace l'adresse fixe `127.0.0.1` du spike.
- R-NINJASKELETON-46 : SIGTERM et SIGINT ferment le serveur puis le pool.

Interface :

- R-NINJASKELETON-61 : la coquille montre l'en-tête (« Ninja » en `--font-script`, la date du jour en français), les onglets Forums, Reddit et X, et une zone de contenu vide ; aucune donnée du canvas, aucune ligne « claude connecté ».
- R-NINJASKELETON-62 : les onglets sont des chemins, `/forums`, `/reddit`, `/x`, lus et poussés par l'API History, sans bibliothèque de routage ; `/` et un chemin inconnu montrent Forums ; changer d'onglet pousse l'historique ; l'onglet courant porte `aria-current="page"`.
- R-NINJASKELETON-63 : `ui/src/styles/ninja.css` importe `colors_and_type.css`, `fonts.css` et `sketch.css` du module par leurs exports ; couleurs, typographie, espacements, rayons, traits et ombres n'y sont que des `var(--…)` du module ; aucun prop `style` dans les `.tsx`.
- R-NINJASKELETON-64 : `check:style` échoue, sous `ui/src`, sur un littéral de couleur (`#…`, `rgb(`, `hsl(`, nom de couleur), sur une longueur brute (`px`, `rem`, `em`) dans `color`, `background*`, `border*`, `font-size`, `font-family`, `line-height`, `letter-spacing`, `margin*`, `padding*`, `gap`, `border-radius`, `box-shadow`, et sur un prop `style` dans un `.tsx` ; `0`, `inherit`, `currentColor`, `transparent` et `none` passent.
- R-NINJASKELETON-65 : `ui/vite.config.ts` construit vers `ui/dist` avec les assets sous `/assets/`, et en dev passe `/api` au serveur sur `127.0.0.1:8081`.

Image :

- R-NINJASKELETON-81 : `apps/ninja/Dockerfile` a deux étapes depuis la racine ; l'image finale ne contient que les dépendances de production, `server/src`, `server/migrations` et `ui/dist`, avec `NODE_ENV=production`, `HOST=0.0.0.0`, `EXPOSE 8080`, `USER node` et `CMD node apps/ninja/server/src/main.ts`.
- R-NINJASKELETON-82 : `apps/ninja/Dockerfile.dockerignore` ne garde que les fichiers yarn de la racine, le manifeste de chaque workspace, les sources de `apps/ninja` et du module `robusta-design-system` ; ni spec, ni `dist`, ni `node_modules`.
- R-NINJASKELETON-83 : le README de l'app lance l'image avec `-p 127.0.0.1:8080:8080`.

## Acceptance Criteria

- AC-NINJASKELETON-1 : Given un clone du dépôt avec Docker et Node, When Nicolas lance `yarn dev:ninja`, Then le Postgres local démarre, le serveur et l'interface tournent, et la page s'ouvre sur la coquille avec les onglets Forums, Reddit et X.
- AC-NINJASKELETON-2 : Given l'app lancée, When la boucle d'actions du spike est appelée (`POST /api/actions`, `GET /api/actions?after=<id>`, `POST /api/tasks/{id}/results`), Then elle répond comme avant le squelette, et les actions et leurs résultats, toujours rattachés à leur action, survivent à un redémarrage du serveur.
- AC-NINJASKELETON-3 : Given l'interface construite, When le serveur reçoit une requête sur `/` ou sur un chemin d'écran, Then il sert l'interface ; et une route `/api/...` inconnue ou un fichier d'`/assets/` absent répond 404, pas la page.
- AC-NINJASKELETON-4 : Given le dépôt à la racine, When Nicolas construit l'image (`docker build -f apps/ninja/Dockerfile .`) et la lance avec un `DATABASE_URL`, Then une seule origine sert l'interface et l'API, et le serveur applique les migrations au démarrage, sans rien réappliquer à un second démarrage sur une base déjà migrée.
- AC-NINJASKELETON-5 : Given le style de la coquille, When on lit ses couleurs, typographie, espacements et rayons, Then ils viennent de `packages/robusta-design-system` et de nulle part ailleurs (BR-PYRAMID-6).
- AC-NINJASKELETON-6 : Given le serveur lancé, When on appelle `GET /api/health`, Then il répond 200 quand la base répond et 503 quand elle ne répond pas.
- AC-NINJASKELETON-7 : Given les cas limites, When ils sont rejoués, Then Postgres absent : le serveur refuse de démarrer avec un message qui nomme `DATABASE_URL` ; démon Docker arrêté : `yarn dev:ninja` dit que Postgres n'a pas pu démarrer et ne laisse pas le serveur tourner sans base ; port 5443 déjà pris : `db:up` échoue, et `db:up` comme `db:down` ne touchent pas la base de `apps/api` ; migration en échec : le serveur refuse de servir et nomme la migration ; build de l'interface absent : le serveur de production le dit au démarrage au lieu de répondre 404 partout ; base recréée à vide : un client dont `after` dépasse les identifiants repartis de 1 doit relire avec `after=0`.

Edge cases to test:

- Deux actions déposées en même temps sur Postgres : identifiants distincts dans l'ordre de commit, un long-poll en attente les reçoit toutes les deux, aucune n'est sautée.
- Redémarrage : deux résultats d'une même action sont encore là, rattachés à elle et dans l'ordre de dépôt.
- Base recréée à vide : `after` au-delà du dernier identifiant attend sans erreur ; `after=0` rend les nouvelles actions.
- `GET /assets/inconnu.js` répond 404 ; `GET /reddit` rend `index.html` ; `GET /api/inconnue` répond 404 JSON.
- Migration en échec : rien n'écoute et le message la nomme ; second démarrage sur une base migrée : `schema_migration` inchangée.
- `DATABASE_URL` absente, puis présente mais base arrêtée : les deux messages nomment `DATABASE_URL`, aucun n'écrit sa valeur.
- Production sans `ui/dist/index.html` : le serveur refuse de démarrer et nomme le chemin.
- Base arrêtée pendant que le serveur tourne : `/api/health` passe à 503, puis revient à 200 quand elle répond.
- `db:down` de Ninja laisse le conteneur et le volume de `apps/api` intacts ; `db:up` avec 5443 pris échoue sans toucher à 5442.
- Une couleur brute dans un CSS de `ui/src` fait échouer `check:style`.

## Dependencies

- Depends on : `action-loop-spike` (serveur, `ActionStore`, `ActionLoop`, specs de la boucle d'actions).
- Blocks : `forum-reply`, `ninja-deploy`.
