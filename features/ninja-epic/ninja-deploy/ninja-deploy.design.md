---
lastUpdate: '2026-12-03'
feature: ninja-deploy
infix: NINJADEPLOY
status: IMPLEMENTED
statusDate: '2026-12-04'
commit: '1ac9d25'
sources: './ninja-deploy.story.md, ./ninja-deploy.brainstorm.md, ../ninja.epic.md, ../../api-deploy/api-deploy.design.md'
---

# Design : déployer Ninja sur l'infra Robusta, derrière une authentification

Status note: validated by boss atw

## Goal

Deux livrables. Un package `deploy` dans l'app `ninja`, copie adaptée de celui de `apps/api` : `deploy.sh prod` construit et pousse l'image, `machine.sh` remplace le conteneur `ninja` sur `robusta-machine`, lui passe la base et les deux secrets d'auth, et dépose le site sous le slug `ninja`. Un package `auth` dans le package `server` : un filtre sur chaque requête, la connexion de Nicolas par mot de passe et cookie de session signé, le jeton Bearer de Claude Code sur `/api/*` seulement, et l'origine de chaque action enregistrée. Le pourquoi : [la story](./ninja-deploy.story.md).

## Boundaries

```
  maintainer, laptop
      │ CLI
      ↓
  package deploy [new] ──CLI──→ git, docker buildx, aws (STS, ECR, EC2, SSM)
      │ CLI, one SSM send-command (base64 payload)
      ↓
  machine.sh, on robusta-machine [new]
      │──CLI──→ aws (ECR login, 2 SSM parameters), docker, curl, jq, flock
      │──CLI──→ robusta-proxy-site put ninja [unchanged, infra] ──→ Caddy
      ↓
  container ninja, 127.0.0.1:7318

  Nicolas, browser ──HTTP, cookie──→ package server [modified]
  Claude Code ──────HTTP, Bearer──→ package server [modified]
  package ui [modified] ──HTTP /api──→ package server
  package server/http [modified] ──library──→ package server/auth [new]
  package server/actions [modified] ──library (type)──→ package server/auth
```

`deploy` est hors de l'image et n'importe rien de `server` ni de `ui`. `auth` n'importe que les types de Fastify ; `http` l'appelle depuis `buildServer`, `config.ts` et `actions` n'en importent que des types. Les chemins et noms du package `server` sont ceux du [design de ninja-skeleton](../ninja-skeleton/ninja-skeleton.design.md) et du code du spike.

### CLI API of package `deploy` in app `ninja` — new

Path : `apps/ninja/deploy`. Client code : le mainteneur, sur son portable, session SSO ouverte. Contrat de [`apps/api/deploy`](../../api-deploy/api-deploy.design.md), un seul environnement :

```
apps/ninja/deploy/deploy.sh prod
env      AWS_PROFILE, défaut 869935097969_AdministratorAccess ; région eu-west-3
stdout   une seule ligne en cas de succès : le tag déployé
stderr   l'avancement, puis la sortie de la machine recopiée
exit 0   déployé
exit 1   une étape a échoué : dépôt ECR absent, machine introuvable ou
         ambiguë, build ou push, send-command, échec rapporté par la machine
exit 2   usage : argument autre que prod, fichier d'environnement invalide,
         arbre modifié, branche autre que REQUIRED_BRANCH, session absente,
         expirée ou d'un autre compte
```

Fichier `apps/ninja/deploy/env/prod.env`, `KEY=value`, `#` en commentaire, toutes les clés obligatoires :

```
MACHINE_TAG          valeur du tag Name de la machine
SSM_PARAMETER        SecureString {host, port, db, user, password} de la base
AUTH_SSM_PARAMETER   SecureString {password, token} des secrets d'auth
DOMAIN               domaine du site déposé au Caddy
REQUIRED_BRANCH      la branche courante doit la valoir
```

### CLI API of `machine.sh` in package `deploy` — new

Client code : `deploy.sh`, par la commande unique de `AWS-RunShellScript` :

