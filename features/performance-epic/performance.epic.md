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
- [pmf-background](pmf-background/pmf-background.story.md) — remplacer le fond SVG bruité de la bande pmf (submitted)
- [image-loading](image-loading/image-loading.story.md) — dimensionner et charger les images au bon moment (submitted)
- [font-and-asset-weight](font-and-asset-weight/font-and-asset-weight.story.md) — précharger la police du corps, alléger le wordmark (submitted)
- [css-js-weight](css-js-weight/css-js-weight.story.md) — poids du CSS et du JS de chaque page (en cours)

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
- 2026-11-28 : `pmf-background` livrée et validée (commit 14118d5) : port de la tuile Claude Design `pmf-dirt.webp`, bande pmf posée sur la tuile prérendue du canvas. Mesure en/fr/es : Lighthouse mobile 88, LCP environ 3306 ms, aucune longue tâche de peinture. Poids d'image 205,7 → 572 KB. AC-2 et le recadrage à 390 px de AC-6 restent à la QA de l'utilisateur.

- 2026-11-28 : `image-loading` livrée et validée (commit 349b148) : images sous le pli chargées en lazy, mascotte pmf servie à 560 px. Mesure `yarn measure --css 14118d5` en/fr/es : Lighthouse mobile 88 → 89 (budget 90 toujours manqué), LCP 3306 → 3169 ms, poids d'image 572 → 497,2 KB, total 824,7 → 750,1 KB, CLS 0,001, budget de longue tâche de peinture tenu. AC-5 (ancre `#pmf`, écran large 2x qui charge le 720) reste à la QA de l'utilisateur.
- 2026-11-28 : `font-and-asset-weight` livrée et validée (commit b60d867) : IBM Plex Sans normale préchargée depuis la route racine, wordmark 176 385 → 68 342 octets (svgo précision 1, écart de pixels 0,0066 % en 1x, 0,0059 % en 2x), `yarn measure` corrigé (police préchargée comptée une fois, verdict fr NaN). Mesure `--css 14118d5` : Lighthouse mobile en 90, fr 92, es 93 (budget 90 tenu), LCP environ 2,9-3,1 s, polices + wordmark 114,3 KB, total environ 788 → 714 KB.

## À faire

* Batch B2
    - QA utilisateur de `pmf-background` : AC-2 et le recadrage à 390 px de AC-6, laissés à l'utilisateur
    - QA utilisateur de `image-loading` : AC-5, ancre `#pmf` et écran large 2x qui charge le 720, laissés à l'utilisateur

* Batch B3
    - [css-js-weight](css-js-weight/css-js-weight.story.md) — story écrite, design APPROVED (044153c), implémentation commencée, non soumise. Faite (8378386) : `check-page-assets.mjs` dans le build, README `### Scripts over 100 KB`, prompt `prompt-design-css-split-2026-11-28.md` à Claude Design. En attente de la réponse de Claude Design : recopie des deux feuilles, feuille des sections dans les deux têtes de page, mesure, AC-1, 2, 5, 6

## Décisions structurantes

- 2026-11-28 : le fond de la bande pmf change de technique. Une seule tuile prérendue remplace les quatre bruits SVG `feTurbulence`, à l'aspect le plus proche du bruit d'origine. Les SVG ne reviennent que si la mesure innocente le fond (ex-OQ-SITEPERFORMANCE-1).
- 2026-11-28 : budget de la page RB Compound : Lighthouse mobile, performance de 90 ou plus, et aucune longue tâche de peinture sur la bande pmf au défilement (ex-OQ-SITEPERFORMANCE-2). La baseline mesure 88-89 : le budget de 90 est manqué sur les deux CSS, et reste la cible des stories de correction.
- 2026-11-28 : le budget de 90 reste manqué après `pmf-background` (88 sur en/fr/es) : le fond pmf n'était pas la cause du score, la cible passe aux stories suivantes.
- 2026-11-28 : verdicts de `performance-baseline` sur les hypothèses. Fond pmf : non concluant, aucune longue tâche de peinture ni avec les bruits SVG ni avec la tuile, et la tuile coûte 366 KB d'image. Mascotte : non concluant. CSS bloquant : confirmé, FCP de 750 ms. JS statique : écarté, TBT de 0. Polices : confirmées, tout juste au seuil.

- 2026-11-28 : verdict de `image-loading` sur la mascotte : écarté. Servie à 560 px pour 478 affichés (ratio 1,17), elle n'explique pas le score. Le LCP Lighthouse de `/` est un texte (`figure.sk-testimonial`) : aucune image ne reçoit `fetchpriority`. Le score de 89 reste à gagner côté CSS et polices.

- 2026-11-28 : verdict de `font-and-asset-weight` sur les polices et le wordmark : non concluant. Polices + wordmark pèsent 114,3 KB, sous le seuil de 150 KB. Le budget de 90 est tenu (en 90, fr 92, es 93) : il reste à confirmer sur `css-js-weight`.
- 2026-11-28 : après `font-and-asset-weight`, le score Lighthouse mobile est de 90 à 93 sur les trois Locales : le budget de 90 est tenu.

## Hors scope

- Un optimiseur d'images au build : le projet n'en a pas (CLAUDE.md), les assets se redimensionnent à la source.
- `apps/dakar` et ses packages.
- La mesure d'audience : voir `features/web-analytics-epic/`.
