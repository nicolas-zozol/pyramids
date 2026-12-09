---
lastUpdate: '2026-12-06'
feature: assets-package
infix: ASSETSPACKAGE
status: ACTIVE
dependsOn: games-app-skeleton
---

# Story : Le module assets, sons et crédits partagés des jeux

## Story

En tant qu'éditeur de robusta.build, je veux un module `packages/assets` qui reprend les musiques préparées dans `packages/music-assets`, avec leur catalogue, leur pipeline et leurs crédits, afin que les jeux de maths aillent chercher leurs sons au même endroit et que le dépôt reste léger.

## Contexte & objectif

`packages/music-assets` (non versionné, 154 Mo) a été commencé pour le jeu des suites : 8 morceaux CC0 d'OpenGameArt, un catalogue `sources.json`, `scripts/build.py` (ffmpeg, MP3 VBR V0, −14 LUFS), un `manifest.json` (durée, poids, sha256, volumes) et `CREDITS.md`. Les sources WAV et FLAC pèsent 130 Mo ; les mp3 produits, 24 Mo. La décision structurante de l'epic en fait `packages/assets`, premier contenu du module.

Cette story crée le workspace et y reprend ce contenu, sans changer le pipeline ni les morceaux. Elle suit OQ-ROBUSTAMATH-6 : sources lourdes hors git, catalogue, script, crédits et mp3 versionnés. Les images n'y entrent pas : aucun jeu n'a de fichier image, symetries dessine ses mascottes en SVG inline et le jeu des suites ses sprites en code ; ce qu'un seul jeu utilise reste à ce jeu (OQ-ROBUSTAMATH-5, BR-PYRAMID-12). Le module accueillera des images quand deux jeux en partageront.

Aucun jeu ne lit encore ces sons : l'app `games` ne les copie pas dans ses pages tant qu'un jeu ne les demande pas, et OQ-ROBUSTAMATH-4 réserve les mp3 externes aux jeux hébergés.

## Ce que le module fixe

- Un workspace `packages/assets` (`@robusta/assets`), dont le contenu vient de `packages/music-assets` : `sources.json`, `scripts/`, `CREDITS.md`, `dist/rock-8bits/` (mp3 et `manifest.json`).
- Une build et un test à la racine qui réussissent depuis un clean checkout (BR-PYRAMID-5) : ni ffmpeg, ni python, ni réseau, ni sources WAV. Elles vérifient le catalogue contre les mp3 et le manifeste.
- La régénération des mp3 reste une commande à part, qui demande ffmpeg et les sources.
- `.gitignore` ignore `dist` partout : une exception garde les mp3 du module versionnés, et `rock-8bits/` (sources) est ignoré.

## Acceptance Criteria

- AC-ASSETSPACKAGE-1 : Given un clean checkout de pyramids, When on installe puis lance la build et les tests de `packages/assets`, Then ils réussissent sans ffmpeg, sans python, sans réseau et sans le dossier des sources, et les 8 mp3 et leur manifeste sont présents.
- AC-ASSETSPACKAGE-2 : Given le catalogue du module, When un jeu demande le chemin d'un morceau (`alison-night`), Then il reçoit `rock-8bits/alison-night.mp3`, un fichier qui existe, et la liste des crédits donne pour chacun des 8 morceaux titre, auteur, licence et adresse d'origine.
- AC-ASSETSPACKAGE-3 : Given un morceau du catalogue sans mp3, un mp3 sans entrée de catalogue, ou un mp3 dont le sha256 diffère du manifeste, When on lance les tests, Then ils échouent en nommant le morceau.
- AC-ASSETSPACKAGE-4 : Given les sources et ffmpeg, When on régénère un morceau, Then son mp3 et son manifeste sont réécrits à −14 LUFS ; Given une source absente, When on lance la régénération, Then le script nomme le fichier manquant avec l'adresse du catalogue et sort en erreur, sans toucher aux mp3 en place.
- AC-ASSETSPACKAGE-5 : Given le dépôt après le commit de la story, When on liste les fichiers suivis par git, Then on y trouve le catalogue, les scripts, les crédits, les 8 mp3 et le manifeste, et aucune source WAV ou FLAC ; un clone ne pèse pas 130 Mo de plus.
- AC-ASSETSPACKAGE-6 : Given la reprise, When elle est faite, Then aucun morceau, crédit ou réglage de `packages/music-assets` n'est perdu, et le dossier `music-assets` n'existe plus comme workspace.
- AC-ASSETSPACKAGE-7 : Given les cas limites, When ils sont rejoués, Then un identifiant inconnu est refusé par le catalogue avec une erreur qui le nomme ; deux entrées de même identifiant ou une entrée sans licence ou sans auteur échouent aux tests ; une source déjà compressée est réencodée avec l'avertissement du README, comme aujourd'hui.

## Boundaries

Un seul bloc, repris de l'epic ; il ne change pas.

### library API of module `assets` — new

Client code: app `games`, module `games` (après `games-package`).

```ts
type Track, Credit

interface AssetCatalog {
  /** chemin du fichier publié, ex. rock-8bits/alison-night.mp3 ; erreur si l'id est inconnu */
  trackPath(id: string): string;
  credits(): Credit[];
}
```

## Documentation updates

- create `packages/assets/assets.archi.md` — why: catalogue, pipeline, règle de versionnement des sources.
- change `packages/assets/README.md` (repris de `music-assets`) — why: chemins du module, section Git tranchée au lieu des deux options.
- change `root.archi.md`, `README.md` et `CLAUDE.md` (liste des modules, commandes, exception de `.gitignore`) — why: le nouveau module.

## Open Questions & Gaps

- OQ-ASSETSPACKAGE-1 : Les mp3 versionnés restent-ils dans `dist/`, malgré l'ignorance de `dist` par le `.gitignore` racine, ou sous un autre nom de dossier ?
- Proposition: `dist/` garde son nom, avec une exception du `.gitignore` pour `packages/assets/dist/`.
- Rationale: OQ-ROBUSTAMATH-6 versionne « les mp3 de `dist/` » et le script écrit déjà là ; un renommage ne change rien d'observable.
- Rloq: false
- Resolution: lgtm (storyman)

## Dependencies

- `games-app-skeleton` : le workspace `apps/games` et la liste des workspaces à la racine.
- OQ-ROBUSTAMATH-6 : la règle de versionnement suit sa Proposition.
- La session qui a commencé `packages/music-assets` doit avoir fini avant la reprise du dossier (décisions structurantes de l'epic).