```
echo <base64 du payload> | base64 -d | bash
payload  lignes d'assignation des entrées, puis le contenu de machine.sh
entrées  ENVIRONMENT, IMAGE (registre/robusta-build/ninja:<tag>), TAG, REGION,
         SSM_PARAMETER, AUTH_SSM_PARAMETER, DOMAIN : aucune n'est un secret
réglages LOCK_FILE, READY_TIMEOUT (60 s), PROXY_RETRY_DELAY (10 s) ; tests seulement
stdout   l'avancement, dernière ligne `deployed <tag>`
stderr   `<étape>: <cause>`, puis les journaux du conteneur après un échec
exit 0   déployé et site connu du Caddy
exit 1   échec, cause sur stderr
```

Étapes de `apps/api/deploy/machine.sh`, sous un verrou `flock` propre à Ninja : outils, login ECR et pull, lecture des deux paramètres, remplacement du conteneur `ninja`, attente sur `GET /api/health`, dépôt du site, vérification de la redirection HTTPS. Un échec avant le remplacement laisse l'ancien conteneur intact.

### HTTP API of package `server` in app `ninja` — modified

Client code : package `ui` (navigateur, cookie), Claude Code (Bearer). Les routes de `ninja-skeleton` et des stories d'écran ne changent pas de forme ; elles passent derrière le filtre.

```
POST /api/login   body { password: string } (JSON)
                  200 {} + Set-Cookie ninja_session=<value>; HttpOnly; Secure;
                      SameSite=Strict; Path=/; Max-Age=<SESSION_DAYS × 86400>
                  400 { error: 'bad-request' }  corps absent ou password non chaîne
                  401 { error: 'unauthorized' } mot de passe faux, ou un en-tête
                      Authorization présent
                  429 { error: 'throttled' } + Retry-After  limite atteinte,
                      quel que soit le mot de passe
GET  /login       200 text/html, la page de connexion ; 401 avec Authorization
GET  /api/health  inchangée, jamais filtrée : 200 { status: 'ok' }
                  | 503 { status: 'unavailable' }
autre /api/*      cookie de session ou Bearer ; sinon 401 { error: 'unauthorized' }
hors /api         cookie de session seulement ; sinon 401 text/html, la page de
                  connexion en corps (`/`, `/forums`, `/assets/*`…)
Action            gagne origin: 'session' | 'api-token', posé par le serveur
```

Avec l'auth désactivée (développement), ni filtre ni routes de connexion : `/login` et `/api/login` répondent 404.

### library API of package `auth` in package `server` — new

Path : `apps/ninja/server/src/auth/index.ts`. Client code : package `http` (`buildServer`), `server/src/config.ts` et package `actions` (types seulement).

Types :

```ts
type Credential = 'session' | 'api-token';

type AuthSettings = {
  password: string;
  apiToken: string;
  sessionDays: number;
  now?: () => number; // epoch ms ; tests seulement
};

type AuthMode = AuthSettings | 'disabled';

// FastifyRequest.credential: Credential, posé par le filtre avant tout handler
```

Interfaces :

```ts
interface Auth {
  /** filtre onRequest à la racine, GET /login, POST /api/login ; 'disabled' : aucun filtre, chaque requête vaut 'session' */
  registerAuth(app: FastifyInstance, auth: AuthMode): void;
}
```

Client code, `buildServer` du package `http` :

```ts
import { registerAuth } from '../auth/index.ts';

