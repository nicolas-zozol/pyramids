---
lastUpdate: '2026-11-30'
feature: api-deploy
infix: APIDEPLOY
status: ACTIVE
statusDate: '2026-11-30'
reintegration: '2026-11-30'
---

# Story : Déployer l'app api sur la machine d'un environnement, depuis le portable

## Story

En tant que mainteneur de Robusta Build, je veux une seule commande, lancée depuis mon portable, qui construit l'image de l'app `api` et la lance sur la machine d'un environnement, afin que la recette serve l'API que le site appelle. En tant que Robusta Build, je veux que cette même commande serve la production, afin de ne maintenir qu'un déploiement.

## Contexte & objectif

L'app `api` a un `Dockerfile` et rien pour la lancer : joinlist avait confié la construction et le lancement au dépôt d'infrastructure (D3, Dep 4). Cette story reprend ce choix : le déploiement d'une application reste dans le dépôt du projet, le dépôt d'infrastructure ne fournit que les noms et les machines. Elle remplace D3 de joinlist et sa Dep 4.

Cible : l'image, poussée dans l'ECR `robusta-build/api` (compte 869935097969, `eu-west-3`, tags immuables, `linux/arm64`), tirée et lancée sur la machine de l'environnement par `aws ssm send-command`, derrière le Caddy partagé. La recette est déployée dans cette story ; rien n'est déployé en production, mais la commande sert les deux environnements.

Les paramètres de l'app ne changent pas : `DATABASE_URL`, `CORS_ORIGINS` (origines exactes, sans joker), `PORT` ; le conteneur écoute sur 8080, publié sur `127.0.0.1:7317`, les migrations sont appliquées au démarrage.

## Acceptance Criteria

- AC-APIDEPLOY-1 : Given une session AWS SSO ouverte sur le profil `869935097969_AdministratorAccess` et le dépôt propre, When le mainteneur lance la commande de déploiement avec `recette`, Then l'image `linux/arm64` du commit, taguée de son sha court, est dans l'ECR, la machine `robusta-recette-machine` la tire et lance le conteneur `api`, les migrations sont appliquées, le conteneur répond sur `127.0.0.1:7317`, et la commande affiche le tag déployé ; avec `prod` elle vise `robusta-machine` et le paramètre `/robusta-build/postgres`, avec un environnement inconnu elle s'arrête avant tout appel AWS
- AC-APIDEPLOY-2 : Given les paramètres SSM `{host, port, db, user, password}` de l'environnement, When le conteneur démarre, Then `DATABASE_URL` est construite sur la machine par le rôle de la machine, et le mot de passe n'apparaît ni dans l'image, ni dans un paramètre de `send-command`, ni dans la sortie de la commande ; le script de la machine ne trace jamais ses commandes, et l'environnement du conteneur reste hors périmètre
- AC-APIDEPLOY-3 : Given la machine de la recette et le conteneur lancé, When la commande dépose le site, Then le fichier de site `robusta-build` est déposé par `robusta-proxy-site put robusta-build` avec le domaine de l'environnement (`api-recette.robusta.build`, `api.robusta.build` en production), et le Caddy partagé connaît le site : une requête portant ce `Host` reçoit une redirection vers HTTPS ; le code de sortie 3 est réessayé 5 fois à 10 s d'intervalle, 1 et 2 arrêtent la commande avec leur cause ; le routage complet par le Caddy se prouve une fois le DNS posé (Dep 2)
- AC-APIDEPLOY-4 : Given `CORS_ORIGINS` de chaque environnement, When un navigateur appelle l'API, Then la production n'accepte que `https://www.robusta.build` et `https://robusta.build`, la recette que les origines Netlify listées pour elle, et toute autre origine reçoit 403 ; l'app ne reçoit jamais de joker ; la preuve envoie toujours un en-tête `Origin`, car une requête sans lui passe
- AC-APIDEPLOY-5 : Given un déploiement déjà fait, When la commande est relancée après un nouveau commit, Then l'image porte pour tag le sha court du commit, le conteneur est remplacé, et le tag précédent reste dans l'ECR ; relancée sur un commit dont le tag existe déjà dans l'ECR, y compris après un push resté à moitié fait, elle ne construit ni ne pousse rien et redéploie l'image publiée
- AC-APIDEPLOY-6 : Given les cas limites, When on les rejoue, Then un dépôt ECR absent, une session SSO expirée, un arbre de travail modifié, une machine introuvable par son tag, `prod` demandé depuis une autre branche que `main` et une commande `robusta-proxy-site` absente (127) arrêtent chacun la commande avec la cause nommée, avant tout changement sur la machine quand la cause le permet ; deux déploiements simultanés d'un même tag aboutissent au même état ; après un redémarrage de la machine, le conteneur revient ; la commande n'écrit rien en production quand on lui demande la recette
- AC-APIDEPLOY-8 : Given un échec pendant un déploiement, When il survient avant le remplacement du conteneur (pull, lecture SSM, configuration), Then l'ancienne version n'est pas touchée et continue de répondre ; When le nouveau conteneur ne démarre pas ou ne répond pas après le remplacement (base qui refuse, migration en échec), Then le tag précédent est relancé en quelques secondes, la commande sort en erreur et affiche les journaux du conteneur

