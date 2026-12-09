---
lastUpdate: '2026-12-06'
feature: suites-import
infix: SUITESIMPORT
status: ACTIVE
dependsOn: games-package
---

# Story : Le jeu des suites dans apps/games, servi sous /math/suites/

## Story

En tant qu'éditeur de robusta.build, je veux le jeu N+1 — Album Récurrence dans `apps/games/suites`, avec ses 8 mp3 pris dans `packages/assets`, servi sous `/math/suites/`, afin qu'il vive dans pyramids sans changer pour le joueur et que les stories de relecture et de SEO aient un dépôt où travailler.

## Contexte & objectif

Le jeu n'existe aujourd'hui que comme artefact claude.ai : un `index.html` de 187 Ko, en français seul, 10 pistes (une par mini-jeu) plus une finale à deux joueurs, sauvegarde dans `localStorage` sous `nplus1-album1-v2`, musique générée par Web Audio et 8 mp3 lus depuis `music/`. Cette story l'importe tel quel, comme `symetries-import` l'a fait pour Symétrie Stars : la migration ne change ni les règles, ni l'apparence, ni les données d'un joueur. Noms, programme, SEO et consommation de `packages/games` viennent dans les stories suivantes de l'epic.

Source de l'import : l'artefact lui-même, https://claude.ai/artifact/RwpxS16G4HHUyfcpJh5jxL, version 1796474336-9faf, dont l'`index.html` a pour sha256 `03e24469aca23911d982c657fa84a46b975865d1ca7ad386b378d7e51ace3bff`. Une copie dans un dossier temporaire de la machine n'est pas une source : l'import relit l'artefact et vérifie ce sha256 avant d'écrire quoi que ce soit. Après l'import le dépôt fait foi et l'artefact est figé (OQ-SUITESALBUM-1).

Les mp3 ne sont plus ceux de l'artefact (≈ 26 Mo) mais ceux de `packages/assets` (24 Mo, normalisés à −14 LUFS) : une seule source des sons et de leurs licences (OQ-ROBUSTAMATH-6). Le volume peut donc différer légèrement de l'artefact.

## Ce que l'import fixe

