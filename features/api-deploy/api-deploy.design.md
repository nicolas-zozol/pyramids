---
lastUpdate: '2026-11-30'
feature: api-deploy
infix: APIDEPLOY
status: IMPLEMENTED
statusDate: '2026-11-30'
commit: '4d0a64e'
sources: './api-deploy.story.md, ./api-deploy.brainstorm.md, ./decisions-and-questions.md'
---

# Design : déployer l'app api sur la machine d'un environnement

Status note: validated by boss atw

## Goal

Un nouveau package `deploy` dans l'app `api` : `deploy.sh`, lancé sur le portable, construit et pousse l'image du commit dans l'ECR, puis envoie par un seul `aws ssm send-command` le script de machine `machine.sh`, qui tire l'image, construit `DATABASE_URL`, remplace le conteneur `api`, relance le tag précédent en cas d'échec et dépose le site `robusta-build` au Caddy partagé. Un fichier par environnement porte ses noms et ses `CORS_ORIGINS`. Le pourquoi : [la story](./api-deploy.story.md). Les noms viennent du dépôt d'infrastructure (section « Names for the deploy of pyramids » de `stacks/robusta-build/README.md`, « Shared proxy » de son `README.md`), lu sans jamais être modifié.

## Boundaries

```
  Arrow = uses the API of, labelled by its kind.

  maintainer, laptop
      │ CLI
      ↓
  package `deploy` in app `api` [new]
  deploy.sh ──CLI──→ git, docker buildx, aws (STS, ECR, EC2, SSM)
      │
      │ CLI, through one SSM send-command (base64 payload)
      ↓
  machine.sh, on the machine of the env [new]
      │──CLI──→ aws (ECR login, SSM parameter), docker, curl, jq, flock
      │──CLI──→ robusta-proxy-site [unchanged, infra] ──→ shared Caddy
      ↓
  container `api` of app `api` [unchanged HTTP API], 127.0.0.1:7317
```

L'API HTTP de l'app `api`, `src/config.ts` et le `Dockerfile` ne changent pas. `Dockerfile.dockerignore` liste ce qu'il garde : `apps/api/deploy` n'entre pas dans l'image, sans modification.

### CLI API of package `deploy` in app `api` — new

Path : `apps/api/deploy`. Client code : le mainteneur, sur son portable, session SSO ouverte.

```
apps/api/deploy/deploy.sh <recette|prod>
env      AWS_PROFILE, défaut 869935097969_AdministratorAccess ; région eu-west-3
stdout   une seule ligne en cas de succès : le tag déployé
stderr   l'avancement, puis la sortie de la machine recopiée
exit 0   déployé
exit 1   une étape a échoué, cause nommée sur stderr : dépôt ECR absent,
         machine introuvable ou ambiguë, build ou push, send-command,
         échec rapporté par la machine
exit 2   usage, avant tout appel aws sauf la session : environnement inconnu,
         fichier d'environnement invalide, arbre modifié, prod hors de la
         branche requise, session SSO absente ou expirée, autre compte
```

Fichier d'environnement, `apps/api/deploy/env/<env>.env`, une clé `KEY=value` par ligne, sans guillemets, `#` en commentaire :

```
MACHINE_TAG       valeur du tag Name de la machine
SSM_PARAMETER     nom du paramètre SecureString {host, port, db, user, password}
DOMAIN            domaine du site déposé au Caddy
CORS_ORIGINS      origines https:// exactes ou http://localhost:<port>, séparées par des virgules
REQUIRED_BRANCH   facultative ; présente, la branche courante doit la valoir
```

Garanties :

- Ordre des contrôles : argument et fichier, arbre, branche, puis session (`aws sts get-caller-identity`, compte `869935097969`), dépôt ECR, machine, et seulement ensuite le tag, le build et le `send-command`.
- La commande ne lit jamais le paramètre SSM : aucun secret ne passe par le portable.
- `deploy.sh recette` ne lit que `env/recette.env` : aucun nom de production n'apparaît dans ses appels `aws` ni dans le payload.

### CLI API of `machine.sh` in package `deploy` — new

