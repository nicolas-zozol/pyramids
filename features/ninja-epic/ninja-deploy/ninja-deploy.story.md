---
lastUpdate: '2026-12-03'
feature: ninja-deploy
infix: NINJADEPLOY
status: ACTIVE
dependsOn: ninja-skeleton
reintegration: '2026-12-03'
---

# Story : Déployer Ninja sur l'infra Robusta, derrière une authentification

## Story

En tant que Nicolas, seul utilisateur de Ninja, je veux lancer une commande qui déploie `apps/ninja` sur l'infra Robusta, et que seuls moi et le jeton de Claude Code puissions appeler le serveur, afin d'utiliser Ninja hors de mon portable sans exposer mes comptes de forums et de Reddit.

## Contexte & objectif

`apps/api` se déploie par `deploy/deploy.sh` (build, ECR, `aws ssm send-command`, `robusta-proxy-site` derrière Caddy) : Ninja réutilise ce chemin par copie adaptée, sans module partagé, pour son image unique (`ninja-skeleton`). `apps/api` n'a aucune auth, cette partie est nouvelle : Ninja pilote des comptes réels, et son serveur ne doit répondre qu'à Nicolas et à Claude Code.

Décisions :

- Un seul environnement, `prod`, sur la machine `robusta-machine` de `api` ; pas de recette, l'usage local (`yarn dev:ninja`) en tient lieu.
- Nicolas s'authentifie par un mot de passe unique, échangé contre un cookie de session `HttpOnly`, `Secure`, `SameSite=Strict`, valable 7 jours (réglage), signé par une clé dérivée du mot de passe : changer le mot de passe invalide toute session. Le jeton de Claude Code est un second secret, distinct, en `Authorization: Bearer`.
- Les deux secrets vivent dans un `SecureString` SSM `/robusta-build/ninja-auth`, lu par `machine.sh` sur la machine et passé au conteneur par `-e`, comme `DATABASE_URL` pour `api` ; ils se changent par un redéploiement.
- Ninja a sa base et son utilisateur sur le Postgres partagé, lus dans le paramètre SSM `/robusta-build/ninja-postgres`, de la forme de `/robusta-build/postgres`. Aucune table partagée avec `api`.
- Le site de Ninja est déposé auprès du proxy sous son slug `ninja`, sur `127.0.0.1:7318:8080` ; `machine.sh` ne dépose jamais le slug `robusta-build` de `api` (port 7317).
- La route sans identifiant est `GET /api/health` de `ninja-skeleton` (200, ou 503 sur la base) : `machine.sh` attend sur elle, `/` répondant désormais 401. La page de connexion est une petite page du serveur, CSS en ligne ; la SPA et ses assets ne sont servis qu'après authentification.
- Les migrations restent additives : un retour au tag précédent tourne sur un schéma en avance d'une étape.

Le code de la story (scripts, auth, documentation) est écrit par les agents. Le déploiement réel et sa preuve sont des étapes manuelles de Nicolas, nommées à part ci-dessous : aucun run d'agent ne lance `deploy.sh`, n'écrit dans AWS ni n'applique Terraform.

## Étapes manuelles de Nicolas

- Vérifier dans le dépôt d'infra que le slug `ninja` et le port 7318 sont libres, avant le premier déploiement
- Créer la base et l'utilisateur de Ninja sur le Postgres partagé, puis le paramètre SSM `/robusta-build/ninja-postgres`
- Créer le dépôt ECR `robusta-build/ninja`, le `SecureString` SSM `/robusta-build/ninja-auth` (mot de passe, jeton, de valeurs différentes) et l'enregistrement DNS (infra et Hover, comme les Dep 1 à 3 de `api-deploy`)
- Lancer `apps/ninja/deploy/deploy.sh prod` depuis `main`, session SSO ouverte
- Faire la preuve : appel sans identifiant refusé, connexion de Nicolas, appel de Claude Code avec son jeton, long-poll de bout en bout à travers Caddy

## Acceptance Criteria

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

Config lue au démarrage : `DATABASE_URL`, le mot de passe et le jeton (obligatoires en production, distincts), le réglage de développement qui désactive l'auth (nom fixé par designman, refusé en production), la durée de session, `PORT`.

## Documentation updates

- create `README.md` section Deploy in `apps/ninja/README.md` — why: commande, session SSO, secrets d'auth, base et slug, étapes manuelles
- change `apps/ninja/ninja.archi.md` — why: package `deploy`, auth du serveur, page de connexion, route `/api/health`, flux Claude Code et Nicolas
- change `root.archi.md` — why: ligne de `apps/ninja`
- change `features/ninja-epic/ninja.epic.md` — why: la Décision d'auth : mot de passe unique et cookie de session, jeton Bearer distinct pour Claude Code

## Dependencies

- Dep 1: `ninja-skeleton` SUBMITTED (Dockerfile, packages `ui` et `server`, route `/api/health`)
- Dep 2: dépôt ECR, paramètres SSM, base de Ninja, secrets et DNS, posés à la main par Nicolas ; bloquent la preuve du déploiement, pas le code