- Le jeu est le dossier `apps/games/suites`. Son `index.html` est d'abord commité tel que l'artefact le livre, puis modifié par des commits à part : le diff dit ce que l'import change.
- Page publiée : un seul `index.html`, JS et CSS en ligne, produit par la build (OQ-SUITESALBUM-6). Les mp3 sont copiés par la build depuis `packages/assets`, d'après l'identifiant de chaque morceau, vers `math/suites/music/<id>.mp3` : le jeu continue de lire `music/<id>.mp3`, son code ne change pas.
- La clé `nplus1-album1-v2` ne change pas.
- Le jeu garde son moteur musical, ses sprites, ses scènes et son interpréteur Python (décisions de l'epic). Il ne lit pas `packages/games`.
- Les polices restent chargées depuis Google Fonts ; l'autohébergement (OQ-SUITESALBUM-5) est fait par `suites-seo`.
- Mise en ligne : le script d'`apps/games` de `games-app-skeleton`, machine Robusta derrière le proxy Netlify actuel, sans toucher à `netlify.toml` (OQ-ROBUSTAMATH-1).
- Tant que `suites-naming-review` n'est pas livrée, la page publiée porte `noindex` ; ce balisage vient de la build, pas du fichier source (OQ-SUITESIMPORT-1).

## Acceptance Criteria

- AC-SUITESIMPORT-1 : Given l'artefact en version 1796474336-9faf, When on l'importe, Then le sha256 de son `index.html` est vérifié contre `03e24469…ce3bff` avant l'écriture, et le premier commit du jeu contient ce fichier octet pour octet ; Given un sha256 différent, Then l'import s'arrête et nomme l'écart.
- AC-SUITESIMPORT-2 : Given un clean checkout de pyramids, When on installe puis lance la build d'`apps/games`, Then `math/suites/` contient un `index.html` autonome (JS et CSS en ligne) et les 8 mp3 de `packages/assets` dans `music/`, sans réseau ni fichier hors dépôt ; Given un mp3 du catalogue absent ou de sha256 différent du manifeste, Then la build échoue en nommant le morceau.
- AC-SUITESIMPORT-3 : Given le jeu servi sous `/math/suites/`, When un parcours de fumée lance chacune des 10 pistes et la finale à deux joueurs, joue quelques actions et ouvre l'écran de fin ou de résultat, Then aucune erreur de page n'est levée et aucune requête locale (page, mp3) ne renvoie une erreur.
- AC-SUITESIMPORT-4 : Given une sauvegarde écrite sous `nplus1-album1-v2` par l'artefact, When le joueur ouvre le jeu importé, Then sa progression est restaurée à l'identique et la clé est inchangée ; Given symetries ouvert sur la même origine, Then ni l'un ni l'autre n'écrase les clés de l'autre.
- AC-SUITESIMPORT-5 : Given l'écran des crédits du jeu, When on le compare à `AssetCatalog.credits()`, Then chacun des 8 morceaux y figure avec titre et auteur ; un morceau du catalogue absent de l'écran fait échouer les tests.
- AC-SUITESIMPORT-6 : Given une build qui réussit, When on déploie vers la recette puis en production, Then la page répond en 200 en https sous `/math/suites/` avec `lang="fr"` et `noindex`, `/math/suites` (sans barre) renvoie vers `/math/suites/`, `/math/` et `/math/symetries/` répondent comme avant, et `netlify.toml` est inchangé.
- AC-SUITESIMPORT-7 : Given les cas limites, When ils sont rejoués, Then un navigateur sans Web Audio, un `localStorage` qui lève une exception, Google Fonts injoignable, un mp3 en 404 et la page ouverte sans aucun toucher laissent le jeu jouable sans plantage ; une partie en mode privé ne garde pas sa progression, sans message d'erreur.

## Boundaries

Aucune API de bibliothèque ne change : le jeu lit `AssetCatalog` à la build seulement, et ne lit pas `packages/games`. Un seul bloc, l'adresse publique des pages.

### HTTP API of app `games` — modified

- `GET /math/suites/` : le jeu, une seule page en français, `lang="fr"`, sans hreflang, `noindex` jusqu'à `suites-seo`.
- `GET /math/suites/music/<id>.mp3` : les 8 morceaux, `<id>` parmi `alison-night`, `bit-forest-dark`, `boss-battle-6-metal`, `chiptuned-rock`, `extraterrestrial-trials`, `i-am-not-trash`, `last-stand-lets-go`, `rb-rock-fusion`.
- `GET /math/` et `/math/symetries/…` : inchangés.

Build, côté client code d'`apps/games` :

```ts
import { catalog } from '@robusta/assets';

// copie rock-8bits/<id>.mp3 vers math/suites/music/<id>.mp3
for (const id of SUITES_TRACKS) copy(catalog.trackPath(id), `music/${id}.mp3`);
```

## Open Questions & Gaps

### Open Questions

- OQ-SUITESIMPORT-1: La page est-elle mise en ligne avec `noindex` jusqu'à `suites-naming-review`, ou sans, avec les noms de jeux connus (Wordle, Space Invaders, Ace Attorney…) de l'artefact ?
- Proposition: avec `noindex`, sans lien depuis la home ni le sitemap ; `suites-seo` le retire.
- Rationale: OQ-SUITESALBUM-2 ne veut aucun nom de jeu existant sur une page indexable, et l'import ne change pas le jeu ; `noindex` ajouté par la build évite d'indexer ces noms en attendant, et coûte une ligne.
- Rloq: true
- Resolution:

## Documentation updates

- create `apps/games/suites/suites.archi.md` — why: source de l'import, build en fichier unique, lecture des mp3 par le catalogue, clé de sauvegarde.
- change `apps/games/games.archi.md` et `apps/games/README.md` — why: le deuxième jeu, ses commandes de build et de test.
- change `packages/assets/assets.archi.md` — why: `apps/games` lit le catalogue à la build pour les suites.
- change `root.archi.md`, `README.md` et `CLAUDE.md` — why: liste des jeux et chemin `/math/suites/`.
- change `suites.epic.md` (Boundaries de `assets`) — why: aucun type nouveau, ni changement de l'API ; `epicman update`.

## Dependencies

- `games-package` : attente de l'epic (`suites.epic.md`). Le jeu ne lit pas ce module ; seuls `games-app-skeleton` (build, déploiement, tests) et `assets-package` (les 8 mp3, le catalogue) sont nécessaires au code.
- OQ-SUITESALBUM-1 : le dépôt est la source de vérité, l'artefact est figé à l'import.
- OQ-SUITESALBUM-5 et 6, OQ-ROBUSTAMATH-1, 2, 4 et 6 : suivies sans être rouvertes.
- `symetries-import` : lève le refus de production de `games-app-skeleton` (AC-GAMESAPP-7).
