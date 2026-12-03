---
lastUpdate: '2026-12-04'
feature: ninja-deploy
infix: NINJADEPLOY
status: SUBMITTED
statusDate: '2026-12-04'
commit: '1ac9d25'
dependsOn: ninja-skeleton
reintegration: '2026-12-03'
---

# Story : Déployer Ninja sur l'infra Robusta, derrière une authentification

## Story

En tant que Nicolas, seul utilisateur de Ninja, je veux lancer une commande qui déploie `apps/ninja` sur l'infra Robusta, et que seuls moi et le jeton de Claude Code puissions appeler le serveur, afin d'utiliser Ninja hors de mon portable sans exposer mes comptes de forums et de Reddit.

## Contexte & objectif

`apps/ninja/deploy` copie le chemin de `apps/api/deploy` (build, ECR, `aws ssm send-command`, `robusta-proxy-site` derrière Caddy) pour l'image unique de Ninja, sur la machine `robusta-machine`, un seul environnement `prod`. Le serveur n'a plus de route ouverte hors `GET /api/health` et la page de connexion : mot de passe et cookie de session pour Nicolas, jeton Bearer distinct pour Claude Code. Le code et les specs sont livrés ; le déploiement réel et sa preuve restent des étapes manuelles de Nicolas.

## Étapes manuelles de Nicolas

- Vérifier dans le dépôt d'infra que le slug `ninja` et le port 7318 sont libres, avant le premier déploiement
- Créer la base et l'utilisateur de Ninja sur le Postgres partagé, puis le paramètre SSM `/robusta-build/ninja-postgres`
- Créer le dépôt ECR `robusta-build/ninja`, le `SecureString` SSM `/robusta-build/ninja-auth` (mot de passe, jeton, de valeurs différentes) et l'enregistrement DNS de `ninja.robusta.build` (infra et Hover, comme les Dep 1 à 3 de `api-deploy`)
- Lancer `apps/ninja/deploy/deploy.sh prod` depuis `main`, session SSO ouverte
- Faire la preuve : appel sans identifiant refusé, connexion de Nicolas, appel de Claude Code avec son jeton, long-poll de bout en bout à travers Caddy

## Livré

Les 687 tests passent ; les scripts de déploiement ne sont testés que sur des doublures. Aucun `deploy.sh`, `aws`, push d'image ni appel SSM réel n'a été lancé.

### Requirements