const app = Fastify(options);
registerAuth(app, auth); // avant toute route : le filtre couvre aussi le 404 et l'UI servie
app.register(actionRoutes, { loop, longPollTimeoutMs });
// dans actionRoutes, POST /api/actions :
// loop.publish({ ...parseNewAction(request.body), origin: request.credential })
```

### library API of package `actions` in package `server` — modified

`Action` et `NewAction` gagnent un champ ; `ActionStore` le persiste, `ActionLoop` le rend tel quel.

```ts
type Action = { id: number; type: 'open-url'; url: string; origin: Credential; createdAt: string };
type NewAction = { type: 'open-url'; url: string; origin: Credential };
```

`parseNewAction` ignore un `origin` du corps : seule la route le pose.

### library API of package `http` in package `server` — modified

```ts
type ServerConfig = {
  store: ActionStore;
  pool: Pool;
  auth: AuthMode;
  // … longPollTimeoutMs, uiDirectory, logStream de ninja-skeleton
};
```

### library API of package `server` in app `ninja` — modified

`server/src/config.ts` de `ninja-skeleton`.

```ts
type Config = {
  databaseUrl: string;
  port: number;
  auth: AuthMode;
  // … host, serveUi, échéance du long-poll de ninja-skeleton
};

interface ConfigModule {
  /** lit aussi AUTH_PASSWORD, AUTH_TOKEN, AUTH_DISABLED, SESSION_DAYS ; ConfigError nomme chaque variable refusée, jamais une valeur */
  loadConfig(env: Record<string, string | undefined>): Config;
}
```

Client code, `server/src/main.ts` :

```ts
const config = loadConfig(process.env); // ConfigError : message sur stderr, exit 1
const app = buildServer({ store, pool, auth: config.auth, longPollTimeoutMs, uiDirectory });
```

## Technical Constraints

- Les contraintes de [api-deploy](../../api-deploy/api-deploy.design.md#technical-constraints) valent telles quelles : bash 3.2, base64 sans `-w0`, `buildx --platform linux/arm64 --provenance=false --sbom=false`, tags ECR immuables, limites de `get-command-invocation`, secrets passés par `-e VAR` sans valeur, `--restart unless-stopped` qui garde l'environnement du dernier `docker run`. Un changement de secret demande donc un redéploiement.
- Machine partagée avec `api` : port `7318`, slug `ninja`, conteneur `ninja`, verrou `/var/lock/robusta-ninja-deploy.lock`. Deux déploiements, `api` et `ninja`, ne s'attendent pas et ne touchent jamais les noms de l'autre. Slug et port libres : étape manuelle 1 de la story.
- Fastify 5 : un hook ajouté sur l'instance racine avant les routes s'applique à toutes, au gestionnaire 404 et aux fichiers statiques. `registerAuth` s'appelle directement sur la racine, jamais dans un `app.register` qui l'encapsulerait.
- `node:crypto` seulement, aucune dépendance nouvelle : `scryptSync` une fois au démarrage pour la clé de session, `createHmac('sha256')` pour la signature, `timingSafeEqual` sur des empreintes SHA-256 de longueur égale. Le cookie `ninja_session` se lit à la main dans l'en-tête `Cookie`, sans `@fastify/cookie`.
- TLS se termine au Caddy ; le serveur voit du HTTP et pose quand même `Secure`. Aucune adresse client n'est lue : ni `trustProxy`, ni `X-Forwarded-For`.
- Long-poll : le site déposé ne porte aucune directive de délai, `reverse_proxy` de Caddy n'en impose aucun par défaut ; les 25 s de `GET /api/actions` passent. Le remplacement du conteneur coupe la connexion : le client reçoit une erreur de transport ou un 502 de Caddy.
- La limite de tentatives vit en mémoire : un conteneur, un processus ; un redémarrage la remet à zéro.
- Production = `NODE_ENV=production`, posé par le `Dockerfile` de `ninja-skeleton`, qui décide déjà `serveUi` : l'image ne peut pas démarrer auth désactivée.
- Le conteneur écoute sur `HOST=0.0.0.0`, posé par le `Dockerfile` de [ninja-skeleton](../ninja-skeleton/ninja-skeleton.design.md) (variable `HOST`, `127.0.0.1` hors de l'image) ; `machine.sh` ne publie le port que sur `127.0.0.1:7318`.

## Requirements

Portable, `deploy.sh` :

- R-NINJADEPLOY-01 : `deploy.sh` est une copie adaptée de `apps/api/deploy/deploy.sh`, sans module partagé ; il n'accepte que l'argument `prod`, sinon exit 2 avant tout appel `aws`.
- R-NINJADEPLOY-02 : `env/prod.env` porte exactement les cinq clés du bloc ci-dessus, chacune validée par le motif strict d'`api` (`AUTH_SSM_PARAMETER` celui de `SSM_PARAMETER`) ; une clé absente ou inconnue, `CORS_ORIGINS` compris, donne exit 2.
- R-NINJADEPLOY-03 : contrôles et ordre d'`api` : arbre modifié, branche autre que `REQUIRED_BRANCH` ou `HEAD` détaché, session absente ou d'un autre compte que `869935097969` donnent exit 2 ; dépôt `robusta-build/ninja` absent, zéro ou plusieurs instances `running` au tag `MACHINE_TAG` donnent exit 1 ; tout cela avant le build.
- R-NINJADEPLOY-04 : tag `git rev-parse --short=12 HEAD` ; présent dans l'ECR, ni build ni push ; absent, build de `-f apps/ninja/Dockerfile` depuis `git archive HEAD` et push ; un push en échec alors que le tag est présent continue.
- R-NINJADEPLOY-05 : un seul `send-command`, payload des entrées du bloc `machine.sh` puis du script ; `deploy.sh` ne lit jamais un paramètre SSM ; suivi jusqu'au statut terminal, sortie de la machine sur stderr, stdout réduit au tag.

Machine, `machine.sh` :

- R-NINJADEPLOY-21 : verrou `flock` exclusif sur `/var/lock/robusta-ninja-deploy.lock` pour toute la durée ; outils `aws`, `docker`, `curl`, `jq`, `base64`, `flock`, `/usr/local/bin/robusta-proxy-site` vérifiés avant tout changement.
- R-NINJADEPLOY-22 : `SSM_PARAMETER` donne `DATABASE_URL` comme dans `api`. `AUTH_SSM_PARAMETER` est un JSON `{ "password", "token" }` ; un paramètre illisible, une clé absente ou vide, ou deux valeurs égales arrêtent par exit 1, `parameter: <nom du paramètre> …`, avant tout `docker rm` ou `docker run`. Sinon `AUTH_PASSWORD` et `AUTH_TOKEN` sont exportés.
- R-NINJADEPLOY-23 : conteneur `docker run -d --name ninja --restart unless-stopped -p 127.0.0.1:7318:8080 --log-opt max-size=10m --log-opt max-file=3 -e DATABASE_URL -e AUTH_PASSWORD -e AUTH_TOKEN -e PORT=8080 <image>`. Ni le nom `api`, ni le port `7317`, ni le slug `robusta-build` n'apparaissent dans le script.
- R-NINJADEPLOY-24 : prêt quand `GET http://127.0.0.1:7318/api/health` rend 200 dans `READY_TIMEOUT` ; un 503 ou aucune réponse fait attendre ; un conteneur arrêté est un échec immédiat. Échec : 50 dernières lignes de journaux sur stderr, `docker rm -f ninja`, relance de l'image précédente avec les mêmes paramètres, exit 1 ; sans image précédente, retrait et exit 1.
- R-NINJADEPLOY-25 : conteneur prêt, le fichier `<DOMAIN> {` / `reverse_proxy 127.0.0.1:7318` / `}` passe sur stdin de `robusta-proxy-site put ninja` ; code 3 réessayé 5 fois à `PROXY_RETRY_DELAY` ; 1 ou 2 : exit 1 avec la cause. Puis `Host: <DOMAIN>` sur `http://127.0.0.1:80/` doit rendre une redirection 3xx vers `https://`.
- R-NINJADEPLOY-26 : ni `DATABASE_URL`, ni un secret, ni la valeur d'un paramètre n'est écrit sur stdout, stderr ou en argument d'une commande ; jamais `set -x`.

