# Design: Dimensionner et charger les images au bon moment

**Last update:** 2026-11-28
**Feature:** image-loading
**Infix:** IMAGELOADING
**Status:** APPROVED (2026-11-28 — validated by boss atw)
**Sources:** [story](image-loading.story.md), [brainstorm](image-loading.brainstorm.md), [epic](../performance.epic.md)

## Goal

Cinq `<img>` sous la ligne de flottaison de `/` et `/rb-compound` gagnent `loading="lazy"` et `decoding="async"`, ce qui retire aussi le `<link rel="preload" as="image">` que React émet pour elles dans le `<head>`. Le panneau stonks de `/` reçoit `fetchpriority="high"` seulement si Lighthouse le nomme élément LCP. La mascotte pmf est servie en deux tailles par `srcset` et `sizes` : un fichier 560 × 560 ajouté pour le mobile, le 720 × 720 actuel gardé pour l'écran 2x large. Le pourquoi : [story](image-loading.story.md).

## Boundaries

Aucune signature existante ne change. Le module `robusta-design-system` exporte un asset de plus ; le package `design-system` de l'app `robusta-build` expose le `srcset` de la mascotte pmf ; l'app change le balisage de deux packages et la lecture de sa mesure.

```
  Arrow = depends on, from client code to the API it uses.
  Zoom: apps and modules.

  app robusta-build [modified]
        │
        │ library: @robusta/pyramids-design-system/assets/niktux-gangster.webp
        │          @robusta/pyramids-design-system/assets/niktux-gangster-560.webp
        ↓
  module robusta-design-system [modified]
```

### library API of module `robusta-design-system` — modified

`packages/robusta-design-system/package.json` gagne l'export `./assets/niktux-gangster-560.webp`, écrit comme les autres assets. L'export `./assets/niktux-gangster.webp` et son fichier 720 × 720 ne changent pas. Les deux fichiers sont des WebP carrés avec alpha, même image.

### library API of package `design-system` in app `robusta-build` — modified

Client code : package `rb-compound` de l'app `robusta-build`.

```ts
type AssetUrl = string // l'URL hachée que Vite publie

// apps/robusta-build/src/design-system/assets.ts
const pmfMascotSrc: AssetUrl     // inchangé : niktux-gangster.webp, 720
/** "<url 560> 560w, <url 720> 720w" */
const pmfMascotSrcSet: string    // nouveau
```

Client code, `RbcPmf.tsx` :

```tsx
import { pmfMascotSrc, pmfMascotSrcSet } from '../design-system/assets.ts';

<img className="rb-pmf-tux" src={pmfMascotSrc} srcSet={pmfMascotSrcSet}
  sizes="(min-width: 1024px) 24rem, 17rem" width="720" height="720"
  loading="lazy" decoding="async" alt={pmf.mascotAlt} />
```

Garanties :

- `sizes` reprend les deux largeurs que `rb-compound.css` donne à `.rb-pmf-tux` : `17rem` au plus, `24rem` dans un conteneur `rb-sec` de 1024 px ou plus.
- `width` et `height` décrivent le fichier de repli de `src`, le 720, et ne changent pas ; les deux fichiers étant carrés, la boîte réservée est la même quel que soit le fichier choisi.

### Balisage des packages `landing` et `rb-compound` de l'app `robusta-build` — modified

Code interne, sans API ; c'est le contrat que les specs et le HTML prérendu vérifient. Props JSX ajoutées, les autres attributs inchangés :

```
/ (landing)
  WorkshopSection.tsx  presentationMascotSrc     + loading="lazy" decoding="async"
  HomeTop.tsx          rooftopShotSrcs[0]        + loading="lazy" decoding="async"
  HomeTop.tsx          .rb-flow-mascot           + loading="lazy" decoding="async"
  HomeTop.tsx          stonksBillboardSrc        + fetchPriority="high", seulement si R-IMAGELOADING-21 le nomme
  HomeTop.tsx          .sk-testimonial-niktux    inchangé, eager
/rb-compound (rb-compound)
  RbcTop.tsx           .rb-flow-mascot           + loading="lazy" decoding="async"
  RbcPmf.tsx           .rb-pmf-tux               + srcSet sizes loading="lazy" decoding="async"
partout
  Header.tsx .rb-logo-word, BrandLogo du pied, ArticleView   inchangés
```

Garanties :

- Une image lazy porte `width` et `height` : les cinq en ont déjà.
- Une image au-dessus de la ligne de flottaison n'est jamais lazy.
- Au plus une image du site porte `fetchpriority="high"`, sur `/`.

### Lecture des images de `yarn measure`, `scripts/measure-performance.mjs` de l'app `robusta-build` — modified

Code interne ; les options de la commande et le format du rapport ne changent pas. `servedPx` devient la largeur en pixels du fichier désigné par `currentSrc`, et non plus `naturalWidth`. Pour une image sans `srcset`, les deux valeurs sont égales : la baseline et les séries déjà consignées restent comparables.

## Technical Constraints