- R-NINJADEPLOY-01 : `deploy.sh` est une copie adaptée de `apps/api/deploy/deploy.sh`, sans module partagé ; il n'accepte que l'argument `prod`, sinon exit 2 avant tout appel `aws`.
- R-NINJADEPLOY-02 : `env/prod.env` porte exactement les cinq clés du bloc ci-dessus, chacune validée par le motif strict d'`api` (`AUTH_SSM_PARAMETER` celui de `SSM_PARAMETER`) ; une clé absente ou inconnue, `CORS_ORIGINS` compris, donne exit 2.
- R-NINJADEPLOY-03 : contrôles et ordre d'`api` : arbre modifié, branche autre que `REQUIRED_BRANCH` ou `HEAD` détaché, session absente ou d'un autre compte que `869935097969` donnent exit 2 ; dépôt `robusta-build/ninja` absent, zéro ou plusieurs instances `running` au tag `MACHINE_TAG` donnent exit 1 ; tout cela avant le build.
- R-NINJADEPLOY-04 : tag `git rev-parse --short=12 HEAD` ; présent dans l'ECR, ni build ni push ; absent, build de `-f apps/ninja/Dockerfile` depuis `git archive HEAD` et push ; un push en échec alors que le tag est présent continue.
- R-NINJADEPLOY-05 : un seul `send-command`, payload des entrées du bloc `machine.sh` puis du script ; `deploy.sh` ne lit jamais un paramètre SSM ; suivi jusqu'au statut terminal, sortie de la machine sur stderr, stdout réduit au tag.
- R-NINJADEPLOY-21 : verrou `flock` exclusif sur `/var/lock/robusta-ninja-deploy.lock` pour toute la durée ; outils `aws`, `docker`, `curl`, `jq`, `base64`, `flock`, `/usr/local/bin/robusta-proxy-site` vérifiés avant tout changement.
- R-NINJADEPLOY-22 : `SSM_PARAMETER` donne `DATABASE_URL` comme dans `api`. `AUTH_SSM_PARAMETER` est un JSON `{ "password", "token" }` ; un paramètre illisible, une clé absente ou vide, ou deux valeurs égales arrêtent par exit 1, `parameter: <nom du paramètre> …`, avant tout `docker rm` ou `docker run`. Sinon `AUTH_PASSWORD` et `AUTH_TOKEN` sont exportés.
- R-NINJADEPLOY-23 : conteneur `docker run -d --name ninja --restart unless-stopped -p 127.0.0.1:7318:8080 --log-opt max-size=10m --log-opt max-file=3 -e DATABASE_URL -e AUTH_PASSWORD -e AUTH_TOKEN -e PORT=8080 <image>`. Ni le nom `api`, ni le port `7317`, ni le slug `robusta-build` n'apparaissent dans le script.
- R-NINJADEPLOY-24 : prêt quand `GET http://127.0.0.1:7318/api/health` rend 200 dans `READY_TIMEOUT` ; un 503 ou aucune réponse fait attendre ; un conteneur arrêté est un échec immédiat. Échec : 50 dernières lignes de journaux sur stderr, `docker rm -f ninja`, relance de l'image précédente avec les mêmes paramètres, exit 1 ; sans image précédente, retrait et exit 1.
- R-NINJADEPLOY-25 : conteneur prêt, le fichier `<DOMAIN> {` / `reverse_proxy 127.0.0.1:7318` / `}` passe sur stdin de `robusta-proxy-site put ninja` ; code 3 réessayé 5 fois à `PROXY_RETRY_DELAY` ; 1 ou 2 : exit 1 avec la cause. Puis `Host: <DOMAIN>` sur `http://127.0.0.1:80/` doit rendre une redirection 3xx vers `https://`.
- R-NINJADEPLOY-26 : ni `DATABASE_URL`, ni un secret, ni la valeur d'un paramètre n'est écrit sur stdout, stderr ou en argument d'une commande ; jamais `set -x`.
- R-NINJADEPLOY-41 : `env/prod.env` : `MACHINE_TAG=robusta-machine`, `SSM_PARAMETER=/robusta-build/ninja-postgres`, `AUTH_SSM_PARAMETER=/robusta-build/ninja-auth`, `DOMAIN=ninja.robusta.build`, `REQUIRED_BRANCH=main`. L'enregistrement DNS de `ninja.robusta.build` est une étape manuelle de Nicolas, hors du dépôt.
- R-NINJADEPLOY-42 : l'image ne contient aucun fichier de `apps/ninja/deploy` et aucun secret : l'image finale de `ninja-skeleton` ne garde que `server/src`, `server/migrations` et `ui/dist`, et `Dockerfile.dockerignore` n'ajoute pas `deploy` ; `NODE_ENV=production` et `HOST=0.0.0.0` restent dans le `Dockerfile`.
- R-NINJADEPLOY-61 : `loadConfig` lit `AUTH_PASSWORD`, `AUTH_TOKEN`, `AUTH_DISABLED` et `SESSION_DAYS` (défaut 7, entier de 1 à 30).
- R-NINJADEPLOY-62 : l'auth est active sauf avec `AUTH_DISABLED=true` exactement ; toute autre valeur non vide est refusée. Active, les deux secrets sont obligatoires, d'au moins 16 caractères, et différents.
- R-NINJADEPLOY-63 : avec `NODE_ENV=production`, `AUTH_DISABLED` présent est refusé, quelle que soit sa valeur.
- R-NINJADEPLOY-64 : `ConfigError` nomme en un seul message toutes les variables en cause, jamais une valeur ; `main.ts` l'écrit sur stderr et sort 1 avant toute connexion à la base.
- R-NINJADEPLOY-65 : `scripts/dev.mjs` passe `AUTH_DISABLED=true` au serveur, sauf si l'environnement le pose déjà ; les specs existantes du serveur construisent `buildServer` avec `auth: 'disabled'` ou des secrets de test.
- R-NINJADEPLOY-81 : `registerAuth` est le premier appel de `buildServer` ; son hook `onRequest` racine refuse avant la lecture du corps et avant tout accès à la base, y compris pour une route `/api/*` inconnue, qui rend 401 et non 404.
- R-NINJADEPLOY-82 : `GET /api/health` n'est jamais filtrée ; `GET /login` et `POST /api/login` se passent d'identifiant.
- R-NINJADEPLOY-83 : un en-tête `Authorization` présent décide seul : `Bearer <AUTH_TOKEN>` exact, comparé en temps constant, vaut `api-token` sur `/api/*` hors `/api/login` ; partout ailleurs, et avec une autre valeur, 401, sans repli sur le cookie.
- R-NINJADEPLOY-84 : sans `Authorization`, un cookie `ninja_session` valide vaut `session` sur toute route ; absent, expiré ou mal signé, 401, en JSON sous `/api`, avec la page de connexion en corps ailleurs.
- R-NINJADEPLOY-85 : `request.credential` est posé avant tout handler ; auth désactivée, il vaut `session`.
- R-NINJADEPLOY-101 : valeur du cookie `<expiresAt en secondes epoch>.<HMAC-SHA256 en base64url de expiresAt>`, clé `scrypt(AUTH_PASSWORD, 'ninja-session-v1', 32 octets)` calculée au démarrage ; aucune session stockée côté serveur. Un autre mot de passe donne une autre clé : tout cookie antérieur est refusé.
- R-NINJADEPLOY-102 : un cookie est valide si sa signature correspond, comparée en temps constant, et si `expiresAt` est dans le futur.
- R-NINJADEPLOY-103 : `POST /api/login` compare le mot de passe en temps constant ; juste, 200 et le cookie aux attributs du bloc HTTP ; faux, 401.
- R-NINJADEPLOY-104 : limite globale : 10 mots de passe faux dans une fenêtre glissante de 15 minutes ouvrent 15 minutes de 429 avec `Retry-After`, pendant lesquelles aucun mot de passe n'est vérifié ni compté. Le compteur est unique, sans adresse client : un blocage n'atteint ni une session ouverte ni le jeton de Claude Code. Un 400 ne compte pas.
- R-NINJADEPLOY-105 : la page de connexion est un HTML du serveur, CSS et script en ligne, sans asset de l'UI, `Cache-Control: no-store` ; le script poste `{ password }` en JSON, puis recharge la page courante, ou va sur `/` depuis `/login`.
- R-NINJADEPLOY-106 : aucun journal ne contient l'en-tête `Cookie`, l'en-tête `Authorization` ni le corps de `/api/login` ; le journal par requête de Fastify reste coupé, comme dans `api`.
- R-NINJADEPLOY-121 : `Action` et `NewAction` gagnent `origin: Credential`, posé par la route depuis `request.credential` et jamais lu du corps ; migration `server/migrations/0003_action_origin.sql` : colonne `origin text NOT NULL DEFAULT 'session'` de la table `action`, avec un `CHECK` sur les deux valeurs. Le tag précédent insère toujours sans la nommer.
- R-NINJADEPLOY-122 : les migrations de Ninja restent additives (ni `DROP`, ni renommage, ni `NOT NULL` sans défaut) ; `migrate`, copie de celui d'`api`, ignore une migration appliquée qu'il ne connaît pas.
- R-NINJADEPLOY-123 : dans le package `ui`, tout appel `/api` qui reçoit 401 recharge la page courante, qui rend alors la page de connexion ; aucun code de l'UI ne lit le cookie.
- R-NINJADEPLOY-124 : la boucle de long-poll de Claude Code, dans le README, envoie `Authorization: Bearer $NINJA_API_TOKEN`, lu dans l'environnement de la session et jamais écrit dans le dépôt ; une erreur de transport ou une réponse 5xx relance après 2 s avec le même `after` ; un 401 arrête la boucle en le disant.
- R-NINJADEPLOY-141 : `deploy.spec.ts`, `machine.spec.ts` et `test-support.ts` sont copiés dans `apps/ninja/deploy` avec les doublures d'`api` ; `deploy/tsconfig.json` comme `server` et `ui`, `check:types` ajoute `tsc -p deploy`, `apps/ninja/vitest.config.ts` inclut `deploy/**/*.spec.ts`. Les specs vérifient aussi que ni le payload décodé ni les arguments de `docker run` ne contiennent une valeur de secret, ni `robusta-build`, ni `7317`. Aucun spec n'appelle le vrai `aws`.
- R-NINJADEPLOY-142 : les tests du filtre passent par `inject` sur `buildServer`, une famille de routes (`/api/health`, `/api/*`, `/api/login`, `/login`, UI) par type d'identifiant (aucun, faux, session, session expirée, Bearer) ; un espion sur le pool prouve qu'aucune requête SQL ne part sur un 401.