## Boundaries

```
  portable ──CLI──→ commande de déploiement [new]
                      │ library: AWS (ECR push, SSM send-command)
                      ↓
                 machine d'un environnement ──→ Caddy partagé ──→ app api
                   tire l'image, lit le paramètre SSM
```

### CLI API of app `api` — new

Client code : le mainteneur, sur son portable. Un script bash `apps/api/deploy/deploy.sh`, un fichier par environnement (tag de machine, paramètre SSM, domaine, `CORS_ORIGINS`) et un script de machine envoyé par la commande ; il n'enchaîne que `git`, `docker buildx` et `aws`.

```
deploy.sh <recette|prod>
exit 0   déployé, tag affiché
exit 1   échec d'une étape, cause nommée sur stderr
exit 2   usage : environnement inconnu, arbre modifié, session absente, prod hors de main
```

Un seul `send-command` porte tout le script de la machine, en base64 ; le réessai du code 3 s'y fait.

L'API HTTP de l'app `api` et ses variables d'environnement ne changent pas.

## Décisions

- 2026-11-30 — le déploiement de l'app `api` vit dans ce dépôt, lancé depuis le portable ; le dépôt d'infrastructure n'en porte que les noms et les machines. Remplace D3 et Dep 4 de joinlist.
- 2026-11-30 — `DATABASE_URL` est construite sur la machine à chaque déploiement, jamais transmise ; après un redémarrage de la machine, Docker relance le conteneur avec la `DATABASE_URL` de son dernier déploiement, et un changement de mot de passe demande un redéploiement. Réf : Gap-APIDEPLOY-1
- 2026-11-30 — cette story déploie la recette ; la production attend le même outil et la revue de Nicolas.
- 2026-11-30 — la recette accepte les origines de deploy preview Netlify par une liste d'origines exactes tenue dans le dépôt (branch deploy et previews en cours) ; ajouter un preview = ajouter son origine et redéployer. L'app ne reçoit jamais de joker. Réf : OQ-APIDEPLOY-1
- 2026-11-30 — le tag de l'image est le sha court du commit ; un arbre de travail modifié est refusé. Réf : OQ-APIDEPLOY-2
- 2026-11-30 — un échec avant le remplacement ne touche pas l'ancienne version ; après lui, la commande relance le tag précédent, sans second port ni blue/green. Réf : OQ-APIDEPLOY-4
- 2026-11-30 — avant l'enregistrement DNS, la preuve est le conteneur sur `127.0.0.1:7317` et le Caddy qui connaît le site (redirection HTTPS sur le `Host`) ; le routage complet suit la Dep 2. Réf : Gap-APIDEPLOY-3
- 2026-11-30 — script bash et un fichier par environnement ; un seul `send-command`, le réessai fait dans le script de la machine. Réf : OQ-APIDEPLOY-5, OQ-APIDEPLOY-6

## Documentation updates

- change `apps/api/README.md` : section Image, qui dit « The infrastructure repository builds and runs it on the machines; this repository publishes nothing » ; décrire la commande, la session SSO, les listes `CORS_ORIGINS` de chaque environnement
- change `apps/api/api.archi.md` : la phrase « le dépôt de l'infrastructure la construit et l'exécute, ce dépôt ne publie rien » ; ajouter le déploiement
- change `root.archi.md` : la ligne de `apps/api`, « l'infrastructure la construit et la lance hors de ce dépôt »
- change `features/joinlist/joinlist.design.md` (SUBMITTED, non rouverte) : ligne 120, « Client code : le dépôt d'infrastructure, qui construit et lance l'image » ; `joinlist.story.md` : Dep 4 ; `features/joinlist/decisions-and-questions.md` : D3 remplacée par cette story
- change `features/leavelist/leavelist.story.md` Dep 1 et `leavelist.brainstorm.md` ligne 151 : « dépôt d'infrastructure » comme lieu du redéploiement de l'app `api`
- change `apps/robusta-build/netlify.toml` : seulement le commentaire des origines de preview : elles viennent de la liste d'origines exactes de la recette

## Dependencies

- Dep 1: le dépôt ECR `robusta-build/api` n'existe pas ; il est créé par l'apply de production de `stacks/robusta-build`, qui attend la revue de Nicolas. Sans lui, aucune image ne peut être poussée ni tirée : la story ne peut être IMPLEMENTED
- Dep 2: l'enregistrement DNS `api-recette.robusta.build` → `13.38.197.244`, posé par Nicolas chez Hover, absent aujourd'hui ; sans lui, la preuve se limite au routage par le Caddy avec un `Host` explicite, au conteneur et à la base
- Dep 3: le paramètre SSM de la recette, l'association du proxy et le rôle de la machine (pull ECR, lecture de son paramètre), posés par le dépôt d'infrastructure, que cette story ne modifie jamais. Outillage vérifié le 2026-11-30 sur `robusta-recette-machine` : `aws` 2.33, `docker` 25.0, `curl`, `jq`, `base64`, `/usr/bin/flock`, bash 5.2 et `robusta-proxy-site` présents, Postgres dans `robusta-postgres-postgres-1` sur `0.0.0.0:5432`, aucun conteneur `api` encore ; reste non vérifié : le paramètre, l'association et le rôle