- React 19.1, rendu serveur : chaque `<img>` non lazy reçoit un `<link rel="preload" as="image">` dans le `<head>` du HTML prérendu (constaté dans `dist/client/rb-compound.html`, mascotte pmf comprise). Ce preload télécharge l'image quel que soit son `loading`. `loading="lazy"` le supprime ; `fetchPriority="high"` le passe en `fetchpriority="high"`. Props JSX en camelCase : `loading`, `decoding`, `fetchPriority`, `srcSet`.
- Lazy natif, sans JavaScript ajouté. Chrome commence le chargement à une distance de la vue (1250 px en 4G, 2500 px en connexion lente) : une image proche du bas de la première vue peut se charger sans défilement. AC-IMAGELOADING-1 se vérifie par les attributs et l'absence de preload, et par la liste réseau de Lighthouse pour la mascotte pmf. Script désactivé, les navigateurs ne diffèrent pas le chargement : les images lazy se chargent normalement.
- `rb-compound.css` ne s'édite pas. Il fixe `.rb-pmf-tux` à `width: min(72%, 17rem); height: auto`, et à `min(100%, 24rem)` dans un conteneur `rb-sec` de 1024 px ou plus. Avec les attributs `width`/`height`, la boîte est réservée avant le chargement : CLS inchangé.
- `sizes` n'accepte que des media queries, le CSS lit une container query. La section `rb-sec` de la bande pmf couvre la largeur de la page : les deux seuils ne s'écartent que de la largeur d'une barre de défilement, où le navigateur prend au pire le fichier 720.
- Choix du fichier : le navigateur prend le plus petit candidat qui couvre `sizes` × densité de l'écran. Mesure (412 px, DPR 1,75) : 17rem × 1,75 = 476 → 560, ratio 560 / 478 ≈ 1,17. Écran 2x étroit : 544 → 560. Écran 1x large : 384 → 560. Écran 2x large : 768 → 720, comme aujourd'hui.
- Avec un `srcset` en descripteurs `w`, `naturalWidth` rend la largeur corrigée par la densité du candidat (spec HTML) : environ 272 pour le fichier 560 dans la vue de la mesure, et non 560. D'où la lecture par le fichier de `currentSrc`.
- `yarn measure` lit la mascotte (`.rb-pmf-tux`) après l'entrée de la bande pmf dans la vue plus une seconde, en DPR 1,75 : l'image lazy est chargée à ce moment. Un `servedPx` de 0 signale une lecture faite avant le chargement, pas une mascotte réduite. Chaque passe lance un navigateur neuf, sans cache : il ne réutilise pas un 720 déjà chargé. Lighthouse ne défile pas : une image lazy hors du seuil de sa vue de 823 px sort du poids d'image du chargement initial.
- Redimensionnement unique, hors build : `cwebp` 1.6.0 (installé), `cwebp -q 85 -alpha_q 100 -resize 560 560`, depuis le fichier 720 × 720 ; avec perte, alpha sans perte, aucune source PNG n'existe. Rien n'entre dans les dépendances.

## Requirements

Balisage :

- R-IMAGELOADING-01: `.rb-pmf-tux` dans `RbcPmf.tsx` porte `src={pmfMascotSrc}`, `srcSet={pmfMascotSrcSet}`, `sizes="(min-width: 1024px) 24rem, 17rem"`, `loading="lazy"`, `decoding="async"`, et garde `width="720"` et `height="720"`, qui décrivent le fichier de repli.
- R-IMAGELOADING-02: la mascotte du flux des agents (`.rb-flow-mascot`, `RbcTop.tsx`) porte `loading="lazy"` et `decoding="async"`.
- R-IMAGELOADING-03: sur `/`, la mascotte de l'atelier (`WorkshopSection.tsx`), la capture du toit et la mascotte du flux (`HomeTop.tsx`) portent `loading="lazy"` et `decoding="async"`.
- R-IMAGELOADING-04: le panneau stonks et la mascotte du témoignage restent eager, sans `loading` ni `decoding` ; la mascotte du témoignage n'est pas modifiée.
- R-IMAGELOADING-05: le wordmark (en-tête et pied), la couverture de `ArticleView`, les textes `alt` et `rb-compound.css` ne changent pas.
- R-IMAGELOADING-06: le HTML prérendu ne contient aucun `<link rel="preload" as="image">` vers une image lazy, dans les trois Locales.

Priorité :

- R-IMAGELOADING-21: avant le code, une passe Lighthouse mobile (12.8.2, déjà installé) sur `/` de la build de production servie en local nomme l'élément LCP. Si c'est le panneau stonks, son `<img>` reçoit `fetchPriority="high"` ; sinon aucune image n'en reçoit. Le résultat figure dans le bloc du README de R-IMAGELOADING-81.
- R-IMAGELOADING-22: aucune autre image du site ne porte `fetchpriority` ; aucune image de `/rb-compound` n'en porte.

Asset :

