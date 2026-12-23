---
lastUpdate: '2026-12-03'
feature: ninja-skeleton
infix: NINJASKELETON
status: SUBMITTED
statusDate: '2026-12-03'
commit: '3dbd69b'
dependsOn: action-loop-spike
reintegration: '2026-12-03'
---

# Story : Squelette de l'app Ninja

## Story

En tant qu'éditeur qui construit Ninja, je veux une app `apps/ninja` qui démarre en local, avec un serveur, une interface et un Postgres, et qui se construit en une image Docker, afin que les stories d'écrans (`forum-reply` et les suivantes) et le déploiement (`ninja-deploy`) partent d'une base qui tourne.

## Contexte & objectif

`apps/ninja` est une app à un seul manifeste (`@robusta/ninja`) et deux packages : `server/`, le serveur Fastify du spike déplacé et passé sur Postgres, et `ui/`, une coquille Vite et React sur le design system. Un Postgres local en docker-compose, une image Docker et une origine complètent le tout, sur les conventions de `apps/api`, sans son absence d'auth (sujet de `ninja-deploy`).

## Livré

### Requirements

- R-NINJASKELETON-01 : `apps/ninja` garde un seul manifeste, `@robusta/ninja` ; le code du spike, sous `apps/ninja/src`, passe sous `apps/ninja/server/src`, ses specs avec lui ; le `tsconfig.json` de l'app laisse place à ceux de `server/` et `ui/`, qui portent chacun leur point d'entrée (`server/src/main.ts`, `ui/src/main.tsx`) ; les `workspaces` de la racine ne changent pas.
- R-NINJASKELETON-02 : `fastify`, `pg` et `@fastify/static` sont en `dependencies` ; Vite, React, `@vitejs/plugin-react`, `@robusta/pyramids-design-system`, TypeScript, vitest et les types sont en `devDependencies`, hors de l'image.
- R-NINJASKELETON-03 : la racine gagne `dev:ninja` et `build:ninja`, qui construisent le module `robusta-design-system` avant d'appeler l'app ; l'app porte `dev`, `build`, `test`, `db:up`, `db:down`, `check:types`, `check:style`, `start`.
- R-NINJASKELETON-04 : `docker-compose.yml` déclare le projet compose `ninja`, `postgres:16-alpine` sur `127.0.0.1:5443`, utilisateur, mot de passe et base `ninja`, le volume nommé explicitement `ninja-postgres` et un healthcheck `pg_isready`.
- R-NINJASKELETON-05 : `dev` ne lance le serveur que si `db:up` a réussi, sinon il nomme Postgres et sort en 1 ; serveur et Vite s'arrêtent ensemble.
- R-NINJASKELETON-06 : `test` tourne sur une base `ninja_test` du même conteneur, créée si absente par `server/src/test-support`, migrée et vidée avant chaque spec ; il ne touche jamais la base `ninja`, qui porte le vrai travail de Nicolas. Les fichiers de spec tournent l'un après l'autre.
- R-NINJASKELETON-07 : `ui/dist` est ignoré par git.
- R-NINJASKELETON-21 : les migrations `0001_schema_migration.sql` et `0002_action.sql` de `server/migrations` créent `schema_migration`, `action` et `action_result`.
- R-NINJASKELETON-22 : le serveur applique les migrations au démarrage, avant d'écouter ; un second démarrage sur une base migrée ne réapplique rien ; une migration en échec arrête le démarrage et la nomme.
- R-NINJASKELETON-23 : `createPostgresActionStore(pool)` implémente l'`ActionStore` du spike ; `createMemoryActionStore` est supprimée et les specs des packages `actions` et `http` tournent sur Postgres.
- R-NINJASKELETON-24 : les dépôts d'actions sont sérialisés par un verrou advisory de transaction : l'identifiant suit l'ordre de commit, et `add` ne se résout qu'après le commit.
- R-NINJASKELETON-25 : l'attente du long-poll reste dans le processus, dans l'`ActionLoop` du spike, inchangée : elle réveille les attentes après `add`, et une attente ne tient aucune connexion du pool.
- R-NINJASKELETON-26 : un résultat référence son action par clé étrangère et se relit dans l'ordre de dépôt ; actions et résultats survivent à un redémarrage.
- R-NINJASKELETON-41 : `GET /api/health` répond 200 `{ "status": "ok" }` quand `SELECT 1` répond sous 2 s, 503 `{ "status": "unavailable" }` sinon.
- R-NINJASKELETON-42 : en production, le serveur sert `ui/dist` : fichiers d'`/assets/` en cache immuable, 404 s'ils manquent ; tout autre `GET` hors `/api` rend `index.html` en `no-cache` ; `/api/*` inconnue répond 404 `{ "error": "not-found" }`.
- R-NINJASKELETON-43 : en dev, le serveur ne sert aucune interface.
- R-NINJASKELETON-44 : le démarrage suit l'ordre config, connexion, migrations, contrôle de `ui/dist`, écoute ; chaque échec écrit une ligne qui nomme sa cause (variable, `DATABASE_URL`, migration, chemin de l'interface) et sort en 1.
- R-NINJASKELETON-45 : la config lit `DATABASE_URL` (obligatoire), `PORT` (8080), `HOST` (`127.0.0.1`), `LONG_POLL_TIMEOUT_MS` (25000) et `NODE_ENV` ; le serveur écoute sur `HOST`, qui remplace l'adresse fixe `127.0.0.1` du spike.
- R-NINJASKELETON-46 : SIGTERM et SIGINT ferment le serveur puis le pool.
- R-NINJASKELETON-61 : la coquille montre l'en-tête (« Ninja » en `--font-script`, la date du jour en français), les onglets Forums, Reddit et X, et une zone de contenu vide ; aucune donnée du canvas, aucune ligne « claude connecté ».
- R-NINJASKELETON-62 : les onglets sont des chemins, `/forums`, `/reddit`, `/x`, lus et poussés par l'API History, sans bibliothèque de routage ; `/` et un chemin inconnu montrent Forums ; changer d'onglet pousse l'historique ; l'onglet courant porte `aria-current="page"`.
- R-NINJASKELETON-63 : `ui/src/styles/ninja.css` importe `colors_and_type.css`, `fonts.css` et `sketch.css` du module par leurs exports ; couleurs, typographie, espacements, rayons, traits et ombres n'y sont que des `var(--…)` du module ; aucun prop `style` dans les `.tsx`.
- R-NINJASKELETON-64 : `check:style` échoue, sous `ui/src`, sur un littéral de couleur (`#…`, `rgb(`, `hsl(`, nom de couleur), sur une longueur brute (`px`, `rem`, `em`) dans `color`, `background*`, `border*`, `font-size`, `font-family`, `line-height`, `letter-spacing`, `margin*`, `padding*`, `gap`, `border-radius`, `box-shadow`, et sur un prop `style` dans un `.tsx` ; `0`, `inherit`, `currentColor`, `transparent` et `none` passent.
- R-NINJASKELETON-65 : `ui/vite.config.ts` construit vers `ui/dist` avec les assets sous `/assets/`, et en dev passe `/api` au serveur sur `127.0.0.1:8081`.
- R-NINJASKELETON-81 : `apps/ninja/Dockerfile` a deux étapes depuis la racine ; l'image finale ne contient que les dépendances de production, `server/src`, `server/migrations` et `ui/dist`, avec `NODE_ENV=production`, `HOST=0.0.0.0`, `EXPOSE 8080`, `USER node` et `CMD node apps/ninja/server/src/main.ts`.
- R-NINJASKELETON-82 : `apps/ninja/Dockerfile.dockerignore` ne garde que les fichiers yarn de la racine, le manifeste de chaque workspace, les sources de `apps/ninja` et du module `robusta-design-system` ; ni spec, ni `dist`, ni `node_modules`.
- R-NINJASKELETON-83 : le README de l'app lance l'image avec `-p 127.0.0.1:8080:8080`.

