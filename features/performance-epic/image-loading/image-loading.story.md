# Story : Dimensionner et charger les images au bon moment

**Dernière mise à jour :** 2026-11-28
**Feature :** image-loading
**Infix :** IMAGELOADING
**Status :** ACTIVE

## Story

En tant que visiteur de robusta.build, je veux que seules les images visibles à l'arrivée soient téléchargées, à la taille où elles s'affichent, afin que la page RB Compound s'affiche plus vite et que le défilement ne charge rien de superflu.

## Contexte & objectif

La baseline de `performance-baseline` (`apps/robusta-build/README.md`, `## Performance`) : mascotte pmf servie en 720 px pour 478 affichés (ratio 1,51, verdict non concluant : confirmé à 2, écarté sous 1,25) ; score mobile 88-89, LCP d'environ 3,3 s ; 205,7 Ko d'images sur l'ancien CSS. Aucune image du site ne porte `loading`, `decoding` ni `fetchpriority`, sauf `ArticleView`. Le projet n'a pas d'optimiseur d'images : un asset se redimensionne à la source.

Le but : les images sous la ligne de flottaison se chargent à la demande, l'image de tête est prioritaire, la mascotte pmf est livrée en deux tailles, 560 px et 720 px, choisies par `srcset` et `sizes`. Seule la mascotte pmf reçoit une seconde taille ; les autres mascottes 720 × 720, non mesurées, suivent si une mesure les confirme. Le poids du wordmark SVG relève de `font-and-asset-weight` ; le fond de la bande pmf, de `pmf-background`.

## Acceptance Criteria

- AC-IMAGELOADING-1 : Given une page prérendue, dans les trois Locales (`en`, `fr`, `es`), When un visiteur arrive en haut de page, Then les images sous la ligne de flottaison ne sont pas téléchargées avant le défilement et portent `loading="lazy"` et `decoding="async"` dans le HTML prérendu : sur `/`, la mascotte de l'atelier, la capture du toit et la mascotte du flux ; sur `/rb-compound`, la mascotte pmf et la mascotte du flux des agents.
- AC-IMAGELOADING-2 : Given les pages `/` et `/rb-compound`, When elles s'affichent, Then sur `/rb-compound` aucune image n'est `fetchpriority="high"` ni lazy au-dessus de la ligne de flottaison (le haut de la page n'a aucune image) ; sur `/`, le billboard stonks porte `fetchpriority="high"` si Lighthouse le confirme comme candidat au LCP, et aucune autre image du site n'en porte.
- AC-IMAGELOADING-3 : Given la mascotte pmf, When `yarn measure` compare la largeur du fichier de `currentSrc` à sa largeur affichée, Then sur un viewport mobile le fichier servi est `niktux-gangster-560.webp`, de 560 px de côté, le ratio est inférieur à 1,25 (1,51 à la baseline), et `width` et `height` décrivent le fichier de repli.
- AC-IMAGELOADING-4 : Given la mesure rejouée sur la même machine, When `yarn measure` s'achève, Then le poids d'image du chargement initial est inférieur à celui de la série qui inclut la tuile pmf (`pmf-background`, même lot), le rapport nomme le commit qui porte les deux changements, et le score Lighthouse mobile n'est pas inférieur à 88 sur les trois Locales.
- AC-IMAGELOADING-5 : Given les cas limites, When ils sont rejoués, Then la bande pmf atteinte par une ancre ou un défilement rapide montre sa mascotte sans case vide visible (CLS inchangé) ; les images du haut de `/` (billboard stonks, mascotte du témoignage) restent eager et la mascotte du témoignage n'est pas modifiée ; une image lazy sans `width` ni `height` reste eager ou les reçoit, sans décalage de mise en page ; la mascotte pmf reste nette sur un écran 2x large, qui garde le 720 ; un navigateur sans JavaScript charge les images lazy normalement ; les textes `alt`, le wordmark et le CSS du canvas ne changent pas ; l'image de couverture de `ArticleView` garde son comportement.

## Boundaries

Aucune API entre l'app et le module ne change : `src/design-system/assets.ts` importe toujours les assets par leur chemin. Le fichier `niktux-gangster.webp` (720 px) de `packages/robusta-design-system/assets` reste intact à son chemin ; `niktux-gangster-560.webp` s'y ajoute, importé par `src/design-system/assets.ts` comme les autres assets, et le `<img>` de la mascotte pmf porte `srcset` et `sizes` ; le balisage `<img>` de `apps/robusta-build/src` gagne des attributs. `rb-compound.css` ne s'édite pas (copie verbatim du canvas).

## Documentation updates

- change `## Performance` in `apps/robusta-build/README.md` — why: ajouter le bloc de la mesure après correction, daté de son commit, sans toucher à la baseline
- change `apps/robusta-build/robusta-build.archi.md` — why: dire que les images sous la ligne de flottaison sont lazy et que la mascotte pmf est livrée en deux tailles par `srcset` et `sizes`, et que `yarn measure` lit la largeur du fichier de `currentSrc`
- change `packages/robusta-design-system/README.md` — why: la liste des assets nomme `niktux-gangster-560.webp`, variante 560 px de la mascotte pmf
- change `packages/robusta-design-system/design-system.archi.md` — why: la liste des assets sous `./assets/` nomme `niktux-gangster-560.webp`
- change `## Conventions` in `CLAUDE.md` — why: la règle des images de `apps/robusta-build` doit citer `loading`, `decoding` et `fetchpriority`

## Dependencies

- Dep 1 : aucune bloquante. `pmf-background` (même batch) change l'image de fond de la bande, pas la mascotte : les deux stories sont indépendantes, mais leurs mesures se lisent sur le même commit.