Image et environnement :

- R-NINJADEPLOY-41 : `env/prod.env` : `MACHINE_TAG=robusta-machine`, `SSM_PARAMETER=/robusta-build/ninja-postgres`, `AUTH_SSM_PARAMETER=/robusta-build/ninja-auth`, `DOMAIN=ninja.robusta.build`, `REQUIRED_BRANCH=main`. L'enregistrement DNS de `ninja.robusta.build` est une étape manuelle de Nicolas, hors du dépôt.
- R-NINJADEPLOY-42 : l'image ne contient aucun fichier de `apps/ninja/deploy` et aucun secret : l'image finale de `ninja-skeleton` ne garde que `server/src`, `server/migrations` et `ui/dist`, et `Dockerfile.dockerignore` n'ajoute pas `deploy` ; `NODE_ENV=production` et `HOST=0.0.0.0` restent dans le `Dockerfile`.

Configuration du serveur :

- R-NINJADEPLOY-61 : `loadConfig` lit `AUTH_PASSWORD`, `AUTH_TOKEN`, `AUTH_DISABLED` et `SESSION_DAYS` (défaut 7, entier de 1 à 30).
- R-NINJADEPLOY-62 : l'auth est active sauf avec `AUTH_DISABLED=true` exactement ; toute autre valeur non vide est refusée. Active, les deux secrets sont obligatoires, d'au moins 16 caractères, et différents.
- R-NINJADEPLOY-63 : avec `NODE_ENV=production`, `AUTH_DISABLED` présent est refusé, quelle que soit sa valeur.
- R-NINJADEPLOY-64 : `ConfigError` nomme en un seul message toutes les variables en cause, jamais une valeur ; `main.ts` l'écrit sur stderr et sort 1 avant toute connexion à la base.
- R-NINJADEPLOY-65 : `scripts/dev.mjs` passe `AUTH_DISABLED=true` au serveur, sauf si l'environnement le pose déjà ; les specs existantes du serveur construisent `buildServer` avec `auth: 'disabled'` ou des secrets de test.