Path : `apps/api/deploy/machine.sh`. Client code : `deploy.sh`, par la commande unique de `AWS-RunShellScript` sur l'instance résolue :

```
echo <base64 du payload> | base64 -d | bash
payload  lignes d'assignation des entrées, puis le contenu de machine.sh
entrées  ENVIRONMENT, IMAGE (registre/robusta-build/api:<tag>), TAG, REGION,
         SSM_PARAMETER, DOMAIN, CORS_ORIGINS : aucune n'est un secret
réglages LOCK_FILE, READY_TIMEOUT (60 s), PROXY_RETRY_DELAY (10 s) ;
         posés par les tests seulement, jamais par deploy.sh
stdout   l'avancement, dernière ligne `deployed <tag>`
stderr   `<étape>: <cause>`, puis les journaux du conteneur après un échec
         au démarrage
exit 0   déployé et site connu du Caddy
exit 1   échec, cause sur stderr
```

Étapes, dans cet ordre, sous un verrou `flock` exclusif :

1. Outils : `aws`, `docker`, `curl`, `jq`, `base64`, `flock`, `/usr/local/bin/robusta-proxy-site`. Un absent arrête avant tout changement ; `robusta-proxy-site` absent nomme l'association `robusta-<env>-proxy`.
2. Login ECR par `--password-stdin`, `docker pull`.
3. Lecture du paramètre, `DATABASE_URL` construite par `jq`, `user` et `password` encodés `@uri`.
4. Image précédente lue sur le conteneur `api` s'il existe, `docker rm -f api`, `docker run` du nouveau tag.
5. Attente : le conteneur répond.
6. Dépôt du site, puis vérification de la redirection HTTPS.

Un échec en 1, 2 ou 3 laisse l'ancien conteneur intact. Un échec en 5 déclenche la relance du tag précédent (R-APIDEPLOY-47).

## Technical Constraints

- bash 3.2 : `deploy.sh` tourne sous le `/bin/bash` de macOS, et `machine.sh` y passe ses tests ; ni tableau associatif, ni `mapfile`, ni `${var,,}`. `set -euo pipefail` ; jamais `set -x` ni `xtrace`, sur la machine comme sur le portable.
- Machine : bash 5.2 et `/usr/bin/flock`, vérifiés le 2026-11-30 sur `robusta-recette-machine` ; l'étape 1 de `machine.sh` contrôle quand même `flock`.
- base64 : le portable encode par `base64 | tr -d '\n'` (macOS ne connaît pas `-w0`), la machine décode par `base64 -d`. Le payload tient dans la limite de taille des paramètres de `SendCommand` : `machine.sh` reste court, sans fichier annexe.
- Build : `docker buildx build --platform linux/arm64 --provenance=false --sbom=false -f apps/api/Dockerfile --push`, natif sur le portable arm64. Sans attestation, un tag porte un seul manifeste d'image `linux/arm64`. Tags ECR immuables : un push sur un tag existant échoue.
- `send-command` : `get-command-invocation` répond `InvocationDoesNotExist` juste après l'envoi, et tronque `StandardOutputContent` à 24 000 caractères ; les journaux du conteneur se limitent à `docker logs --tail 50`.
- Le secret ne passe jamais en argument : `docker run -e DATABASE_URL` sans valeur, que le CLI docker lit dans son environnement ; `docker login --password-stdin`. L'environnement du conteneur, visible par `docker inspect`, reste hors périmètre (AC-APIDEPLOY-2).
- Redémarrage de la machine : `--restart unless-stopped` relance le conteneur avec l'environnement de son dernier `docker run`, donc la `DATABASE_URL` du dernier déploiement. Elle est construite à chaque déploiement, jamais transmise ; un changement de mot de passe dans le paramètre demande un redéploiement. Relire le paramètre à chaque démarrage demanderait `aws` dans l'image ou une unité systemd portée par le dépôt d'infrastructure.
- Réseau : le conteneur joint Postgres par l'IP privée de la machine (`host` du paramètre, `10.1.0.100` en recette), Postgres étant publié sur `0.0.0.0:5432`.
- Prêt : l'app n'écoute qu'après ses migrations, et répond 404 à `GET /` sans `Origin`. Toute réponse HTTP sur `127.0.0.1:7317` vaut donc migrations appliquées.
- Redirection : Caddy redirige `http://` vers `https://` dès que le site est chargé, sans attendre de certificat ; la vérification marche avant la Dep 2.

