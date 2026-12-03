---
lastUpdate: '2026-12-03'
feature: ninja-skeleton
infix: NINJASKELETON
---

# Brainstorm : Squelette de l'app Ninja

Participants: bsman (autonomous)

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Decision (autonomous):** for review.

Sources read: the story, the epic, the story `action-loop-spike`, `apps/api` (package.json, Dockerfile, docker-compose.yml, migrations), the root `package.json` and `CLAUDE.md`, the prototype. `apps/ninja` does not exist yet in the code.

---

## Acceptance Criteria challenge

Verdict per AC of the story:

- AC-NINJASKELETON-1: testable by hand and by a script (`yarn dev:ninja` answers on the shell page). Sufficient for the happy path. The "port taken" and "Docker daemon absent" cases are in AC-6 or missing, see below.
- AC-NINJASKELETON-2: testable, but it covers the actions only. The spike also stores results (`POST /api/tasks/{id}/results`, AC-ACTIONLOOP-5), which the story does not say survive a restart. Insufficient.
- AC-NINJASKELETON-3: testable, business language is thin ("chemin d'écran") but readable. The missing asset case is not covered.
- AC-NINJASKELETON-4: testable. "Applique les migrations au démarrage" says nothing of a second start or of a failing migration.
- AC-NINJASKELETON-5: testable only if a check exists (`check:source` of `robusta-build` plays this role). The AC does not say how it is verified; it is a Gap of the design, not of the story.
- AC-NINJASKELETON-6: three unrelated cases in one AC, each testable alone. Proposal: split into three AC so each fails on its own. `GET /api/health` is in the Boundaries and has no AC.

Business edge cases proposed to storyman:

- Proposed to storyman: Given des résultats déposés par `POST /api/tasks/{id}/results`, When le serveur redémarre, Then ils sont encore rattachés à leur action (complète AC-2).
- Proposed to storyman: Given la base recréée à vide (volume supprimé) et un `curl` de Claude Code qui garde un `after` plus grand que tout identifiant, When il rappelle `GET /api/actions?after=<id>`, Then il ne reste pas bloqué sans alerte : la story dit si les identifiants repartent de 1 et ce que le client doit faire.
- Proposed to storyman: Given l'image lancée, When le navigateur demande `/assets/inconnu.js`, Then la réponse est un 404, pas `index.html` (complète AC-3).
- Proposed to storyman: Given une migration qui échoue au démarrage, When le serveur démarre, Then il refuse de servir et nomme la migration en cause ; Given un second démarrage sur une base déjà migrée, Then rien n'est réappliqué (complète AC-4).
- Proposed to storyman: Given le démon Docker arrêté, When Nicolas lance `yarn dev:ninja`, Then le message dit que Postgres n'a pas pu démarrer, sans laisser le serveur tourner sans base (complète AC-1 et AC-6).
- Proposed to storyman: Given la base de `apps/api` qui tourne sur 5442 et celle de Ninja sur 5443, When `db:down` de Ninja est lancé, Then la base de `apps/api` reste intacte (AC-6 le dit pour `db:up` seulement).

---

## 1. Product Role

Problem: say what the skeleton is and is not.

Decision (autonomous): the skeleton is the runnable base of `apps/ninja`: server, empty shell UI, local Postgres, Docker image. It carries no business route and no screen beyond the shell.

Rationale: `forum-reply` and `ninja-deploy` need a base that runs; the story already draws this line.

---

## 2. Target Audience

Decision (autonomous): one user, Nicolas, plus Claude Code as a second client. Both run on the same machine at first.

Rationale: the epic states it; no multi-user concern at the skeleton.

---

## 3. Core Problem

Problem: the spike proves the loop in memory; the next stories need persistence, a UI host and an image, and a decision on how the app is laid out so they do not each reinvent it.

Decision (autonomous): the core problem is the layout of the app (manifest, packages, dev and prod serving), more than the code volume.

Rationale: the layout is what the later stories (`forum-reply`, `ninja-deploy`) lean on, and it is where the story and the epic disagree (see Gap-NINJASKELETON-1).

---

## 4. Unique Value Proposition

Decision (autonomous): same conventions as `apps/api` (Fastify, Postgres, migrations at start, Dockerfile built from the root), so the deploy path of the epic reuses what exists.

Rationale: lowest cost and least surprise; the difference with `apps/api` is only the UI served by the same origin.

---

## 5. Functional Scope

In: `yarn dev:ninja`, `db:up` and `db:down` on 5443, Postgres persistence of actions and results, migrations at start, `GET /api/health`, static serving with SPA fallback, JSON 404 under `/api`, the shell page with three tabs, Dockerfile, README and archi docs.

Out: auth (`ninja-deploy`), any business route or screen (`forum-reply`), the X screen, deploy scripts, a shared module.

Decision (autonomous): scope as the story writes it.

Rationale: nothing to add; the missing pieces are edge cases of the AC, not scope.

---

## 6. Core Features

### Feature: local run

Capability: one command starts Postgres, the server and the UI with hot reload (Vite proxy on `/api`).

Acceptance Criteria: AC-NINJASKELETON-1 (sufficient for the happy path), AC-NINJASKELETON-6 (Postgres absent, port taken).
- Proposed to storyman: the Docker daemon stopped case above.