Filtre :

- R-NINJADEPLOY-81 : `registerAuth` est le premier appel de `buildServer` ; son hook `onRequest` racine refuse avant la lecture du corps et avant tout accès à la base, y compris pour une route `/api/*` inconnue, qui rend 401 et non 404.
- R-NINJADEPLOY-82 : `GET /api/health` n'est jamais filtrée ; `GET /login` et `POST /api/login` se passent d'identifiant.
- R-NINJADEPLOY-83 : un en-tête `Authorization` présent décide seul : `Bearer <AUTH_TOKEN>` exact, comparé en temps constant, vaut `api-token` sur `/api/*` hors `/api/login` ; partout ailleurs, et avec une autre valeur, 401, sans repli sur le cookie.
- R-NINJADEPLOY-84 : sans `Authorization`, un cookie `ninja_session` valide vaut `session` sur toute route ; absent, expiré ou mal signé, 401, en JSON sous `/api`, avec la page de connexion en corps ailleurs.
- R-NINJADEPLOY-85 : `request.credential` est posé avant tout handler ; auth désactivée, il vaut `session`.

Session et connexion :

- R-NINJADEPLOY-101 : valeur du cookie `<expiresAt en secondes epoch>.<HMAC-SHA256 en base64url de expiresAt>`, clé `scrypt(AUTH_PASSWORD, 'ninja-session-v1', 32 octets)` calculée au démarrage ; aucune session stockée côté serveur. Un autre mot de passe donne une autre clé : tout cookie antérieur est refusé.
- R-NINJADEPLOY-102 : un cookie est valide si sa signature correspond, comparée en temps constant, et si `expiresAt` est dans le futur.
- R-NINJADEPLOY-103 : `POST /api/login` compare le mot de passe en temps constant ; juste, 200 et le cookie aux attributs du bloc HTTP ; faux, 401.
- R-NINJADEPLOY-104 : limite globale : 10 mots de passe faux dans une fenêtre glissante de 15 minutes ouvrent 15 minutes de 429 avec `Retry-After`, pendant lesquelles aucun mot de passe n'est vérifié ni compté. Le compteur est unique, sans adresse client : un blocage n'atteint ni une session ouverte ni le jeton de Claude Code. Un 400 ne compte pas.
- R-NINJADEPLOY-105 : la page de connexion est un HTML du serveur, CSS et script en ligne, sans asset de l'UI, `Cache-Control: no-store` ; le script poste `{ password }` en JSON, puis recharge la page courante, ou va sur `/` depuis `/login`.
- R-NINJADEPLOY-106 : aucun journal ne contient l'en-tête `Cookie`, l'en-tête `Authorization` ni le corps de `/api/login` ; le journal par requête de Fastify reste coupé, comme dans `api`.