## Requirements

Portable, `deploy.sh` :

- R-APIDEPLOY-01 : `deploy.sh` n'accepte qu'un argument, `recette` ou `prod`, dont le fichier `env/<env>.env` existe et passe la validation de R-APIDEPLOY-83 ; sinon exit 2 avant tout appel `aws`.
- R-APIDEPLOY-02 : une modification d'un fichier suivi, indexée ou non, donne exit 2 ; les fichiers non suivis n'arrêtent rien, ils n'entrent pas dans l'image (R-APIDEPLOY-22).
- R-APIDEPLOY-03 : `REQUIRED_BRANCH` présente et différente de la branche courante, ou `HEAD` détaché, donne exit 2 avant tout appel `aws`.
- R-APIDEPLOY-04 : une session absente, expirée ou d'un autre compte que `869935097969` donne exit 2, avec la commande `aws sso login` à lancer.
- R-APIDEPLOY-05 : un dépôt `robusta-build/api` absent donne exit 1, cause nommée avec la Dep 1 ; zéro ou plusieurs instances `running` au tag `MACHINE_TAG` donnent exit 1. Les deux avant tout build.
- R-APIDEPLOY-06 : en succès, stdout porte une seule ligne, le tag ; tout le reste va sur stderr.

Image :

- R-APIDEPLOY-21 : le tag est `git rev-parse --short=12 HEAD` : une longueur fixe donne le même tag pour un même commit sur tout clone, d'où la relance sans build de AC-APIDEPLOY-5.
- R-APIDEPLOY-22 : tag présent dans l'ECR, ni build ni push. Absent : build et push depuis `git archive HEAD` extrait dans un dossier temporaire, supprimé à la sortie.
- R-APIDEPLOY-23 : un push en échec alors que le tag est désormais présent (push concurrent) continue le déploiement ; sinon exit 1.

Machine :

- R-APIDEPLOY-41 : un seul `send-command` par déploiement, `--instance-ids` de l'instance résolue, document `AWS-RunShellScript`, payload de la forme de `machine.sh` ci-dessus, `executionTimeout` borné.
- R-APIDEPLOY-42 : `deploy.sh` suit l'invocation jusqu'à un statut terminal, recopie stdout et stderr de la machine sur son stderr ; `Success` et code 0 donnent exit 0, tout autre statut exit 1.
- R-APIDEPLOY-43 : `machine.sh` prend un verrou `flock` exclusif pour toute sa durée ; deux déploiements simultanés s'exécutent l'un après l'autre.
- R-APIDEPLOY-44 : un outil absent (étape 1), un login, un pull, une lecture du paramètre ou un JSON incomplet arrêtent avec exit 1 avant toute commande `docker rm` ou `docker run`.
- R-APIDEPLOY-45 : le conteneur est lancé `docker run -d --name api --restart unless-stopped -p 127.0.0.1:7317:8080 -e DATABASE_URL -e CORS_ORIGINS -e PORT=8080`, journaux bornés par `--log-opt`.
- R-APIDEPLOY-46 : le conteneur est prêt à la première réponse HTTP sur `127.0.0.1:7317` dans `READY_TIMEOUT` ; un conteneur arrêté avant est un échec immédiat.
- R-APIDEPLOY-47 : échec en R-APIDEPLOY-46 : les 50 dernières lignes du conteneur sur stderr, `docker rm -f api`, relance de l'image précédente avec les mêmes paramètres, puis exit 1. Sans image précédente : retrait du conteneur, exit 1.
- R-APIDEPLOY-48 : ni `DATABASE_URL`, ni le mot de passe, ni la valeur du paramètre ne sont écrits sur stdout, stderr ou en argument d'une commande.

Caddy partagé :