### Acceptance Criteria

- AC-NINJADEPLOY-1 : Given une session AWS SSO ouverte, le dépôt propre sur `main` et un environnement `prod` décrit par son fichier, When Nicolas lance la commande de déploiement, Then l'image du commit, taguée de son sha court, est dans l'ECR de Ninja, la machine la tire et remplace le conteneur `ninja`, les migrations sont appliquées, le site est déposé auprès du proxy sous le slug `ninja` sans toucher à celui de `api`, et la commande affiche le tag déployé
- AC-NINJADEPLOY-2 : Given le serveur en production, When une requête arrive sans identifiant valide sur n'importe quelle route, y compris le long-poll `GET /api/actions` et l'UI servie, Then elle reçoit 401 et rien n'est lu ni écrit ; seules `GET /api/health` et la page de connexion répondent sans identifiant
- AC-NINJADEPLOY-3 : Given le jeton d'API de Claude Code, When il l'envoie en `Authorization: Bearer`, Then les routes `/api/*` répondent, mais `/`, les assets de l'UI et la connexion répondent 401 : il n'ouvre aucune session de Nicolas ; une action qu'il poste est enregistrée comme venant de l'API, jamais de la session de Nicolas
- AC-NINJADEPLOY-4 : Given Nicolas, When il saisit le mot de passe du serveur sur la page de connexion, Then un cookie de session `HttpOnly` est posé, l'UI se charge et ses actions passent ; une session expirée ou un mot de passe erroné ramène à la connexion, et au-delà d'une limite de tentatives erronées le serveur répond 429 et ignore les suivantes un temps, quel que soit le mot de passe
- AC-NINJADEPLOY-5 : Given les secrets d'auth, When le serveur démarre en production sans l'un d'eux, ou avec le même mot de passe et jeton, ou avec le réglage de développement qui désactive l'auth, Then il refuse de démarrer en nommant la ou les variables en cause, jamais leur valeur ; les secrets n'apparaissent ni dans l'image, ni dans un paramètre de `send-command`, ni dans la sortie ; en développement local, l'auth se désactive par ce réglage explicite et nommé
- AC-NINJADEPLOY-6 : Given un déploiement, When une condition manque, Then un environnement inconnu, un arbre modifié, `prod` hors de `main`, une session SSO expirée, un dépôt ECR absent, une machine introuvable et un secret SSM absent ou vide arrêtent la commande avec leur cause, avant que le conteneur en place soit touché ; un conteneur qui ne démarre pas fait relancer le tag précédent et afficher les journaux du tag en échec
- AC-NINJADEPLOY-7 : Given les cas limites, When on les rejoue, Then un tag déjà dans l'ECR est redéployé sans build ; un long-poll ouvert pendant le remplacement du conteneur, ou coupé par le délai de Caddy, se termine en erreur et Claude Code le relance avec son dernier `after`, sans action perdue ni rejouée ; un retour au tag précédent tourne sur un schéma en avance d'une migration additive ; un cookie émis avant un changement de mot de passe est refusé après le redéploiement et Nicolas se reconnecte