- R-IMAGELOADING-41: `packages/robusta-design-system/assets/niktux-gangster-560.webp` est ajouté : WebP 560 × 560 avec alpha, réduit depuis `niktux-gangster.webp` par la commande `cwebp` des Technical Constraints. `niktux-gangster.webp` reste 720 × 720, octet pour octet.
- R-IMAGELOADING-42: `packages/robusta-design-system/package.json` exporte `./assets/niktux-gangster-560.webp` ; `apps/robusta-build/src/design-system/assets.ts` expose `pmfMascotSrcSet`, le 560 en `560w` puis le 720 en `720w`. `pmfMascotSrc` ne change pas.

Tests :

- R-IMAGELOADING-61: les specs qui figent le balisage exact d'une image (`LandingPage.spec.tsx`, `RbCompoundPage.spec.tsx`) suivent les nouveaux attributs. Une spec vérifie, dans les trois Locales, la présence de `loading="lazy"` et `decoding="async"` sur les cinq images de R-IMAGELOADING-01 à 03 et leur absence sur celles de R-IMAGELOADING-04, le `srcset` et le `sizes` de R-IMAGELOADING-01, et R-IMAGELOADING-06.

Mesure :

- R-IMAGELOADING-81: `yarn measure --css <commit de pmf-background>` tourne sur la build du commit qui porte image-loading, l'arbre de `apps/robusta-build` propre : la série de référence inclut la tuile pmf, l'en-tête de la série courante nomme le commit qui porte les deux changements. Un bloc nouveau de `## Performance` du README, daté de ce commit, consigne la mesure ; la baseline ne change pas. Les options de `yarn measure` et le format de son rapport ne changent pas.
- R-IMAGELOADING-82: `measure-performance.mjs` lit `servedPx` comme la largeur en pixels du fichier de `currentSrc`, et non plus `naturalWidth`. Pour une image sans `srcset`, la valeur ne change pas.

## Acceptance Criteria

- AC-IMAGELOADING-1 : Given une page prérendue, dans les trois Locales (`en`, `fr`, `es`), When un visiteur arrive en haut de page, Then les images sous la ligne de flottaison ne sont pas téléchargées avant le défilement et portent `loading="lazy"` et `decoding="async"` dans le HTML prérendu : sur `/`, la mascotte de l'atelier, la capture du toit et la mascotte du flux ; sur `/rb-compound`, la mascotte pmf et la mascotte du flux des agents.
- AC-IMAGELOADING-2 : Given les pages `/` et `/rb-compound`, When elles s'affichent, Then sur `/rb-compound` aucune image n'est `fetchpriority="high"` ni lazy au-dessus de la ligne de flottaison (le haut de la page n'a aucune image) ; sur `/`, le billboard stonks porte `fetchpriority="high"` si Lighthouse le confirme comme candidat au LCP, et aucune autre image du site n'en porte.
- AC-IMAGELOADING-3 : Given la mascotte pmf, When `yarn measure` compare la largeur du fichier de `currentSrc` à sa largeur affichée, Then sur un viewport mobile le fichier servi est `niktux-gangster-560.webp`, de 560 px de côté, le ratio est inférieur à 1,25 (1,51 à la baseline), et `width` et `height` décrivent le fichier de repli.
- AC-IMAGELOADING-4 : Given la mesure rejouée sur la même machine, When `yarn measure` s'achève, Then le poids d'image du chargement initial est inférieur à celui de la série qui inclut la tuile pmf (`pmf-background`, même lot), le rapport nomme le commit qui porte les deux changements, et le score Lighthouse mobile n'est pas inférieur à 88 sur les trois Locales.
- AC-IMAGELOADING-5 : Given les cas limites, When ils sont rejoués, Then la bande pmf atteinte par une ancre ou un défilement rapide montre sa mascotte sans case vide visible (CLS inchangé) ; les images du haut de `/` (billboard stonks, mascotte du témoignage) restent eager et la mascotte du témoignage n'est pas modifiée ; une image lazy sans `width` ni `height` reste eager ou les reçoit, sans décalage de mise en page ; la mascotte pmf reste nette sur un écran 2x large, qui garde le 720 ; un navigateur sans JavaScript charge les images lazy normalement ; les textes `alt`, le wordmark et le CSS du canvas ne changent pas ; l'image de couverture de `ArticleView` garde son comportement.

Edge cases to test:

- Ouverture directe de `/rb-compound#pmf` : la mascotte s'affiche dans sa boîte déjà réservée, CLS de la mesure inchangé.
- `/fr` et `/es` : mêmes attributs, même absence de preload que `en`.
- Panneau stonks non nommé élément LCP par Lighthouse : aucune image du site ne porte `fetchpriority`.
- Mascotte pmf sur écran 2x : mise en page étroite (17rem), le 560 chargé ; mise en page large (24rem), le 720 chargé ; contrôle à l'œil sur les deux.
- Vue de la mesure : `currentSrc` désigne le fichier 560 et `servedPx` vaut 560.
- Couverture d'article : `loading="eager"` conservé, sans `decoding` ni `fetchpriority`.

## Dependencies

- Depends on: le commit de `pmf-background`, qui sert de révision `--css` à R-IMAGELOADING-81. Le code de cette story ne dépend pas de celui de `pmf-background`.