### Acceptance Criteria

- AC-NINJASKELETON-1 : Given un clone du dépôt avec Docker et Node, When Nicolas lance `yarn dev:ninja`, Then le Postgres local démarre, le serveur et l'interface tournent, et la page s'ouvre sur la coquille avec les onglets Forums, Reddit et X. QA manuelle de Nicolas.
- AC-NINJASKELETON-2 : Given l'app lancée, When la boucle d'actions du spike est appelée (`POST /api/actions`, `GET /api/actions?after=<id>`, `POST /api/tasks/{id}/results`), Then elle répond comme avant le squelette, et les actions et leurs résultats, toujours rattachés à leur action, survivent à un redémarrage du serveur.
- AC-NINJASKELETON-3 : Given l'interface construite, When le serveur reçoit une requête sur `/` ou sur un chemin d'écran, Then il sert l'interface ; et une route `/api/...` inconnue ou un fichier d'`/assets/` absent répond 404, pas la page.
- AC-NINJASKELETON-4 : Given le dépôt à la racine, When Nicolas construit l'image (`docker build -f apps/ninja/Dockerfile .`) et la lance avec un `DATABASE_URL`, Then une seule origine sert l'interface et l'API, et le serveur applique les migrations au démarrage, sans rien réappliquer à un second démarrage sur une base déjà migrée. QA manuelle de Nicolas.
- AC-NINJASKELETON-5 : Given le style de la coquille, When on lit ses couleurs, typographie, espacements et rayons, Then ils viennent de `packages/robusta-design-system` et de nulle part ailleurs (BR-PYRAMID-6).
- AC-NINJASKELETON-6 : Given le serveur lancé, When on appelle `GET /api/health`, Then il répond 200 quand la base répond et 503 quand elle ne répond pas.
- AC-NINJASKELETON-7 : Given les cas limites, When ils sont rejoués, Then Postgres absent : le serveur refuse de démarrer avec un message qui nomme `DATABASE_URL` ; démon Docker arrêté : `yarn dev:ninja` dit que Postgres n'a pas pu démarrer et ne laisse pas le serveur tourner sans base ; port 5443 déjà pris : `db:up` échoue, et `db:up` comme `db:down` ne touchent pas la base de `apps/api` ; migration en échec : le serveur refuse de servir et nomme la migration ; build de l'interface absent : le serveur de production le dit au démarrage au lieu de répondre 404 partout ; base recréée à vide : un client dont `after` dépasse les identifiants repartis de 1 doit relire avec `after=0`. Le cas démon Docker arrêté est une QA manuelle de Nicolas.

