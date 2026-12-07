---
lastUpdate: '2026-12-06'
feature: games-app-skeleton
infix: GAMESAPP
status: ACTIVE
---

# Story : Le squelette de l'app games et le déploiement de /math

## Story

En tant qu'éditeur de robusta.build, je veux une app `apps/games` qui se construit, se teste et se déploie sous `/math` depuis pyramids, afin d'y accueillir Symétrie Stars, puis les suites, sans toucher au site v2 ni aux crédits Netlify.

## Contexte & objectif

Les jeux de maths sont servis aujourd'hui par la machine Robusta (Caddy partagé, conteneur `math`) derrière la règle 200 forcée `/math/*` de `apps/robusta-build/netlify.toml`. Le déploiement part du dépôt `symetries` (`deploy/deploy.sh`, `deploy/machine.sh`, `deploy/math.caddy`). Cette story pose la coquille dans pyramids : le workspace, le dossier par jeu, la build, les tests et le déploiement. Elle suit OQ-ROBUSTAMATH-1 : la machine derrière le proxy actuel, `robusta-build` et Netlify inchangés.

Elle ne contient aucun jeu : un dossier de jeu minimal (page de contrôle) prouve la chaîne. Le code de Symétrie Stars arrive avec `symetries-import`. Tant que cet import n'est pas livré, le déploiement de production depuis pyramids ne part pas : `/math/symetries/` reste servi depuis le dépôt d'origine.

## Ce que le squelette fixe

- Un workspace `apps/games` (`@robusta/games`), un dossier par jeu, `/math/<jeu>/` pour adresse (Décisions structurantes de `math.epic.md`).
- Une commande de build et une de test à la racine, comme `build:robusta`, qui réussissent depuis un clean checkout (BR-PYRAMID-5).
- Un script de déploiement dans l'app, repris de `deploy/deploy.sh` et `deploy/machine.sh` du dépôt `symetries` : même machine, même conteneur `math`, mêmes versions gardées pour le retour arrière, vérification de la page en https.
- La règle d'ignorance de Netlify : un commit qui ne touche que `apps/games` ne déclenche pas de build (FIX-PYRAMID-3).

## Acceptance Criteria

- AC-GAMESAPP-1 : Given un clean checkout de pyramids, When on installe puis lance la build de `apps/games`, Then le dossier publiable contient une page par jeu sous `math/<jeu>/`, sans réseau ni fichier hors dépôt.
- AC-GAMESAPP-2 : Given le dossier de jeu minimal, When on lance les tests d'`apps/games`, Then ils passent et vérifient que la page est servie à l'adresse `/math/<jeu>/`.
- AC-GAMESAPP-3 : Given une build qui réussit, When on lance le déploiement vers la recette, Then la machine de recette sert la page sous `/math/<jeu>/` et le script le vérifie en https.
- AC-GAMESAPP-4 : Given une mise en ligne dont la vérification échoue, When le script conclut, Then la version précédente est servie de nouveau et le script sort en erreur.
- AC-GAMESAPP-5 : Given un commit qui ne touche que `apps/games`, When Netlify évalue sa règle d'ignorance, Then la build de `robusta-build` est sautée et aucun crédit n'est consommé ; un commit qui touche `robusta-build` la lance toujours.
- AC-GAMESAPP-6 : Given la règle 200 forcée `/math/*`, When `apps/games` est en place, Then `netlify.toml` et le site v2 sont inchangés, et `https://www.robusta.build/math/` répond comme avant.
- AC-GAMESAPP-7 : Given les cas limites, When ils sont rejoués, Then un déploiement de production avant `symetries-import` est refusé par le script ; un déploiement sur un arbre git modifié ou non poussé est refusé ; une machine qui n'est pas la seule instance étiquetée est refusée.

## Boundaries

Aucune API de bibliothèque : `packages/games` et `packages/assets` viennent après. Un seul bloc, l'adresse publique des pages.

### HTTP API of app `games` — new

- `GET /math/<jeu>/` : page statique du jeu, 200.
- `GET /math/` : réservée à `robusta-math-home` ; inchangée par cette story.
- Tout autre chemin sous `/math/` : 404, comme aujourd'hui.

## Documentation updates

- create `apps/games/games.archi.md` et `apps/games/README.md` — why: commandes, dossier par jeu, déploiement.
- change `root.archi.md`, `README.md` et `CLAUDE.md` (liste des apps, commandes) — why: la nouvelle app.
- change le commentaire `/math` de `apps/robusta-build/netlify.toml` et `robusta-build.archi.md` — why: la source du site math n'est plus le dépôt `symetries` (commentaire seul, la règle ne bouge pas ; à faire après la mise en ligne depuis pyramids).

## Dependencies

- OQ-ROBUSTAMATH-1 : la forme finale du déploiement suit sa Proposition.
- `symetries-import` lève AC-GAMESAPP-7 pour la production ; le squelette ne l'attend pas pour la recette.
