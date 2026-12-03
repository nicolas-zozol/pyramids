---
lastUpdate: '2026-12-03'
feature: ninja-skeleton
infix: NINJASKELETON
status: ACTIVE
dependsOn: action-loop-spike
---

# Story : Squelette de l'app Ninja

## Story

En tant qu'éditeur qui construit Ninja, je veux une app `apps/ninja` qui démarre en local, avec un serveur, une interface et un Postgres, et qui se construit en une image Docker, afin que les stories d'écrans (`forum-reply` et les suivantes) et le déploiement (`ninja-deploy`) partent d'une base qui tourne.

## Contexte & objectif

`action-loop-spike` a posé dans `apps/ninja` un serveur Fastify minimal avec la boucle d'actions en long-poll. Le squelette construit l'app autour : deux packages (`ui`, `server`), un Postgres local, une image Docker, une origine. Il reprend les conventions de `apps/api` (Fastify, Postgres, Dockerfile, docker-compose, voir `apps/api/api.archi.md`), sans son absence d'auth : l'auth est le sujet de `ninja-deploy`.

L'interface est une coquille : l'en-tête, les onglets Forums, Reddit, X et la zone de contenu vide, sur la moitié gauche de l'écran du canvas Claude Design « Ninja ». Les écrans (tâche, brouillon, bilan) viennent avec `forum-reply`. Les données du canvas sont fictives et ne sont pas reprises.

## Acceptance Criteria

- AC-NINJASKELETON-1 : Given un clone du dépôt avec Docker et Node, When Nicolas lance `yarn dev:ninja`, Then le Postgres local démarre, le serveur et l'interface tournent, et la page s'ouvre sur la coquille avec les onglets Forums, Reddit et X.
- AC-NINJASKELETON-2 : Given l'app lancée, When la boucle d'actions du spike est appelée (`POST /api/actions`, `GET /api/actions?after=<id>`), Then elle répond comme avant le squelette, et les actions survivent à un redémarrage du serveur.
- AC-NINJASKELETON-3 : Given l'interface construite, When le serveur reçoit une requête sur `/` ou sur un chemin d'écran, Then il sert l'interface, et une route `/api/...` inconnue répond 404 en JSON, pas la page.
- AC-NINJASKELETON-4 : Given le dépôt à la racine, When Nicolas construit l'image (`docker build -f apps/ninja/Dockerfile .`) et la lance avec un `DATABASE_URL`, Then une seule origine sert l'interface et l'API, et le serveur applique les migrations au démarrage.
- AC-NINJASKELETON-5 : Given le style de la coquille, When on lit ses couleurs, typographie, espacements et rayons, Then ils viennent de `packages/robusta-design-system` et de nulle part ailleurs (BR-PYRAMID-6).
- AC-NINJASKELETON-6 : Given les cas limites, When ils sont rejoués, Then Postgres absent : le serveur refuse de démarrer avec un message qui nomme `DATABASE_URL` ; port 5443 déjà pris : `db:up` échoue sans toucher la base de `apps/api` ; build de l'interface absent : le serveur de production le dit au démarrage au lieu de répondre 404 partout.

## Boundaries

```
  module robusta-design-system ──(library)──→ package ui [new]
  package ui ──(build, fichiers statiques)──→ package server [new]
  Claude Code, ui ──(HTTP)──→ package server [modified: action-loop-spike]
  package server ──(SQL)──→ Postgres du docker-compose
```

### HTTP API of package `server` in app `ninja` — modified

Client code: package `ui`, Claude Code. Le squelette ne crée aucune route métier ; il garde celles du spike et ajoute :

- `GET /api/health` : 200 `{ "status": "ok" }` quand la base répond, 503 sinon.
- `GET /*` hors `/api` : le `index.html` de l'interface construite, avec ses assets ; les routes `/api/*` inconnues répondent 404 `{ "error": "not-found" }`.

Config lue au démarrage : `DATABASE_URL` (obligatoire), `PORT` (défaut 8080).

### library API of module `robusta-design-system` — unchanged

`ui` l'importe comme `robusta-build`, par son point d'entrée, sans fichier interne.

## Open Questions & Gaps

- OQ-NINJASKELETON-1 : Où vivent les packages `ui` et `server`, et comment le workspace racine les voit-il ?
- Proposition: `apps/ninja/ui` et `apps/ninja/server`, déclarés par `apps/ninja/*` dans les `workspaces` de la racine ; noms `@robusta/ninja-ui` et `@robusta/ninja-server`.
- Rationale: la racine ne liste que `apps/*` et `packages/*` ; ce motif garde chaque package sous l'app.
- Rloq: false
- Resolution: lgtm (storyman)

- OQ-NINJASKELETON-2 : Quel port hôte pour le Postgres local de Ninja ?
- Proposition: `127.0.0.1:5443`, base `ninja`, volume `ninja-postgres`.
- Rationale: `apps/api` occupe 5442 ; les deux doivent tourner ensemble.
- Rloq: false
- Resolution: lgtm (storyman)

- OQ-NINJASKELETON-3 : En dev, l'interface est-elle servie par Vite avec un proxy `/api` vers le serveur, ou par le serveur seul sur l'interface construite ?
- Proposition: Vite en dev avec proxy `/api`, pour garder le rechargement à chaud ; le serveur sert l'interface construite en prod seulement.
- Rationale: outil interchangeable, le même que `robusta-build` ; le comportement en prod ne change pas.
- Rloq: false
- Resolution: lgtm (storyman)

## Documentation updates

- create `apps/ninja/README.md` — why: commandes (`yarn dev:ninja`, `db:up`, test, image), configuration, routes
- create `apps/ninja/ninja.archi.md` — why: app, deux packages, une origine, lien avec `apps/api`
- change `CLAUDE.md` à la racine — why: lister `apps/ninja` et `yarn dev:ninja`
- change `README.md` à la racine — why: ajouter Ninja à la vue d'ensemble

## Dependencies

- Dep 1: `action-loop-spike` SUBMITTED, pour que le squelette reprenne le serveur et la boucle d'actions qu'il a posés.