Origine des actions, UI et boucle de Claude Code :

- R-NINJADEPLOY-121 : `Action` et `NewAction` gagnent `origin: Credential`, posé par la route depuis `request.credential` et jamais lu du corps ; migration `server/migrations/0003_action_origin.sql` : colonne `origin text NOT NULL DEFAULT 'session'` de la table `action`, avec un `CHECK` sur les deux valeurs. Le tag précédent insère toujours sans la nommer.
- R-NINJADEPLOY-122 : les migrations de Ninja restent additives (ni `DROP`, ni renommage, ni `NOT NULL` sans défaut) ; `migrate`, copie de celui d'`api`, ignore une migration appliquée qu'il ne connaît pas.
- R-NINJADEPLOY-123 : dans le package `ui`, tout appel `/api` qui reçoit 401 recharge la page courante, qui rend alors la page de connexion ; aucun code de l'UI ne lit le cookie.
- R-NINJADEPLOY-124 : la boucle de long-poll de Claude Code, dans le README, envoie `Authorization: Bearer $NINJA_API_TOKEN`, lu dans l'environnement de la session et jamais écrit dans le dépôt ; une erreur de transport ou une réponse 5xx relance après 2 s avec le même `after` ; un 401 arrête la boucle en le disant.

Tests :

- R-NINJADEPLOY-141 : `deploy.spec.ts`, `machine.spec.ts` et `test-support.ts` sont copiés dans `apps/ninja/deploy` avec les doublures d'`api` ; `deploy/tsconfig.json` comme `server` et `ui`, `check:types` ajoute `tsc -p deploy`, `apps/ninja/vitest.config.ts` inclut `deploy/**/*.spec.ts`. Les specs vérifient aussi que ni le payload décodé ni les arguments de `docker run` ne contiennent une valeur de secret, ni `robusta-build`, ni `7317`. Aucun spec n'appelle le vrai `aws`.
- R-NINJADEPLOY-142 : les tests du filtre passent par `inject` sur `buildServer`, une famille de routes (`/api/health`, `/api/*`, `/api/login`, `/login`, UI) par type d'identifiant (aucun, faux, session, session expirée, Bearer) ; un espion sur le pool prouve qu'aucune requête SQL ne part sur un 401.

## Acceptance Criteria