Test Approach: manual run by Nicolas, plus a script test that starts the server against a test database and calls `/api/health`.

---

### Feature: persistent action loop

Capability: the spike's routes keep their contract, with actions and results stored in Postgres.

Acceptance Criteria: AC-NINJASKELETON-2 (insufficient as written).
- Proposed to storyman: results survive a restart; the empty-base case with a high `after`.

Test Approach: automated API integration tests against a real Postgres (the same suite as the spike, re-run), plus a restart test.

---

### Feature: one origin, UI and API

Capability: the server serves the built UI with SPA fallback; `/api/*` unknown answers a JSON 404.

Acceptance Criteria: AC-NINJASKELETON-3, AC-NINJASKELETON-4.
- Proposed to storyman: the missing asset case; the failing and the repeated migration.

Test Approach: integration tests on the server with a fixture build of the UI; a smoke test of the Docker image (`docker build`, run, `curl /` and `/api/health`).

---

### Feature: design system only

Capability: the shell takes colors, typography, spacing and radii from the design system module.

Acceptance Criteria: AC-NINJASKELETON-5.

Test Approach: a source check like `check:source` of `robusta-build` that fails on a raw color or a CSS value outside the design system tokens.

---

## 7. Critical Edge Cases

Decision (autonomous): the business edge cases are the ones listed in the Acceptance Criteria challenge above; none is repeated here.

Rationale: they belong to the story, storyman folds them.

---

## 8. Non-Functional Constraints

- Security: no auth in the skeleton; the server binds the loopback in dev and the story does not claim a prod-safe origin (that is `ninja-deploy`). The Postgres port is bound to `127.0.0.1`.
- Cost: no new infra.
- Performance: a long-poll holds a connection up to the configured timeout; Fastify and `pg` handle one user and one agent.
- Compliance: none.

Decision (autonomous): auth stays out, the image must not be exposed before `ninja-deploy`.

Rationale: the story already splits them.

---

## 9. External Dependencies

- Docker (compose for Postgres, daemon for the image), Node 22, yarn 4.
- Postgres 16 image, as `apps/api`.
- Module `packages/robusta-design-system`, built by `yarn build:deps` before the UI build.

Decision (autonomous): `yarn dev:ninja` runs the module's build first (as `build:robusta` does through `build:deps`), and the Dockerfile builds the module before the UI.

Rationale: the site consumes the `dist/` of the module; an image built on a clean checkout has no `dist/`.

---

## 10. Major Risks

- Layout drift: two manifests under one app contradict the epic and the vocabulary (Gap-NINJASKELETON-1). Cost grows with each story that adds a script or a dependency.
- Docker build: yarn 4 needs the manifest of every workspace in the image; `apps/api` solves it with `Dockerfile.dockerignore`. Ninja needs the same file.
- Test database: tests need a Postgres on 5443; CI without Docker cannot run them.
- Port clash: 5443 and 8080 may be taken on Nicolas's machine.

Decision (autonomous): treat the layout as the first risk and raise it as a Gap; the others are design details.

Rationale: only the layout moves a boundary.

---

## 11. Boundaries

The story draws its boundaries with two manifests (`ui`, `server` as workspaces). Under the epic, the same boundaries read as packages of one app. Sketch, with the epic's reading:

```
  module robusta-design-system ──(library)──→ app ninja
                                              [new: ninja-skeleton]
  Claude Code ──(HTTP)──→ app ninja [modified: action-loop-spike]
  app ninja, package server ──(SQL)──→ Postgres du docker-compose
  app ninja, package ui ──(fichiers statiques à la build)──→ package server
```

Inside app `ninja` (one zoom: its packages):

```
  package ui ──(build: dist)──→ package server ──(SQL)──→ Postgres
  package ui ──(HTTP /api)────→ package server
```

The arrow ui to server by HTTP is at run time; the arrow by files is at build time. The dependency of `server` on the files of `ui` is in the build only; `server` imports no code from `ui`.

### HTTP API of app `ninja` — modified

Client code: package `ui`, Claude Code. Real names to keep from the spike: `GET /api/actions?after=<id>`, `POST /api/actions`, `POST /api/tasks/{id}/results` (grep of the code finds nothing yet, the spike is a story; names come from `action-loop-spike.story.md`).

New in the skeleton:

- `GET /api/health`: 200 `{ status: 'ok' }`, 503 when the base does not answer.
- `GET /*` outside `/api`: the built `index.html` and its assets; unknown `/api/*`: 404 `{ error: 'not-found' }`.

### library API of module `robusta-design-system` — unchanged

`ui` imports it by its entry point, as `robusta-build` does.

---

## Open Questions & Gaps

---

## Next Steps

- `rbc:storyman update ninja-skeleton avec brainstorm`: fold the Gap once arbitrated (OQ-NINJASKELETON-1 of the story follows it, the story's Boundaries and its package names change if the single manifest wins), split AC-6, add the proposed edge cases to AC-2, AC-3 and AC-4, add an AC for `GET /api/health`.
- `rbc:designman` after the story: the migration runner (shared with `apps/api` or copied; no module before a second consumer, BR-PYRAMID-12), the `Dockerfile.dockerignore` of the app, the source check for AC-5, the id sequence after a database reset.
