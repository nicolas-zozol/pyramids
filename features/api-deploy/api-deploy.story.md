---
lastUpdate: '2026-11-30'
feature: api-deploy
infix: APIDEPLOY
status: SUBMITTED
statusDate: '2026-11-30'
commit: '4d0a64e'
reintegration: '2026-11-30'
---

# Story : Déployer l'app api sur la machine d'un environnement, depuis le portable

## Story

En tant que mainteneur de Robusta Build, je veux une seule commande, lancée depuis mon portable, qui construit l'image de l'app `api` et la lance sur la machine d'un environnement, afin que la recette serve l'API que le site appelle. En tant que Robusta Build, je veux que cette même commande serve la production, afin de ne maintenir qu'un déploiement.

## Contexte & objectif

L'app `api` n'avait qu'un `Dockerfile` ; le déploiement vit maintenant dans ce dépôt (`apps/api/deploy`), le dépôt d'infrastructure ne fournit que les noms et les machines. L'image `linux/arm64`, taguée du sha court, part dans l'ECR `robusta-build/api` puis est lancée par `aws ssm send-command` derrière le Caddy partagé, pour la recette et la production. Remplace D3 et Dep 4 de joinlist.

## Livré

Preuves locales : image `linux/arm64` lancée en local, `GET /` 404 après les migrations ; leave avec l'origine listée 200, autre origine 403, mauvais mot de passe exit 1 ; `deploy.sh prod` depuis `epic/robusta-v2` exit 2 ; `deploy.sh staging` exit 2 ; 141 tests verts.

Non prouvé : le déploiement de la recette. `deploy.sh recette` s'est arrêté au contrôle de l'ECR (Dep 1). La section de preuve du design reste pour la QA avant done, et le routage par le Caddy attend la Dep 2 (D6 de `decisions-and-questions.md`).

### Requirements

- R-APIDEPLOY-01 : `deploy.sh` n'accepte qu'un argument, `recette` ou `prod`, dont le fichier `env/<env>.env` existe et passe la validation de R-APIDEPLOY-83 ; sinon exit 2 avant tout appel `aws`.
- R-APIDEPLOY-02 : une modification d'un fichier suivi, indexée ou non, donne exit 2 ; les fichiers non suivis n'arrêtent rien, ils n'entrent pas dans l'image (R-APIDEPLOY-22).
- R-APIDEPLOY-03 : `REQUIRED_BRANCH` présente et différente de la branche courante, ou `HEAD` détaché, donne exit 2 avant tout appel `aws`.
- R-APIDEPLOY-04 : une session absente, expirée ou d'un autre compte que `869935097969` donne exit 2, avec la commande `aws sso login` à lancer.
- R-APIDEPLOY-05 : un dépôt `robusta-build/api` absent donne exit 1, cause nommée avec la Dep 1 ; zéro ou plusieurs instances `running` au tag `MACHINE_TAG` donnent exit 1. Les deux avant tout build.
- R-APIDEPLOY-06 : en succès, stdout porte une seule ligne, le tag ; tout le reste va sur stderr.
- R-APIDEPLOY-21 : le tag est `git rev-parse --short=12 HEAD` : une longueur fixe donne le même tag pour un même commit sur tout clone, d'où la relance sans build de AC-APIDEPLOY-5.
- R-APIDEPLOY-22 : tag présent dans l'ECR, ni build ni push. Absent : build et push depuis `git archive HEAD` extrait dans un dossier temporaire, supprimé à la sortie.
- R-APIDEPLOY-23 : un push en échec alors que le tag est désormais présent (push concurrent) continue le déploiement ; sinon exit 1.
- R-APIDEPLOY-41 : un seul `send-command` par déploiement, `--instance-ids` de l'instance résolue, document `AWS-RunShellScript`, payload de la forme de `machine.sh` ci-dessus, `executionTimeout` borné.
- R-APIDEPLOY-42 : `deploy.sh` suit l'invocation jusqu'à un statut terminal, recopie stdout et stderr de la machine sur son stderr ; `Success` et code 0 donnent exit 0, tout autre statut exit 1.
- R-APIDEPLOY-43 : `machine.sh` prend un verrou `flock` exclusif pour toute sa durée ; deux déploiements simultanés s'exécutent l'un après l'autre.
- R-APIDEPLOY-44 : un outil absent (étape 1), un login, un pull, une lecture du paramètre ou un JSON incomplet arrêtent avec exit 1 avant toute commande `docker rm` ou `docker run`.
- R-APIDEPLOY-45 : le conteneur est lancé `docker run -d --name api --restart unless-stopped -p 127.0.0.1:7317:8080 -e DATABASE_URL -e CORS_ORIGINS -e PORT=8080`, journaux bornés par `--log-opt`.
- R-APIDEPLOY-46 : le conteneur est prêt à la première réponse HTTP sur `127.0.0.1:7317` dans `READY_TIMEOUT` ; un conteneur arrêté avant est un échec immédiat.
- R-APIDEPLOY-47 : échec en R-APIDEPLOY-46 : les 50 dernières lignes du conteneur sur stderr, `docker rm -f api`, relance de l'image précédente avec les mêmes paramètres, puis exit 1. Sans image précédente : retrait du conteneur, exit 1.
- R-APIDEPLOY-48 : ni `DATABASE_URL`, ni le mot de passe, ni la valeur du paramètre ne sont écrits sur stdout, stderr ou en argument d'une commande.
- R-APIDEPLOY-61 : le conteneur prêt, le fichier de site `<DOMAIN> {` / `reverse_proxy 127.0.0.1:7317` / `}` passe sur stdin de `robusta-proxy-site put robusta-build`.
- R-APIDEPLOY-62 : code 3 : au plus 5 réessais à `PROXY_RETRY_DELAY` d'intervalle, 6 appels en tout ; 1 ou 2 : exit 1 avec le stderr de la commande. Le nouveau conteneur reste lancé.
- R-APIDEPLOY-63 : une requête sur `http://127.0.0.1:80/` portant `Host: <DOMAIN>` reçoit une redirection 3xx vers `https://` ; sinon exit 1.
- R-APIDEPLOY-81 : `env/recette.env` : `robusta-recette-machine`, `/robusta-build-recette/postgres`, `api.recette.robusta.build`, `CORS_ORIGINS=https://epic-robusta-v2--robusta-build.netlify.app,http://localhost:5173`, la seconde pour le serveur de dev du site. Aucune pull request n'est ouverte aujourd'hui, donc aucune origine `https://deploy-preview-<n>--robusta-build.netlify.app` ; en ajouter une = l'ajouter ici et redéployer.
- R-APIDEPLOY-82 : `env/prod.env` : `robusta-machine`, `/robusta-build/postgres`, `api.robusta.build`, `CORS_ORIGINS=https://www.robusta.build,https://robusta.build`, `REQUIRED_BRANCH=main`.
- R-APIDEPLOY-83 : chaque valeur est validée par un motif strict ; `CORS_ORIGINS` n'admet que des origines `https://<hôte>` exactes et `http://localhost:<port>`, sans `*`, sans espace, sans chemin ; sinon exit 2.
- R-APIDEPLOY-101 : les tests vivent dans `apps/api/deploy/`, sous le vitest de l'app : `deploy.spec.ts` lance `deploy.sh` dans un dépôt git temporaire où le spec copie `apps/api/deploy`, `machine.spec.ts` lance `machine.sh` directement. `aws`, `docker`, `curl`, `flock` et `robusta-proxy-site` sont des doublures shell placées en tête du `PATH`, qui écrivent leurs arguments dans un journal et répondent selon le scénario ; `git`, `jq` et `base64` sont les vrais. Pas de bats, absent du dépôt et du portable.
- R-APIDEPLOY-102 : `vitest.config.ts` ajoute `deploy/**/*.spec.ts` à `include`, `tsconfig.json` ajoute `deploy/**/*.ts`. Ces specs n'ouvrent ni Postgres, ni réseau, ni Docker : `yarn workspace @robusta/api exec vitest run deploy` les lance seules.

