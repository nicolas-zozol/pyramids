# Story : Dimensionner et charger les images au bon moment

**Dernière mise à jour :** 2026-11-28
**Feature :** image-loading
**Infix :** IMAGELOADING
**Status :** SUBMITTED (2026-11-28, commit 349b148)

## Story

En tant que visiteur de robusta.build, je veux que seules les images visibles à l'arrivée soient téléchargées, à la taille où elles s'affichent, afin que la page RB Compound s'affiche plus vite et que le défilement ne charge rien de superflu.

## Contexte & objectif

Les images sous la ligne de flottaison sont lazy, la mascotte pmf est livrée en 560 px et 720 px par `srcset` et `sizes`, et `yarn measure` lit la largeur du fichier de `currentSrc`. Mesure sur le commit 349b148 : score 89 (budget de 90 manqué), LCP 3169 ms, images 497,2 Ko, mascotte pmf à 1,17.

## Livré

### Exigences

- R-IMAGELOADING-01 : `.rb-pmf-tux` dans `RbcPmf.tsx` porte `src={pmfMascotSrc}`, `srcSet={pmfMascotSrcSet}`, `sizes="(min-width: 1024px) 24rem, 17rem"`, `loading="lazy"`, `decoding="async"`, et garde `width="720"` et `height="720"`, qui décrivent le fichier de repli.
- R-IMAGELOADING-02 : la mascotte du flux des agents (`.rb-flow-mascot`, `RbcTop.tsx`) porte `loading="lazy"` et `decoding="async"`.
- R-IMAGELOADING-03 : sur `/`, la mascotte de l'atelier (`WorkshopSection.tsx`), la capture du toit et la mascotte du flux (`HomeTop.tsx`) portent `loading="lazy"` et `decoding="async"`.
- R-IMAGELOADING-04 : le panneau stonks et la mascotte du témoignage restent eager, sans `loading` ni `decoding` ; la mascotte du témoignage n'est pas modifiée.
- R-IMAGELOADING-05 : le wordmark (en-tête et pied), la couverture de `ArticleView`, les textes `alt` et `rb-compound.css` ne changent pas.
- R-IMAGELOADING-06 : le HTML prérendu ne contient aucun `<link rel="preload" as="image">` vers une image lazy, dans les trois Locales.
- R-IMAGELOADING-21 : avant le code, une passe Lighthouse mobile (12.8.2, déjà installé) sur `/` de la build de production servie en local nomme l'élément LCP. Si c'est le panneau stonks, son `<img>` reçoit `fetchPriority="high"` ; sinon aucune image n'en reçoit. Le résultat figure dans le bloc du README de R-IMAGELOADING-81.
- R-IMAGELOADING-22 : aucune autre image du site ne porte `fetchpriority` ; aucune image de `/rb-compound` n'en porte.
- R-IMAGELOADING-41 : `packages/robusta-design-system/assets/niktux-gangster-560.webp` est ajouté : WebP 560 × 560 avec alpha, réduit depuis `niktux-gangster.webp` par la commande `cwebp` des Technical Constraints. `niktux-gangster.webp` reste 720 × 720, octet pour octet.
- R-IMAGELOADING-42 : `packages/robusta-design-system/package.json` exporte `./assets/niktux-gangster-560.webp` ; `apps/robusta-build/src/design-system/assets.ts` expose `pmfMascotSrcSet`, le 560 en `560w` puis le 720 en `720w`. `pmfMascotSrc` ne change pas.
- R-IMAGELOADING-61 : les specs qui figent le balisage exact d'une image (`LandingPage.spec.tsx`, `RbCompoundPage.spec.tsx`) suivent les nouveaux attributs. Une spec vérifie, dans les trois Locales, la présence de `loading="lazy"` et `decoding="async"` sur les cinq images de R-IMAGELOADING-01 à 03 et leur absence sur celles de R-IMAGELOADING-04, le `srcset` et le `sizes` de R-IMAGELOADING-01, et R-IMAGELOADING-06.
- R-IMAGELOADING-81 : `yarn measure --css <commit de pmf-background>` tourne sur la build du commit qui porte image-loading, l'arbre de `apps/robusta-build` propre : la série de référence inclut la tuile pmf, l'en-tête de la série courante nomme le commit qui porte les deux changements. Un bloc nouveau de `## Performance` du README, daté de ce commit, consigne la mesure ; la baseline ne change pas. Les options de `yarn measure` et le format de son rapport ne changent pas.
- R-IMAGELOADING-82 : `measure-performance.mjs` lit `servedPx` comme la largeur en pixels du fichier de `currentSrc`, et non plus `naturalWidth`. Pour une image sans `srcset`, la valeur ne change pas.

### Critères d'acceptation