## Boundaries

```
  maintainer, laptop ──(CLI)──→ package deploy of app ninja
                                [new: deploy.sh prod]
  Nicolas, browser ──(HTTP, session)──→ package server of app ninja
  Claude Code ──(HTTP, Bearer token)──→ package server of app ninja
                                [changed: every route requires auth]
```

### CLI API of package `deploy` in app `ninja` — new

Même contrat que `apps/api/deploy/deploy.sh` : `deploy.sh prod`, mêmes codes de sortie (0 déployé, 1 étape échouée, 2 usage), stdout le tag déployé.

```
apps/ninja/deploy/deploy.sh prod
env      AWS_PROFILE, region eu-west-3
stdout   the deployed tag
exit 0   deployed
exit 1   a step failed: ECR, machine, build, push, send-command
exit 2   usage: environment, environment file, modified tree, branch, SSO
```

Différences avec `api`, nommées dans `env/prod.env` et les scripts : dépôt `robusta-build/ninja`, conteneur `ninja`, verrou propre, slug proxy `ninja` sur `127.0.0.1:7318:8080`, `Dockerfile` de `apps/ninja`, paramètre SSM de la base `/robusta-build/ninja-postgres`, paramètre SSM des secrets `/robusta-build/ninja-auth`, pas de `CORS_ORIGINS` (une seule origine).

