---
lastUpdate: '2026-12-03'
feature: ninja-skeleton
infix: NINJASKELETON
status: ACTIVE
dependsOn: action-loop-spike
reintegration: '2026-12-03'
---

# Story : Squelette de l'app Ninja

## Story

En tant qu'éditeur qui construit Ninja, je veux une app `apps/ninja` qui démarre en local, avec un serveur, une interface et un Postgres, et qui se construit en une image Docker, afin que les stories d'écrans (`forum-reply` et les suivantes) et le déploiement (`ninja-deploy`) partent d'une base qui tourne.

## Contexte & objectif

`action-loop-spike` a posé à plat dans `apps/ninja` (package `@robusta/ninja`) un serveur Fastify minimal avec la boucle d'actions en long-poll. Le squelette range l'app : le serveur passe sous `server/`, l'interface vient sous `ui/`, avec un Postgres local, une image Docker et une origine. Il reprend les conventions de `apps/api` (Fastify, Postgres, Dockerfile, docker-compose, voir `apps/api/api.archi.md`), sans son absence d'auth : l'auth est le sujet de `ninja-deploy`.

L'app a un seul manifeste, `apps/ninja/package.json` ; `ui/` et `server/` sont des packages, des dossiers simples avec leur `tsconfig.json` et leur point d'entrée. Les `workspaces` de la racine ne changent pas. Les scripts (`dev`, `build`, `test`, `db:up`, `db:down`) vivent dans le manifeste de l'app, et `yarn dev:ninja` à la racine l'appelle.

L'interface est une coquille : l'en-tête, les onglets Forums, Reddit, X et la zone de contenu vide, sur la moitié gauche de l'écran du canvas Claude Design « Ninja ». Les écrans (tâche, brouillon, bilan) viennent avec `forum-reply`. Les données du canvas sont fictives et ne sont pas reprises.

## Décisions de mise en place

- Postgres local : `127.0.0.1:5443`, base `ninja`, volume `ninja-postgres` ; `apps/api` occupe 5442 et les deux tournent ensemble.
- Dev : l'interface est servie par Vite avec un proxy `/api` vers le serveur, pour le rechargement à chaud ; le serveur sert l'interface construite en production seulement.
- Base recréée à vide : les identifiants des actions repartent de 1.

## Acceptance Criteria

- AC-NINJASKELETON-1 : Given un clone du dépôt avec Docker et Node, When Nicolas lance `yarn dev:ninja`, Then le Postgres local démarre, le serveur et l'interface tournent, et la page s'ouvre sur la coquille avec les onglets Forums, Reddit et X.
- AC-NINJASKELETON-2 : Given l'app lancée, When la boucle d'actions du spike est appelée (`POST /api/actions`, `GET /api/actions?after=<id>`, `POST /api/tasks/{id}/results`), Then elle répond comme avant le squelette, et les actions et leurs résultats, toujours rattachés à leur action, survivent à un redémarrage du serveur.
- AC-NINJASKELETON-3 : Given l'interface construite, When le serveur reçoit une requête sur `/` ou sur un chemin d'écran, Then il sert l'interface ; et une route `/api/...` inconnue ou un fichier d'`/assets/` absent répond 404, pas la page.
- AC-NINJASKELETON-4 : Given le dépôt à la racine, When Nicolas construit l'image (`docker build -f apps/ninja/Dockerfile .`) et la lance avec un `DATABASE_URL`, Then une seule origine sert l'interface et l'API, et le serveur applique les migrations au démarrage, sans rien réappliquer à un second démarrage sur une base déjà migrée.
- AC-NINJASKELETON-5 : Given le style de la coquille, When on lit ses couleurs, typographie, espacements et rayons, Then ils viennent de `packages/robusta-design-system` et de nulle part ailleurs (BR-PYRAMID-6).
- AC-NINJASKELETON-6 : Given le serveur lancé, When on appelle `GET /api/health`, Then il répond 200 quand la base répond et 503 quand elle ne répond pas.
- AC-NINJASKELETON-7 : Given les cas limites, When ils sont rejoués, Then Postgres absent : le serveur refuse de démarrer avec un message qui nomme `DATABASE_URL` ; démon Docker arrêté : `yarn dev:ninja` dit que Postgres n'a pas pu démarrer et ne laisse pas le serveur tourner sans base ; port 5443 déjà pris : `db:up` échoue, et `db:up` comme `db:down` ne touchent pas la base de `apps/api` ; migration en échec : le serveur refuse de servir et nomme la migration ; build de l'interface absent : le serveur de production le dit au démarrage au lieu de répondre 404 partout ; base recréée à vide : un client dont `after` dépasse les identifiants repartis de 1 doit relire avec `after=0`.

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

Client code: package `ui`, Claude Code. Le squelette ne crée aucune route métier ; il garde celles du spike (`GET /api/actions?after=<id>`, `POST /api/actions`, `POST /api/tasks/{id}/results`) et ajoute :

- `GET /api/health` : 200 `{ "status": "ok" }` quand la base répond, 503 sinon.
- `GET /*` hors `/api` : le `index.html` de l'interface construite, avec ses assets ; une route `/api/*` inconnue répond 404 `{ "error": "not-found" }`, un fichier d'`/assets/` absent répond 404.

Config lue au démarrage : `DATABASE_URL` (obligatoire), `PORT` (défaut 8080).

### library API of module `robusta-design-system` — unchanged

`ui` l'importe comme `robusta-build`, par son point d'entrée, sans fichier interne.

## Documentation updates

- create `apps/ninja/README.md` — why: commandes (`yarn dev:ninja`, `db:up`, test, image), configuration, routes
- create `apps/ninja/ninja.archi.md` — why: une app, deux packages, un manifeste, une origine, lien avec `apps/api`
- change `CLAUDE.md` à la racine — why: lister `apps/ninja` et `yarn dev:ninja`
- change `README.md` à la racine — why: ajouter Ninja à la vue d'ensemble

## Dependencies

- Dep 1: `action-loop-spike` SUBMITTED, pour que le squelette reprenne le serveur et la boucle d'actions qu'il a posés à plat dans `apps/ninja`, et les range sous `server/`.