### Acceptance Criteria

- AC-APIDEPLOY-1 : Given une session AWS SSO ouverte sur le profil `869935097969_AdministratorAccess` et le dépôt propre, When le mainteneur lance la commande de déploiement avec `recette`, Then l'image `linux/arm64` du commit, taguée de son sha court, est dans l'ECR, la machine `robusta-recette-machine` la tire et lance le conteneur `api`, les migrations sont appliquées, le conteneur répond sur `127.0.0.1:7317`, et la commande affiche le tag déployé ; avec `prod` elle vise `robusta-machine` et le paramètre `/robusta-build/postgres`, avec un environnement inconnu elle s'arrête avant tout appel AWS
- AC-APIDEPLOY-2 : Given les paramètres SSM `{host, port, db, user, password}` de l'environnement, When le conteneur démarre, Then `DATABASE_URL` est construite sur la machine par le rôle de la machine, et le mot de passe n'apparaît ni dans l'image, ni dans un paramètre de `send-command`, ni dans la sortie de la commande ; le script de la machine ne trace jamais ses commandes, et l'environnement du conteneur reste hors périmètre
- AC-APIDEPLOY-3 : Given la machine de la recette et le conteneur lancé, When la commande dépose le site, Then le fichier de site `robusta-build` est déposé par `robusta-proxy-site put robusta-build` avec le domaine de l'environnement (`api.recette.robusta.build`, `api.robusta.build` en production), et le Caddy partagé connaît le site : une requête portant ce `Host` reçoit une redirection vers HTTPS ; le code de sortie 3 est réessayé 5 fois à 10 s d'intervalle, 1 et 2 arrêtent la commande avec leur cause ; le routage complet par le Caddy se prouve une fois le DNS posé (Dep 2)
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

- changed `apps/api/README.md` : section Image, commande de déploiement, session SSO, `CORS_ORIGINS` par environnement
- changed `apps/api/api.archi.md` : le déploiement remplace « le dépôt de l'infrastructure la construit »
- changed `root.archi.md` : ligne de `apps/api`
- changed `features/joinlist/joinlist.design.md` et `joinlist.story.md` : lieu du déploiement et Dep 4 ; le registre `features/joinlist/decisions-and-questions.md` reste tel quel, D3 est remplacée par la Décision de cette story
- changed `features/leavelist/leavelist.story.md` Dep 1 et `leavelist.brainstorm.md` : lieu du redéploiement de l'app `api`
- changed `apps/robusta-build/netlify.toml` : commentaire des origines de preview

## Dependencies

- Dep 1: le dépôt ECR `robusta-build/api` n'existe pas ; créé par l'apply de production de `stacks/robusta-build`, en attente de la revue de Nicolas. Bloque la preuve de la recette
- Dep 2: l'enregistrement DNS `api.recette.robusta.build` → `13.38.197.244`, à poser chez Hover ; le routage complet par le Caddy attend
- Dep 3: le paramètre SSM de la recette, l'association du proxy et le rôle de la machine, posés par le dépôt d'infrastructure ; non vérifiés