- AC-IMAGELOADING-1 : Given une page prérendue, dans les trois Locales (`en`, `fr`, `es`), When un visiteur arrive en haut de page, Then les images sous la ligne de flottaison ne sont pas téléchargées avant le défilement et portent `loading="lazy"` et `decoding="async"` dans le HTML prérendu : sur `/`, la mascotte de l'atelier, la capture du toit et la mascotte du flux ; sur `/rb-compound`, la mascotte pmf et la mascotte du flux des agents.
- AC-IMAGELOADING-2 : Given les pages `/` et `/rb-compound`, When elles s'affichent, Then sur `/rb-compound` aucune image n'est `fetchpriority="high"` ni lazy au-dessus de la ligne de flottaison (le haut de la page n'a aucune image) ; sur `/`, le billboard stonks porte `fetchpriority="high"` si Lighthouse le confirme comme candidat au LCP, et aucune autre image du site n'en porte.
- AC-IMAGELOADING-3 : Given la mascotte pmf, When `yarn measure` compare la largeur du fichier de `currentSrc` à sa largeur affichée, Then sur un viewport mobile le fichier servi est `niktux-gangster-560.webp`, de 560 px de côté, le ratio est inférieur à 1,25 (1,51 à la baseline), et `width` et `height` décrivent le fichier de repli.
- AC-IMAGELOADING-4 : Given la mesure rejouée sur la même machine, When `yarn measure` s'achève, Then le poids d'image du chargement initial est inférieur à celui de la série qui inclut la tuile pmf (`pmf-background`, même lot), le rapport nomme le commit qui porte les deux changements, et le score Lighthouse mobile n'est pas inférieur à 88 sur les trois Locales.
- AC-IMAGELOADING-5 : Given les cas limites, When ils sont rejoués, Then la bande pmf atteinte par une ancre ou un défilement rapide montre sa mascotte sans case vide visible (CLS inchangé) ; les images du haut de `/` (billboard stonks, mascotte du témoignage) restent eager et la mascotte du témoignage n'est pas modifiée ; une image lazy sans `width` ni `height` reste eager ou les reçoit, sans décalage de mise en page ; la mascotte pmf reste nette sur un écran 2x large, qui garde le 720 ; un navigateur sans JavaScript charge les images lazy normalement ; les textes `alt`, le wordmark et le CSS du canvas ne changent pas ; l'image de couverture de `ArticleView` garde son comportement.

## Boundaries

Aucune API entre l'app et le module ne change. `niktux-gangster.webp` (720 px) reste intact ; `niktux-gangster-560.webp` s'ajoute dans `packages/robusta-design-system/assets`, exporté par `package.json` et importé par `src/design-system/assets.ts`, qui expose `pmfMascotSrcSet` (560w puis 720w). Le `<img>` de la mascotte pmf porte `srcset` et `sizes` ; le balisage `<img>` de `apps/robusta-build/src` gagne `loading` et `decoding`. `rb-compound.css` n'est pas édité.

## Décisions

- 2026-11-28 — aucune image ne reçoit `fetchpriority` : Lighthouse nomme le LCP de `/` un texte (`figure.sk-testimonial`), pas le billboard stonks. Pourquoi : AC-IMAGELOADING-2 ne l'accorde qu'au candidat LCP.
- 2026-11-28 — mesure sur le code du commit 349b148 avec `yarn measure --css 14118d5` : score 88 → 89 sur en/fr/es, LCP 3306 → 3169 ms, images 572 → 497,2 Ko, total 824,7 → 750,1 Ko, CLS 0,001, mascotte servie à 560 pour 478 affichés (ratio 1,17, verdict écarté). Le budget de 90 reste manqué, le budget de longue peinture est tenu.
- 2026-11-28 — les contrôles visuels d'AC-IMAGELOADING-5 (ancre `#pmf`, écran 2x large qui charge le 720) restent à la QA de l'utilisateur.

## Documentation updates

- changed `## Performance` in `apps/robusta-build/README.md` — bloc `Image loading (349b148)`, baseline intacte
- changed `apps/robusta-build/robusta-build.archi.md` — images lazy, `srcset` de la mascotte pmf, `servedPx`
- changed `packages/robusta-design-system/README.md` — `niktux-gangster-560.webp`
- changed `packages/robusta-design-system/design-system.archi.md` — `niktux-gangster-560.webp`
- change `## Conventions` in `CLAUDE.md` — la règle des images de `apps/robusta-build` doit citer `loading`, `decoding` et `fetchpriority` (hand-off : le CLAUDE.md racine n'est pas écrit par la clôture)

## Dependencies

- Dep 1 : `pmf-background` (même batch), indépendante, mesures lues sur le même commit — lifted