- AC-NINJADEPLOY-1 : Given une session AWS SSO ouverte, le dépôt propre sur `main` et un environnement `prod` décrit par son fichier, When Nicolas lance la commande de déploiement, Then l'image du commit, taguée de son sha court, est dans l'ECR de Ninja, la machine la tire et remplace le conteneur `ninja`, les migrations sont appliquées, le site est déposé auprès du proxy sous le slug `ninja` sans toucher à celui de `api`, et la commande affiche le tag déployé
- AC-NINJADEPLOY-2 : Given le serveur en production, When une requête arrive sans identifiant valide sur n'importe quelle route, y compris le long-poll `GET /api/actions` et l'UI servie, Then elle reçoit 401 et rien n'est lu ni écrit ; seules `GET /api/health` et la page de connexion répondent sans identifiant
- AC-NINJADEPLOY-3 : Given le jeton d'API de Claude Code, When il l'envoie en `Authorization: Bearer`, Then les routes `/api/*` répondent, mais `/`, les assets de l'UI et la connexion répondent 401 : il n'ouvre aucune session de Nicolas ; une action qu'il poste est enregistrée comme venant de l'API, jamais de la session de Nicolas
- AC-NINJADEPLOY-4 : Given Nicolas, When il saisit le mot de passe du serveur sur la page de connexion, Then un cookie de session `HttpOnly` est posé, l'UI se charge et ses actions passent ; une session expirée ou un mot de passe erroné ramène à la connexion, et au-delà d'une limite de tentatives erronées le serveur répond 429 et ignore les suivantes un temps, quel que soit le mot de passe
- AC-NINJADEPLOY-5 : Given les secrets d'auth, When le serveur démarre en production sans l'un d'eux, ou avec le même mot de passe et jeton, ou avec le réglage de développement qui désactive l'auth, Then il refuse de démarrer en nommant la ou les variables en cause, jamais leur valeur ; les secrets n'apparaissent ni dans l'image, ni dans un paramètre de `send-command`, ni dans la sortie ; en développement local, l'auth se désactive par ce réglage explicite et nommé
- AC-NINJADEPLOY-6 : Given un déploiement, When une condition manque, Then un environnement inconnu, un arbre modifié, `prod` hors de `main`, une session SSO expirée, un dépôt ECR absent, une machine introuvable et un secret SSM absent ou vide arrêtent la commande avec leur cause, avant que le conteneur en place soit touché ; un conteneur qui ne démarre pas fait relancer le tag précédent et afficher les journaux du tag en échec
- AC-NINJADEPLOY-7 : Given les cas limites, When on les rejoue, Then un tag déjà dans l'ECR est redéployé sans build ; un long-poll ouvert pendant le remplacement du conteneur, ou coupé par le délai de Caddy, se termine en erreur et Claude Code le relance avec son dernier `after`, sans action perdue ni rejouée ; un retour au tag précédent tourne sur un schéma en avance d'une migration additive ; un cookie émis avant un changement de mot de passe est refusé après le redéploiement et Nicolas se reconnecte

Cas limites à tester :

- Premier déploiement, aucun conteneur `ninja`, démarrage en échec : aucune relance, conteneur retiré, exit 1 avec ses journaux.
- Paramètre d'auth où mot de passe et jeton sont égaux : `machine.sh` s'arrête avant `docker rm`.
- Un conteneur `api` en marche : un déploiement de Ninja ne l'arrête pas et ne dépose pas le slug `robusta-build`.
- Bearer valide sur `/`, `/login`, `/api/login` et un asset : 401 ; sur `POST /api/actions` : 201, `origin: 'api-token'`.
- Bearer faux et cookie valide sur `/api/actions` : 401.
- Corps de `POST /api/actions` qui fournit `origin: 'api-token'` sous session : enregistré `session`.
- Route `/api/*` inconnue sans identifiant : 401, pas 404.
- Dixième mot de passe faux, puis le bon : 429 ; 15 minutes plus tard, le bon donne 200.
- Cookie signé sous l'ancien mot de passe, serveur relancé avec un nouveau : 401, page de connexion.
- Tag précédent relancé sur la colonne `origin` déjà ajoutée : il dépose une action, enregistrée `session`.
- Démarrage avec `NODE_ENV=production` et `AUTH_DISABLED=true` : refus nommant `AUTH_DISABLED`.

Preuve manuelle de Nicolas, après ses étapes de la story : les cinq points de « Étapes manuelles de Nicolas », le long-poll à travers Caddy compris.

## Dependencies

- Depends on : `ninja-skeleton` (`buildServer`, `loadConfig`, `server/src/main.ts`, `createPostgresActionStore`, `server/migrations` et `migrate`, `scripts/dev.mjs`, `Dockerfile`, `Dockerfile.dockerignore`, `vitest.config.ts`), noms lus dans son design DRAFT ; s'il les renomme, ses noms gagnent et les contrats ci-dessus restent.
- Depends on : `action-loop-spike`, pour le README qui porte la boucle de Claude Code (R-NINJADEPLOY-124).
- Dep 2 de la story (ECR, paramètres SSM, base, DNS) : bloque la preuve, pas le code ni les specs.