## Boundaries

```
  module robusta-design-system ──(library)──→ app ninja
                                              [new: ninja-skeleton]
  Claude Code ──(HTTP)──→ app ninja [modified: action-loop-spike]
  app ninja, package server ──(SQL)──→ Postgres du docker-compose
  app ninja, package ui ──(fichiers statiques à la build)──→ package server
```

Dans l'app `ninja` :

```
  package ui ──(build: dist)──→ package server ──(SQL)──→ Postgres
  package ui ──(HTTP /api)────→ package server
```

La flèche `ui` vers `server` en HTTP est à l'exécution ; celle par fichiers est à la build. `server` n'importe aucun code de `ui`.

### HTTP API of app `ninja` — modified

Client code: package `ui`, Claude Code. Le squelette garde les routes du spike (`GET /api/actions?after=<id>`, `POST /api/actions`, `POST /api/tasks/{id}/results`, `GET /api/tasks/{id}/results`) et ajoute :

- `GET /api/health` : 200 `{ "status": "ok" }` quand la base répond, 503 `{ "status": "unavailable" }` sinon.
- `GET /*` hors `/api` : le `index.html` de l'interface construite, avec ses assets ; une route `/api/*` inconnue répond 404 `{ "error": "not-found" }`, un fichier d'`/assets/` absent répond 404.

Config lue au démarrage : `DATABASE_URL` (obligatoire), `PORT` (défaut 8080), `HOST` (défaut `127.0.0.1`), `LONG_POLL_TIMEOUT_MS`, `NODE_ENV`.

### library API of module `robusta-design-system` — unchanged

`ui` l'importe comme `robusta-build`, par son point d'entrée, sans fichier interne.

## Décisions

- 2026-12-03 — Postgres local sur `127.0.0.1:5443`, base `ninja`, volume `ninja-postgres`. Pourquoi : `apps/api` occupe 5442 et les deux tournent ensemble.
- 2026-12-03 — En dev, Vite sert l'interface avec un proxy `/api` vers le serveur ; le serveur ne sert l'interface construite qu'en production. Pourquoi : rechargement à chaud.
- 2026-12-03 — Base recréée à vide : les identifiants des actions repartent de 1. Pourquoi : un client relit avec `after=0`.
- 2026-12-03 — Soumise avec trois vérifications laissées à Nicolas en QA manuelle (D27) : AC-NINJASKELETON-1 (`yarn dev:ninja` avec le Postgres du docker-compose), AC-NINJASKELETON-4 (`docker build` et lancement de l'image, migrations au démarrage) et le cas démon Docker arrêté de AC-NINJASKELETON-7. Pourquoi : Docker Desktop ne répondait pas pendant le run ; les 127 tests tournent sur un Postgres de test, les chemins de code sont couverts.

## Documentation updates

- changed `apps/ninja/README.md` : commandes, configuration, routes, image et section de QA manuelle
- changed `CLAUDE.md` à la racine : `apps/ninja` et `yarn dev:ninja` listés
- changed `README.md` à la racine : Ninja ajouté à la vue d'ensemble
- create `apps/ninja/ninja.archi.md` — why: une app, deux packages, un manifeste, une origine, lien avec `apps/api` ; reste à écrire, aucun agent ne tient les `*.archi.md`

## Dependencies

- Dep 1: `action-loop-spike` SUBMITTED, levée.
