# Architecture: api

**Last updated:** 2026-11-30
**Kind:** app

## Parent

- [root](../../root.archi.md)

## Overview

`@robusta/api` est l'API HTTP de Robusta Build : un serveur Node.js, sur Fastify et Postgres, que les sites appellent depuis le navigateur. Il porte les listes d'attente, aujourd'hui Rooftop. Il n'envoie aucun e-mail et ne pose aucun cookie. Au démarrage, `src/main.ts` lit l'environnement par `src/config.ts`, applique les migrations de `migrations/`, puis écoute sur `0.0.0.0`. L'image Docker (`Dockerfile`) lance `src/main.ts` sur le port 8080 ; `deploy/deploy.sh` la construit, la pousse dans l'ECR et la lance sur la machine d'un environnement.

## Apps, modules, packages

- package `http` — l'instance Fastify : contrôle de l'origine contre les origines exactes de `CORS_ORIGINS` (403 sinon, jamais `*`), limite de corps de 4096 octets (413), JSON seulement (415), corps d'erreur, journaux JSON, et un plugin par groupe de routes (`waitlist-routes.ts`).
- package `waitlist` — la décision métier d'une liste d'attente : le leurre d'abord (mis en quarantaine, jamais listé), puis l'adresse, puis l'entrée ; la sortie par jeton ou par adresse. Parle à Postgres par un `Pick<Pool, 'query'>`.
- package `db` — les migrations de `migrations/`, appliquées au démarrage dans l'ordre de leur nom ; la table `schema_migration` garde le nom de chacune appliquée.
- package `deploy` — la commande de déploiement, lancée depuis le portable : `deploy.sh <recette|prod>` lit `deploy/env/<env>.env`, construit le commit, pousse l'image dans l'ECR `robusta-build/api`, puis envoie `machine.sh` à la machine de l'environnement par un `aws ssm send-command`. `machine.sh` remplace le conteneur `api`, relance l'image précédente en cas d'échec et dépose le site auprès du proxy (`robusta-proxy-site`). Hors de l'image.
- `src/config.ts` — `loadConfig` lit `DATABASE_URL` et `CORS_ORIGINS` (obligatoires) et `PORT` (8080 par défaut), et nomme la variable refusée, jamais sa valeur.
- `src/test-support/database.ts` — l'aide des tests, hors API.

## Diagram

```
  Arrow = depends on, labelled with the kind of API.

  app robusta-build
  browser, join popup
     │
     │ HTTP
     ↓
  app api
  ┌────────────────────────────────────────────┐
  │ main.ts ──→ config                         │
  │    │──────→ db (migrate)                   │
  │    └──────→ http ──→ waitlist              │
  └────────────────────────────────────────────┘
     │
     │ SQL (pg)
     ↓
  Postgres 16: waitlist_entry, waitlist_quarantine,
  schema_migration

  maintainer, laptop
     │
     │ CLI
     ↓
  package deploy: deploy.sh ──CLI (aws ssm)──→ machine.sh, on the machine
     │                                            │
     │ CLI (git, docker buildx, aws)              │ CLI (docker, aws, curl,
     ↓                                            │ robusta-proxy-site)
  ECR robusta-build/api                           ↓
                                         container api, 127.0.0.1:7317
```

## Boundaries

### HTTP API of app `api`

Client code: app `robusta-build`, `src/waitlist/client.ts`, depuis le navigateur.

- `POST /waitlists/rooftop`, corps `{ "email", "website" }` : 200 `{ "status": "joined" }`, y compris quand `website` est non vide ou absent ; 422 `wrong-address` ; 400 si le corps n'est pas un objet ; 413 au-dessus de la limite ; 415 si le type de contenu n'est pas JSON.
- `POST /waitlists/rooftop/leave`, corps `{ "email" }` : 200 `{ "status": "left" }`, que l'adresse soit connue ou non ; 422 `wrong-address` ; 400 si le corps n'est pas un objet ; 413 au-dessus de la limite ; 415 si le type de contenu n'est pas JSON.
- `DELETE /waitlists/rooftop/{token}` : prend le jeton de sortie. 200 `{ "status": "left" }`, que le jeton soit connu ou non.
- Toute origine hors de `CORS_ORIGINS` : 403.

### library API of package `waitlist` in app `api`

```ts
type WaitlistName = 'rooftop'
type Submission, JoinOutcome = 'joined' | 'quarantined' | 'wrong-address'
type LeaveOutcome = 'left' | 'wrong-address'

interface Waitlist {
  /** Decoy first, then the address; an existing entry is never updated. */
  join(submission: Submission): Promise<JoinOutcome>;
  /** An unknown token does nothing. */
  leave(token: string): Promise<void>;
  /** Known or not, the address is left; the quarantine is never touched. */
  leaveByAddress(email: unknown): Promise<LeaveOutcome>;
}

createWaitlist(name: WaitlistName, pool: Pick<Pool, 'query'>): Waitlist
```

### library API of package `http` in app `api`

```ts
type ServerConfig

buildServer(config: ServerConfig): FastifyInstance // built, not listening
```

### library API of package `db` in app `api`

```ts
migrate(pool: Pool, directory: string): Promise<void>
class MigrationError
```

### CLI API of package `deploy` in app `api`

Client code : le mainteneur, sur son portable, session SSO ouverte.

```
apps/api/deploy/deploy.sh <recette|prod>
env      AWS_PROFILE (défaut 869935097969_AdministratorAccess), région eu-west-3
stdout   le tag déployé (12 caractères du sha de HEAD)
exit 0   déployé
exit 1   une étape a échoué : ECR, machine, build, push, send-command, machine
exit 2   usage : environnement, fichier d'environnement, arbre modifié, branche
         (prod : main seulement), session SSO
```

`deploy/env/<env>.env` porte `MACHINE_TAG`, `SSM_PARAMETER`, `DOMAIN`, `CORS_ORIGINS` et, pour prod, `REQUIRED_BRANCH`. Le paramètre SSM n'est lu que par la machine.

## Dependencies

- Depends on: `fastify`, `pg` ; Postgres 16 à l'exécution. Aucune dépendance workspace. Le package `deploy` appelle `git`, `docker buildx`, `aws`, `jq` et, sur la machine, `robusta-proxy-site` de l'infrastructure.
- Used by: `apps/robusta-build`, par HTTP seulement, sans dépendance de build.