- R-APIDEPLOY-61 : le conteneur prêt, le fichier de site `<DOMAIN> {` / `reverse_proxy 127.0.0.1:7317` / `}` passe sur stdin de `robusta-proxy-site put robusta-build`.
- R-APIDEPLOY-62 : code 3 : au plus 5 réessais à `PROXY_RETRY_DELAY` d'intervalle, 6 appels en tout ; 1 ou 2 : exit 1 avec le stderr de la commande. Le nouveau conteneur reste lancé.
- R-APIDEPLOY-63 : une requête sur `http://127.0.0.1:80/` portant `Host: <DOMAIN>` reçoit une redirection 3xx vers `https://` ; sinon exit 1.

Environnements :

- R-APIDEPLOY-81 : `env/recette.env` : `robusta-recette-machine`, `/robusta-build-recette/postgres`, `api.recette.robusta.build`, `CORS_ORIGINS=https://epic-robusta-v2--robusta-build.netlify.app,http://localhost:5173`, la seconde pour le serveur de dev du site. Aucune pull request n'est ouverte aujourd'hui, donc aucune origine `https://deploy-preview-<n>--robusta-build.netlify.app` ; en ajouter une = l'ajouter ici et redéployer.
- R-APIDEPLOY-82 : `env/prod.env` : `robusta-machine`, `/robusta-build/postgres`, `api.robusta.build`, `CORS_ORIGINS=https://www.robusta.build,https://robusta.build`, `REQUIRED_BRANCH=main`.
- R-APIDEPLOY-83 : chaque valeur est validée par un motif strict ; `CORS_ORIGINS` n'admet que des origines `https://<hôte>` exactes et `http://localhost:<port>`, sans `*`, sans espace, sans chemin ; sinon exit 2.

Tests :

- R-APIDEPLOY-101 : les tests vivent dans `apps/api/deploy/`, sous le vitest de l'app : `deploy.spec.ts` lance `deploy.sh` dans un dépôt git temporaire où le spec copie `apps/api/deploy`, `machine.spec.ts` lance `machine.sh` directement. `aws`, `docker`, `curl`, `flock` et `robusta-proxy-site` sont des doublures shell placées en tête du `PATH`, qui écrivent leurs arguments dans un journal et répondent selon le scénario ; `git`, `jq` et `base64` sont les vrais. Pas de bats, absent du dépôt et du portable.
- R-APIDEPLOY-102 : `vitest.config.ts` ajoute `deploy/**/*.spec.ts` à `include`, `tsconfig.json` ajoute `deploy/**/*.ts`. Ces specs n'ouvrent ni Postgres, ni réseau, ni Docker : `yarn workspace @robusta/api exec vitest run deploy` les lance seules.

## Acceptance Criteria

