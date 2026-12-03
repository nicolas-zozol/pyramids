---
lastUpdate: '2026-12-04'
epic: ninja-epic
infix: NINJAOUTREACH
version: POC
---

# Epic : Ninja, répondre là où le contenu des sites est utile

## Epic

En tant qu'éditeur de plusieurs sites de contenu (robusta.build, dakar.surf, des sites e-commerce de niche, un site d'éducation), je veux retrouver sur les forums, Reddit et X les fils où mon contenu aide de vrais lecteurs, et être conduit à chacun avec un brouillon de réponse, afin de contribuer utilement, avec un lien seulement quand les règles du lieu le permettent, en me concentrant sur le texte que j'écris et publie moi-même.

## Contexte & architecture cible

Le « ninja linking » (poser des liens en masse) ne marche plus. Ninja vise l'inverse : des contributions utiles, un lien seulement quand les règles du lieu l'autorisent. Le partage du travail : Nicolas écrit et publie lui-même le texte ; Claude pilote le navigateur pour l'amener au bon endroit, lit le fil, prépare un brouillon.

Le prototype est le canvas Claude Design « Ninja » (https://claude.ai/artifact/TFrd8Sw1SJR27WdTkmcbYu), quatre planches : répondre à un fil, j'ai publié, visiter une source, Reddit (ratio 1/15 et pause). C'est la spécification de l'interface ; ses données (domaines `.example`, subreddits et comptes) sont fictives. Écran partagé : Ninja sur la moitié gauche (760 px sur 1512), la plateforme à droite dans le navigateur piloté par Claude. Onglets Forums, Reddit, X ; X n'est pas dessiné.

Ce que montre le prototype :

- Répondre à un fil : Claude lit le fil en entier et dit ce qu'il demande. Règles de lien par lieu (forum : seuil de messages avant un lien, dofollow constaté à une date, charte ; Reddit : un lien pour 15 contributions sans lien, règles d'autopromotion, karma minimum). Compteurs de compte par lieu (messages, messages avec lien, dernier message). Page cible d'un site avec UTM. Brouillon v1 construit depuis la fiche du site et trois exemples de style de la plateforme. Nicolas copie, publie lui-même, puis confirme « j'ai publié » : Claude relit la version publiée, montre le diff et le % retouché ; le fait du lien et les compteurs se mettent à jour ; la correction peut devenir un exemple de style réinjecté dans les brouillons suivants.
- Visiter une source : cadence par source (tous les N jours), statistiques, Claude ouvre les rubriques, lit en entier les fils des 7 derniers jours et propose ceux où Nicolas peut aider ; chaque fil trouvé devient une tâche ou est ignoré.
- Passer une tâche avec une raison (fil trop ancien, déjà bien répondu, hors de mes sujets, à reprendre demain, forum en sommeil, déjà passé cette semaine) : la raison reste attachée et Claude ne repropose pas, sauf « à reprendre demain ».
- Pause d'un lieu après un retrait de modération (un subreddit en pause jusqu'à une date).
- Bilan de session par plateforme : publiés, visites, passés, à faire, liens posés ; file, en pause, fait aujourd'hui.
- Raccourcis Ctrl actifs pendant la frappe : ⌃J et ⌃K tâche suivante et précédente (Claude suit à droite), ⌃C copier le brouillon, ⌃P « j'ai publié » puis enregistrer, ⌃S passer, ⌃O ramener le navigateur sur la tâche, Échap annuler.
- En-tête du compte Reddit : âge, karma, contrôle du shadowban.
- Bandeau « À droite » : ce que Claude fait dans le navigateur, avec préchargement de la tâche suivante dans un second onglet.

Architecture :