### HTTP API of package `server` in app `ninja` — changed

Client code : package `ui` (navigateur, cookie), Claude Code (Bearer).

```
POST /api/login        body { password }   200 + Set-Cookie | 401 | 429
GET  /login            the login page, own small page, no UI assets
GET  /api/health       unauthenticated, 200 | 503 on the database
every other route      401 without session cookie or Bearer token
Authorization: Bearer  accepted on /api/* only
```

Config lue au démarrage : `DATABASE_URL`, `AUTH_PASSWORD` et `AUTH_TOKEN` (obligatoires en production, distincts), `AUTH_DISABLED` (développement, refusé en production), `SESSION_DAYS`, `PORT`. Chaque action porte `origin` (`session` ou `api-token`), posé par le serveur.

## Décisions

- 2026-12-04 — R-NINJADEPLOY-141 (aucun `robusta-build` dans le payload) s'entend du slug proxy et du conteneur : la référence d'image `robusta-build/ninja` en est la seule occurrence. Pourquoi : le dépôt ECR porte ce nom ; les specs assertent l'absence du slug `robusta-build`, du port 7317 et du conteneur `api` dans `machine.sh`.

## Documentation updates

- changed la section Déploiement (commande, session SSO, secrets, environnement, étapes manuelles de Nicolas), les variables d'auth, l'authentification, l'image, les routes et la boucle de Claude Code (Bearer) in `apps/ninja/README.md`
- change `apps/ninja/ninja.archi.md` — why: package `deploy`, auth du serveur, page de connexion, route `/api/health`, flux Claude Code et Nicolas ; le fichier n'existe pas, docman n'écrit pas d'archi, reste dû
- change `root.archi.md` — why: ligne de `apps/ninja` (absente) ; archi, reste dû
- changed la livraison, les étapes manuelles et les Boundaries de l'auth in `features/ninja-epic/ninja.epic.md` (la Décision d'auth y figurait déjà)

## Dependencies

- Dep 1: `ninja-skeleton` SUBMITTED (Dockerfile, packages `ui` et `server`, route `/api/health`), levée
- Dep 2: dépôt ECR, paramètres SSM, base de Ninja, secrets et DNS, posés à la main par Nicolas ; bloquent la preuve du déploiement, pas le code
