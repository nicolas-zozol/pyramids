# Epic : Performance de robusta.build v2

**Dernière mise à jour :** 2026-11-28
**Epic :** performance-epic
**Infix :** SITEPERFORMANCE
**Version :** V2

## Epic

En tant que visiteur de robusta.build, je veux que la page RB Compound s'affiche et défile sans à-coup, la bande pmf comprise, afin de lire le site sans le sentir ramer.

## Contexte & architecture cible

Constat de départ : la page `/rb-compound` (et ses versions `/fr`, `/es`) rame, surtout à l'arrivée sur la bande pmf. La story `performance-baseline` a mesuré la page (chiffres dans `apps/robusta-build/README.md`, `## Performance`) ; les verdicts figurent dans les décisions structurantes.

Hypothèses de départ, par poids supposé :

- Le fond de la bande pmf n'est pas une image : `.rb-pmf` empile quatre tuiles SVG en data URI, chacune un `feTurbulence` (`stitchTiles`), dont une de 1200 × 800 à 6 octaves. Le navigateur les rastérise sur le processeur à la première peinture de la bande, et à chaque repeinture ou redimensionnement. C'est la cause la plus probable du « chargement » du fond.
- La mascotte `niktux-gangster.webp` (76 KB, 720 × 720) s'affiche à 17 rem au plus : un fichier deux à trois fois trop grand. Aucune image du site ne porte `loading="lazy"`, `decoding="async"` ni `fetchpriority` (seul `ArticleView` en pose).
- `rb-compound.css` (93 KB à la source) et `sketch.css` (77 KB) bloquent le rendu sur toutes les pages, y compris celles qui n'utilisent pas la page RB Compound.
- JS de page statique : `index` (234 KB) et `preload-helper` (128 KB) sur des pages prérendues.
- Polices : Caveat (75 KB) et IBM Plex Sans italique (50 KB) sans `preload`; le wordmark SVG pèse 176 KB.

Contrainte structurante : `src/styles/rb-compound.css` est la copie verbatim de la feuille du canvas Claude Design. Il ne s'édite jamais dans le dépôt. Toute correction du fond pmf, ou du poids du CSS, est une demande à Claude Design (skill `claude-design`), puis une recopie. Les corrections de balisage, d'images, de polices et de JS se font dans le dépôt.

```
  mesure (story B1)
        │
        ├──→ pmf-fond : demande Claude Design ──→ recopie du CSS
        ├──→ images et polices : TSX + assets, dans le dépôt
        └──→ poids du CSS et du JS : dépôt, ou Claude Design pour le CSS
```

## Stories de l'epic

- [performance-baseline](performance-baseline/performance-baseline.story.md) — mesurer la page RB Compound et fixer les budgets (landed)
- `pmf-background` — remplacer le fond SVG bruité de la bande pmf (story à écrire)
- `image-loading` — dimensionner et charger les images au bon moment (story à écrire)
- `font-and-asset-weight` — polices, wordmark (story à écrire)
- `css-js-weight` — poids du CSS et du JS de chaque page (story à écrire)

## Boundaries

```
  Claude Design canvas ──(copie verbatim)──→ app robusta-build
                                             [modified: pmf-background,
                                              image-loading, css-js-weight,
                                              font-and-asset-weight]
  module robusta-design-system ──(library)─→ app robusta-build
  [modified: pmf-background, image-loading,
   font-and-asset-weight]
```

### library API of module `robusta-design-system` — modified

Les assets (mascottes, wordmark) et, si la demande à Claude Design l'accepte, une tuile de bruit prérendue. Aucune signature nouvelle : `src/design-system/assets.ts` de l'app continue d'importer les assets par leur chemin.

```ts
type AssetUrl = string

// src/design-system/assets.ts, app robusta-build
const pmfMascotSrc: AssetUrl
```

Les stories ne changent aucune autre API entre l'app et le module.

## Fait

- 2026-11-28 : `performance-baseline` livrée et validée (commit 09f8296) : commande de mesure, budgets et première baseline, chiffres dans `apps/robusta-build/README.md` `## Performance`. Lighthouse mobile 88-89 sur les deux CSS (budget 90 manqué). Aucune longue tâche de peinture sur la bande pmf, avec les bruits SVG comme avec la tuile. La tuile ajoute 366 KB d'image (total 458 → 824 KB).

## À faire

* Batch B2
    - [pmf-background](pmf-background/pmf-background.story.md) — story à écrire; demande à Claude Design envoyée et réponse portée dans l'arbre de travail, non commitée : `rb-compound.css` en version canvas `1795867022-5419`, `.rb-pmf` en `background-image: url("assets/pmf-dirt.webp")` (tuile 1280 × 1280, 366 KB, transparente, copiée verbatim dans `src/styles/assets/`); tests et build passent
    - [image-loading](image-loading/image-loading.story.md) — story à écrire

* Batch B3
    - [font-and-asset-weight](font-and-asset-weight/font-and-asset-weight.story.md) — story à écrire
    - [css-js-weight](css-js-weight/css-js-weight.story.md) — story à écrire; la part CSS passe par Claude Design

## Décisions structurantes

- 2026-11-28 : le fond de la bande pmf change de technique. Une seule tuile prérendue remplace les quatre bruits SVG `feTurbulence`, à l'aspect le plus proche du bruit d'origine. Les SVG ne reviennent que si la mesure innocente le fond (ex-OQ-SITEPERFORMANCE-1).
- 2026-11-28 : budget de la page RB Compound : Lighthouse mobile, performance de 90 ou plus, et aucune longue tâche de peinture sur la bande pmf au défilement (ex-OQ-SITEPERFORMANCE-2). La baseline mesure 88-89 : le budget de 90 est manqué sur les deux CSS, et reste la cible des stories de correction.
- 2026-11-28 : verdicts de `performance-baseline` sur les hypothèses. Fond pmf : non concluant, aucune longue tâche de peinture ni avec les bruits SVG ni avec la tuile, et la tuile coûte 366 KB d'image. Mascotte : non concluant. CSS bloquant : confirmé, FCP de 750 ms. JS statique : écarté, TBT de 0. Polices : confirmées, tout juste au seuil.

## Hors scope

- Un optimiseur d'images au build : le projet n'en a pas (CLAUDE.md), les assets se redimensionnent à la source.
- `apps/dakar` et ses packages.
- La mesure d'audience : voir `features/web-analytics-epic/`.