- Une app `apps/ninja`, dans le monorepo pyramids : Ninja est dédié à pyramids. Une app générique d'infra Robusta (visionneuse de base de données) est hors scope.
- Deux packages : `ui` (SPA Vite et React, qui consomme le module `packages/robusta-design-system`, comme le canvas) et `server` (Fastify et Postgres) qui sert aussi l'UI construite. Une image Docker, une origine. Aucun module au départ (BR-PYRAMID-12) : la logique ne passe dans un module que lorsqu'un second consommateur apparaît.
- Local d'abord : un script de type `yarn dev:ninja` et un Postgres en docker-compose, comme `apps/api`.
- Prod : un conteneur Docker sur l'infra Robusta, par le chemin de déploiement de `apps/api` (Dockerfile, ECR, `deploy/deploy.sh` par `aws ssm send-command`, `robusta-proxy-site` derrière Caddy). Voir `apps/api/api.archi.md`.
- Pas de MCP, pas de Robusta Relay : REST seulement. L'agent qui pilote le navigateur est Claude Code avec Claude in Chrome (le chat Claude Desktop ne peut pas se réveiller sur un événement).
- Boucle d'actions par long-poll : l'UI poste les actions de Nicolas au serveur en REST (⌃O, tâche suivante, j'ai publié…). Claude Code garde en arrière-plan un `curl` en long-poll sur `GET /api/actions?after=<id>` ; le serveur ne répond que lorsqu'une action arrive, le `curl` se termine, Claude Code se réveille, agit dans le navigateur, puis poste ses résultats en REST (fil lu, brouillon, version publiée relue). Le serveur est la seule source de vérité. Le délai de réveil est masqué par le préchargement de la tâche suivante.
- Auth obligatoire en prod : Nicolas seul (un mot de passe échangé contre un cookie de session), plus un jeton Bearer pour Claude Code. `apps/api` n'a aucune auth, cette partie ne se copie pas.
- Les pages cibles des sites se lisent dans leurs sitemaps publiés, jamais en important du code de site.

```
  Nicolas ──→ navigateur ──(HTTP)──→ ┌───────────────── apps/ninja ───────┐
                                     │  ui (SPA) ←─ servie par ─ server   │
                                     │                          │         │
                                     └──────────────────────────┼─────────┘
  Claude Code ──(REST, long-poll)────────────────────────────→ server
        │                                                       │
        └──(Claude in Chrome)──→ forums, Reddit, X              └─→ Postgres
  sitemaps des sites ──(HTTP, lecture)──→ server
```

## Stories de l'epic

Aucune story écrite.

## Boundaries

```
  module robusta-design-system ──(library)──→ app ninja
                                              [new: ninja-skeleton]
  Claude Code ──(HTTP)──→ app ninja [new: action-loop-spike,
                                      forum-reply, source-visit,
                                      reddit-ratio, x-queue]
  app ninja, package ui ──(build: dist)──→ package server ──(SQL)──→ Postgres
                                      [new: ninja-skeleton]
  sites publiés ──(HTTP: sitemap)──→ app ninja [new: forum-reply]
  infra Robusta (ECR, SSM, Caddy) ──→ app ninja [new: ninja-deploy]
```

### HTTP API of app `ninja` — new

Seule porte de l'app pour l'UI et pour Claude Code. Les routes se précisent dans les stories ; la boucle d'actions est le contrat structurant.

- `GET /api/actions?after=<id>` : long-poll de Claude Code ; répond quand une action de Nicolas arrive, avec les actions d'identifiant supérieur à `after`. 200 `{ actions: [] }` à l'échéance, 400 si `after` est absent ou non numérique.
- `POST /api/actions` : l'UI dépose une action de Nicolas (⌃O, tâche suivante, j'ai publié, passer avec raison…). Le spike ne connaît que `open-url`, dont l'URL est absolue en `http` ou `https` ; les stories ajoutent leurs types en kebab-case (`published`, `moderation-removal`, `thread-add`, `thread-ignore`, `visit-done`, passage avec raison).
- `POST /api/tasks/{id}/results` : Claude Code dépose ce qu'il a fait dans le navigateur (fil lu, brouillon, version publiée relue, fils repérés d'une visite, kind `spotted`).
- `GET /api/tasks/{id}/results` : relecture des résultats, dans l'ordre de dépôt. Le spike et le squelette, sans tâche, clés sur l'identifiant de l'action ; à partir de `forum-reply`, `{id}` est un identifiant de tâche et le corps du dépôt nomme l'`actionId` auquel il répond.
- `GET /api/health` (`ninja-skeleton`) : 200 quand la base répond, 503 sinon ; seule route sans authentification en prod (`ninja-deploy`). Toute route `/api/*` inconnue répond 404 ; hors `/api`, le serveur sert l'UI construite.
- `GET /api/places/{id}` (`forum-reply`) : seule porte du verdict de lien d'un lieu, forum ou subreddit.
- `GET /api/style-examples?platform=` (`forum-reply`) : les exemples de style appartiennent à la plateforme, pas au site.
- Routes Reddit (`reddit-ratio`) : `GET` et `POST /api/reddit/account` (âge, karma, contrôle shadowban), `GET /api/reddit/subreddits` (ratio, règles, pause).
- Types de tâche de `source-visit` : `visit` et `reply`, alignés par designman sur `forum-reply` ; aucune route nouvelle figée.
- Le serveur lit une variable `HOST`, `127.0.0.1` par défaut ; l'image Docker fixe `HOST=0.0.0.0` et se lance avec `-p 127.0.0.1:8080:8080`, si bien que seul le port publié sur l'hôte reste sur la boucle locale. L'auth est en place depuis `ninja-deploy`.
- En prod, toutes les routes sauf `GET /api/health` exigent une authentification (`ninja-deploy`, livré) : Nicolas par un mot de passe échangé contre un cookie de session HttpOnly de 7 jours, une petite page de connexion du serveur, la SPA n'étant servie qu'après authentification ; Claude Code par un jeton Bearer, secret séparé.

