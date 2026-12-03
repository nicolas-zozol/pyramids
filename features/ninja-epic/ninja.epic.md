---
lastUpdate: '2026-12-03'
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
- Auth obligatoire en prod : Nicolas seul, plus un jeton d'API pour Claude Code. `apps/api` n'a aucune auth, cette partie ne se copie pas.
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
  sites publiés ──(HTTP: sitemap)──→ app ninja [new: forum-reply]
  infra Robusta (ECR, SSM, Caddy) ──→ app ninja [new: ninja-deploy]
```

### HTTP API of app `ninja` — new

Seule porte de l'app pour l'UI et pour Claude Code. Les routes se précisent dans les stories ; la boucle d'actions est le contrat structurant.

- `GET /api/actions?after=<id>` : long-poll de Claude Code ; répond quand une action de Nicolas arrive, avec les actions d'identifiant supérieur à `after`.
- `POST /api/actions` : l'UI dépose une action de Nicolas (⌃O, tâche suivante, j'ai publié, passer avec raison…).
- `POST /api/tasks/{id}/results` : Claude Code dépose ce qu'il a fait dans le navigateur (fil lu, brouillon, version publiée relue).
- Toutes les routes exigent une authentification en prod : Nicolas, ou le jeton d'API de Claude Code.

## Fait

Rien de livré.

## À faire

- story à écrire : `action-loop-spike` — spike avant toute interface : la boucle de long-poll entre un serveur minimal et Claude Code, Claude Code qui se réveille et ouvre une URL dans Chrome
- story à écrire : `ninja-skeleton` — `apps/ninja`, packages `ui` et `server`, développement local avec Postgres en docker-compose, Dockerfile ; après `action-loop-spike`
- story à écrire : `forum-reply` — répondre à un fil de forum : règles de lien, brouillon, confirmation de publication, diff, exemple de style ; après `ninja-skeleton`
- story à écrire : `source-visit` — visiter une source, les fils trouvés deviennent des tâches ; après `forum-reply`
- story à écrire : `reddit-ratio` — Reddit : ratio 1/15, pause après modération ; après `forum-reply`
- story à écrire : `ninja-deploy` — déploiement sur l'infra Robusta avec auth ; après `ninja-skeleton`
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

## Hors scope

- Le « ninja linking » en masse : aucun lien posé hors des règles du lieu.
- Une app générique d'infra Robusta (visionneuse de base de données).
- La publication automatique : Nicolas écrit et publie lui-même chaque texte.
- Un module partagé : aucun avant un second consommateur.
- Un serveur MCP et Robusta Relay.