- AC-APIDEPLOY-1 : Given une session AWS SSO ouverte sur le profil `869935097969_AdministratorAccess` et le dépôt propre, When le mainteneur lance la commande de déploiement avec `recette`, Then l'image `linux/arm64` du commit, taguée de son sha court, est dans l'ECR, la machine `robusta-recette-machine` la tire et lance le conteneur `api`, les migrations sont appliquées, le conteneur répond sur `127.0.0.1:7317`, et la commande affiche le tag déployé ; avec `prod` elle vise `robusta-machine` et le paramètre `/robusta-build/postgres`, avec un environnement inconnu elle s'arrête avant tout appel AWS
- AC-APIDEPLOY-2 : Given les paramètres SSM `{host, port, db, user, password}` de l'environnement, When le conteneur démarre, Then `DATABASE_URL` est construite sur la machine par le rôle de la machine, et le mot de passe n'apparaît ni dans l'image, ni dans un paramètre de `send-command`, ni dans la sortie de la commande ; le script de la machine ne trace jamais ses commandes, et l'environnement du conteneur reste hors périmètre
- AC-APIDEPLOY-3 : Given la machine de la recette et le conteneur lancé, When la commande dépose le site, Then le fichier de site `robusta-build` est déposé par `robusta-proxy-site put robusta-build` avec le domaine de l'environnement (`api.recette.robusta.build`, `api.robusta.build` en production), et le Caddy partagé connaît le site : une requête portant ce `Host` reçoit une redirection vers HTTPS ; le code de sortie 3 est réessayé 5 fois à 10 s d'intervalle, 1 et 2 arrêtent la commande avec leur cause ; le routage complet par le Caddy se prouve une fois le DNS posé (Dep 2)
- AC-APIDEPLOY-4 : Given `CORS_ORIGINS` de chaque environnement, When un navigateur appelle l'API, Then la production n'accepte que `https://www.robusta.build` et `https://robusta.build`, la recette que les origines Netlify listées pour elle, et toute autre origine reçoit 403 ; l'app ne reçoit jamais de joker ; la preuve envoie toujours un en-tête `Origin`, car une requête sans lui passe
- AC-APIDEPLOY-5 : Given un déploiement déjà fait, When la commande est relancée après un nouveau commit, Then l'image porte pour tag le sha court du commit, le conteneur est remplacé, et le tag précédent reste dans l'ECR ; relancée sur un commit dont le tag existe déjà dans l'ECR, y compris après un push resté à moitié fait, elle ne construit ni ne pousse rien et redéploie l'image publiée
- AC-APIDEPLOY-6 : Given les cas limites, When on les rejoue, Then un dépôt ECR absent, une session SSO expirée, un arbre de travail modifié, une machine introuvable par son tag, `prod` demandé depuis une autre branche que `main` et une commande `robusta-proxy-site` absente (127) arrêtent chacun la commande avec la cause nommée, avant tout changement sur la machine quand la cause le permet ; deux déploiements simultanés d'un même tag aboutissent au même état ; après un redémarrage de la machine, le conteneur revient ; la commande n'écrit rien en production quand on lui demande la recette
- AC-APIDEPLOY-8 : Given un échec pendant un déploiement, When il survient avant le remplacement du conteneur (pull, lecture SSM, configuration), Then l'ancienne version n'est pas touchée et continue de répondre ; When le nouveau conteneur ne démarre pas ou ne répond pas après le remplacement (base qui refuse, migration en échec), Then le tag précédent est relancé en quelques secondes, la commande sort en erreur et affiche les journaux du conteneur

Cas limites à tester :

- La recette se déploie depuis une branche de travail, `HEAD` non poussé : le tag est le sha, rien n'arrête.
- Relance sur un commit déjà publié : ni build ni push, le conteneur est remplacé par la même image.
- Push concurrent du même tag : le push perdant voit le tag présent et continue.
- Premier déploiement sur une machine sans conteneur `api`, démarrage en échec : aucune relance, conteneur retiré, exit 1 avec ses journaux.
- `robusta-proxy-site` rend 3 puis 0 : déployé ; rend 3 six fois : exit 1, conteneur neuf lancé, site non déposé.
- `robusta-proxy-site` rend 1, `ambiguous site definition` : exit 1, la cause du Caddy affichée.
- Mot de passe contenant `@`, `:` ou `/` : `DATABASE_URL` reste valide.
- `deploy.sh recette` : ni `robusta-machine`, ni `/robusta-build/postgres`, ni `api.robusta.build` dans le journal de la doublure `aws` ni dans le payload décodé.

Preuve sur la recette, après la Dep 1 et la Dep 3, en plus des specs :

- AC-1, AC-5 : deux lancements de `deploy.sh recette` sur deux commits, puis un troisième sur le second ; `aws ecr describe-images` liste les deux tags.
- AC-2 : `aws ssm list-commands` ne montre aucun mot de passe dans les paramètres.
- AC-3 : la redirection est vérifiée par R-APIDEPLOY-63 à chaque déploiement ; le routage HTTPS complet attend la Dep 2.
- AC-4 : depuis la machine, `curl -H 'Origin: <origine listée>'` sur `127.0.0.1:7317` n'est pas 403, `-H 'Origin: https://example.com'` l'est.
- AC-6 : `docker inspect -f '{{.HostConfig.RestartPolicy.Name}}' api` rend `unless-stopped`.

## Dependencies

- Depends on : Dep 1 (dépôt ECR), Dep 2 (DNS, pour le seul routage complet), Dep 3 (paramètre, association du proxy, rôle de la machine avec `ssm:GetParameter` sur son paramètre et le pull ECR) de [la story](./api-deploy.story.md). Le code et les specs n'attendent aucune d'elles ; la preuve sur la recette les attend toutes, sauf la Dep 2.