## Fait

- 2026-12-03 — `action-loop-spike` : serveur minimal avec la boucle d'actions en long-poll, côté serveur livré et testé (53 tests verts), commit b3d5e4b. Le réveil réel de Claude Code et Chrome (AC-ACTIONLOOP-7) reste une QA manuelle de Nicolas.
- 2026-12-03 — `ninja-skeleton` : app `apps/ninja` avec packages `ui` et `server`, Postgres en docker-compose, Dockerfile, 127 tests verts, commit 3dbd69b. La QA manuelle AC-NINJASKELETON-1, AC-NINJASKELETON-4 et le cas Docker arrêté de AC-NINJASKELETON-7 reste à Nicolas (D27).
- 2026-12-03 — `forum-reply` : répondre à un fil de forum avec verdict de lien, brouillon, diff de la version publiée et exemples de style, 330 tests verts sur un Postgres de test, commit 8d2621b. `server/seed.json` est livré vide.
- 2026-12-04 — `source-visit` : visiter une source selon sa cadence, les fils repérés déposés par Claude Code (kind `spotted`) deviennent des tâches de réponse, 410 tests verts sur un Postgres de test, commit 80aa6b3. `server/seed.json` a `sources: []`.
- 2026-12-04 — `reddit-ratio` : ratio Reddit 1/15, pause d'un subreddit après un retrait de modération et en-tête du compte Reddit, 486 tests verts sur un Postgres de test, commit 0217540.
- 2026-12-04 — `ninja-deploy` : scripts de déploiement de `apps/ninja` et auth (mot de passe échangé contre un cookie de session, jeton Bearer pour Claude Code), 687 tests verts, commit 1ac9d25. Les scripts ne sont testés que sur des fakes : aucun déploiement réel n'a eu lieu.

## À faire

- QA manuelle de Nicolas : AC-ACTIONLOOP-7 de `action-loop-spike`, Claude Code se réveille sur le long-poll et ouvre une URL dans Chrome
- QA manuelle de Nicolas : AC-NINJASKELETON-1, AC-NINJASKELETON-4 et le cas Docker arrêté de AC-NINJASKELETON-7 de `ninja-skeleton`
- QA manuelle de Nicolas : `forum-reply`, les parties Claude in Chrome (lire un fil, ⌃O, relire la version publiée), la copie dans le presse-papiers et les raccourcis Ctrl, le parcours de l'UI dans un vrai navigateur
- QA manuelle de Nicolas : `source-visit`, Claude in Chrome (ouvrir les rubriques, lire les fils des 7 derniers jours d'un forum réel), réveil de Claude Code sur « lancer la visite », préchargement de la tâche suivante, UI dans un vrai navigateur
- Nicolas écrit les sites de `server/seed.json`, livré vide par `forum-reply`, et ses sources (`sources: []` dans `source-visit`)
- QA manuelle de Nicolas : `reddit-ratio`, Claude in Chrome (karma, règles, contrôle du shadowban, repérage d'un retrait) et la conformité visuelle avec la planche Reddit du canvas
- Étapes manuelles de Nicolas pour `ninja-deploy` (détail dans la story et `apps/ninja/README.md`) : vérifier le slug et le port dans le dépôt d'infra, créer la base Ninja et son paramètre SSM, le SecureString `ninja-auth`, le dépôt ECR, l'enregistrement DNS `ninja.robusta.build`, puis lancer le vrai `deploy.sh prod` et en faire la preuve, long-poll à travers Caddy compris
- story à écrire : `x-queue` — file X, après sa conception dans Claude Design ; après `forum-reply`

## Décisions structurantes

- 2026-12-03 — Ninja reste dans le monorepo pyramids, sous `apps/ninja`. Pourquoi : il est dédié à pyramids. Une app générique d'infra Robusta (visionneuse de base de données) est hors scope.
- 2026-12-03 — Une app, deux packages : `ui` (Vite et React, avec `packages/robusta-design-system`) et `server` (Fastify et Postgres) qui sert aussi l'UI construite ; une image Docker, une origine. Aucun module au départ. Pourquoi : BR-PYRAMID-12, la logique ne passe dans un module qu'avec un second consommateur.
- 2026-12-03 — Local d'abord, avec un script `yarn dev:ninja` et un Postgres en docker-compose, comme `apps/api`. Pourquoi : on valide l'usage sur la machine de Nicolas avant tout déploiement.
- 2026-12-03 — La prod est un conteneur Docker sur l'infra Robusta, par le chemin de `apps/api` (Dockerfile, ECR, `deploy/deploy.sh` par `aws ssm send-command`, `robusta-proxy-site` derrière Caddy). Pourquoi : un chemin de déploiement déjà en place.
- 2026-12-03 — Ni MCP ni Robusta Relay : REST seulement. L'agent qui pilote le navigateur est Claude Code avec Claude in Chrome. Pourquoi : le chat Claude Desktop ne peut pas se réveiller sur un événement.
- 2026-12-03 — Boucle d'actions par long-poll : l'UI poste les actions en REST, Claude Code garde un `curl` en arrière-plan sur `GET /api/actions?after=<id>`, se réveille quand il se termine, agit dans le navigateur et poste ses résultats en REST. Le serveur est la seule source de vérité ; le délai de réveil est masqué par le préchargement de la tâche suivante.
- 2026-12-03 — L'auth est obligatoire en prod : Nicolas seul, plus un jeton d'API pour Claude Code. Pourquoi : `apps/api` n'a aucune auth, et Ninja pilote des comptes réels sur des forums et Reddit.
- 2026-12-03 — Les pages cibles des sites se lisent dans leurs sitemaps publiés, jamais en important du code de site. Pourquoi : Ninja sert plusieurs sites sans dépendre d'aucun.
- 2026-12-03 — Le canvas Claude Design « Ninja » est la spécification de l'interface ; ses données sont fictives et ne sont jamais reprises.
- 2026-12-03 — Un spike ouvre l'epic, avant toute interface. Pourquoi : toute la valeur repose sur Claude Code qui se réveille sur un long-poll et pilote Chrome ; si cela échoue, le reste change.
- 2026-12-03 — L'écran X se conçoit dans Claude Design avant d'écrire `x-queue`, qui reste en dernière position. Pourquoi : le canvas est la spécification de l'interface, et X n'y a aucune planche (seulement une file de 14 posts candidats). Réf : Gap-NINJAOUTREACH-1
- 2026-12-03 — Claude Code écrit les brouillons de réponse dans sa session ; le serveur stocke les fiches de site et les exemples de style et les sert en REST, sans clé d'API Anthropic côté serveur. Pourquoi : Claude Code vient de lire le fil. Le « claude connecté · api ok » du prototype n'est pas repris. Réf : OQ-NINJAOUTREACH-2
- 2026-12-03 — La boucle d'actions se relit : `GET /api/tasks/{id}/results` rend les résultats déposés pour une action, dans l'ordre de dépôt, et `POST /api/actions` refuse un type inconnu ou une URL qui n'est pas en `http` ou `https`. Pourquoi : sans route de relecture, un résultat posté n'a aucune porte pour Nicolas ni pour un test. Réf : Gap-ACTIONLOOP-1
- 2026-12-03 — Tant que l'auth n'existe pas (spike et squelette), le serveur lit une variable `HOST`, `127.0.0.1` par défaut ; l'image Docker fixe `HOST=0.0.0.0` et se lance avec `-p 127.0.0.1:8080:8080`, donc seul le port publié sur l'hôte reste sur la boucle locale. Pourquoi : aucune auth ne protège l'API, elle vient avec `ninja-deploy` ; un conteneur qui écoute sur sa propre boucle locale reste inatteignable depuis l'hôte. Réf : OQ-ACTIONLOOP-6, Gap-NINJASKELETON-1
- 2026-12-03 — À partir de `forum-reply`, `/api/tasks/{id}/results` est clé sur un identifiant de tâche et le corps du dépôt nomme l'`actionId` auquel il répond ; le spike et le squelette, sans tâche, restent clés sur l'identifiant de l'action. Pourquoi : les résultats appartiennent à une tâche dès que les tâches existent. Réf : Gap-SOURCEVISIT-1, Gap-FORUMREPLY-1
- 2026-12-03 — `apps/ninja` a un seul manifeste, `apps/ninja/package.json` (`@robusta/ninja`) ; `ui/` et `server/` sont des packages, des dossiers avec leur tsconfig et leur point d'entrée, sans workspace yarn propre ; les workspaces de la racine ne changent pas. Pourquoi : un manifeste propre ferait d'eux des apps ou des modules, contre « une app, deux packages, aucun module » ; `--production` garde Vite et React hors de l'image du serveur. Réf : Gap-NINJASKELETON-1
- 2026-12-03 — Le ratio Reddit 1/15 se calcule côté serveur sur la confirmation `published` de `forum-reply`, et `GET /api/places/{id}` reste l'unique porte du verdict de lien, y compris pour un subreddit ; l'écran Reddit lit le même calcul. Pourquoi : un seul calcul, testable sans navigateur. Réf : Gap-REDDITRATIO-1
- 2026-12-03 — Une pause de subreddit naît de l'action `moderation-removal` : reprise à 14 jours par défaut, un retrait pendant la pause garde la date la plus lointaine, un shadowban détecté alerte sans couper la file. Pourquoi : un retrait de modération est un signal fort, la décision de couper reste à Nicolas. Réf : Gap-REDDITRATIO-2
- 2026-12-03 — Les tâches de `source-visit` prennent les noms de `forum-reply` : types `visit` et `reply`, actions en kebab-case, kind de résultat `spotted` ; designman les aligne, aucune route nouvelle n'est figée. Pourquoi : `source-visit` reprend la tâche, la file et le passage de `forum-reply`. Réf : Gap-SOURCEVISIT-1
- 2026-12-03 — `forum-reply` livre une tâche de réponse minimale, créée en collant l'URL d'un fil et en choisissant un site et un lieu ; la file est la liste des tâches ouvertes ; passer enregistre une raison. `source-visit` reprend la tâche, la file et le passage, et ajoute sa propre création de tâches. Pourquoi : `forum-reply` doit tourner seul. Réf : Gap-FORUMREPLY-1
- 2026-12-03 — Les sites et les lieux viennent d'un fichier de départ chargé au démarrage ; un lieu est créé à sa première tâche, depuis la lecture de la charte par Claude ; Nicolas corrige dans l'UI les compteurs de compte d'un lieu ; pas d'éditeur de sites. Pourquoi : le verdict de lien n'est honnête qu'avec des compteurs justes, et un éditeur dépasse le POC. Réf : Gap-FORUMREPLY-2
- 2026-12-03 — Les exemples de style appartiennent à la plateforme : `GET /api/style-examples?platform=`. Pourquoi : le ton d'un forum ou de Reddit ne dépend pas du site. Réf : OQ-FORUMREPLY-6
- 2026-12-03 — Ninja a son propre slug de proxy `ninja` et son port `127.0.0.1:7318`, que Nicolas vérifie dans le dépôt d'infra avant le premier déploiement ; jamais le slug `robusta-build`. Pourquoi : réutiliser le slug de l'API remplacerait son site. Réf : Gap-NINJADEPLOY-1
- 2026-12-03 — Ninja a sa base et son utilisateur sur le Postgres partagé, lus dans le paramètre SSM `/robusta-build/ninja-postgres` ; les créer est une étape manuelle de Nicolas. Pourquoi : pas de nouveau serveur, aucune table partagée avec api. Réf : OQ-NINJADEPLOY-2
- 2026-12-03 — Les deux secrets d'auth tiennent dans un seul SecureString SSM `/robusta-build/ninja-auth` ; le cookie de session dure 7 jours. Précise la décision d'auth de l'epic : un mot de passe échangé contre un cookie HttpOnly pour Nicolas, le jeton de Claude Code un secret Bearer séparé. Réf : OQ-NINJADEPLOY-3
- 2026-12-03 — `GET /api/health` n'est pas authentifié. Pourquoi : la supervision du conteneur doit l'atteindre sans secret. Réf : OQ-NINJADEPLOY-4
- 2026-12-03 — Une petite page de connexion du serveur ; la SPA n'est servie qu'après authentification. Réf : OQ-NINJADEPLOY-5

## Hors scope

- Le « ninja linking » en masse : aucun lien posé hors des règles du lieu.
- Une app générique d'infra Robusta (visionneuse de base de données).
- La publication automatique : Nicolas écrit et publie lui-même chaque texte.
- Un module partagé : aucun avant un second consommateur.
- Un serveur MCP et Robusta Relay.
