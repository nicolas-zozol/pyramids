# Story : Une tuile prérendue pour le fond de la bande pmf

**Dernière mise à jour :** 2026-11-28
**Feature :** pmf-background
**Infix :** PMFBACKGROUND
**Status :** ACTIVE

## Story

En tant que visiteur de robusta.build, je veux que la bande pmf garde son rouge sale sans que son fond se calcule à chaque peinture, afin de défiler jusqu'à elle sans à-coup.

## Contexte & objectif

Le fond de `.rb-pmf` empilait quatre bruits SVG `feTurbulence`, que le navigateur calcule sur le processeur à chaque peinture de la bande. La décision de l'epic les remplace par une seule tuile prérendue ; les SVG ne reviennent que si la mesure innocente le fond.

La mesure de `performance-baseline` ne tranche pas : aucune longue tâche de peinture sur la bande, avec les SVG comme avec la tuile (verdict non concluant, pas écarté). La tuile coûte 366 KB d'image (total 458 → 824 KB) et ne change ni le score ni le LCP en `en`, `fr` et `es` perdent 1 point. La décision tient : la tuile reste telle quelle, le coût est assumé, et aucune tuile plus légère n'est demandée à Claude Design ; le poids des images se traite dans `image-loading` et `font-and-asset-weight`.

La réponse de Claude Design est déjà portée dans l'arbre de travail, non commitée : `rb-compound.css` en version canvas `1795867022-5419`, `.rb-pmf` en `background-image: url("assets/pmf-dirt.webp")`, tuile `src/styles/assets/pmf-dirt.webp` (1280 × 1280, 366 KB, noir sur transparent). La demande est `prompt-design-pmf-background-2026-11-28.md`. Cette story valide ce portage et le commite ; elle n'édite pas `rb-compound.css`.

La marge de « inchangé » pour le score et le LCP est l'écart d'une passe à l'autre de la baseline du README (`## Performance`), appliquée aux trois Locales.

## Acceptance Criteria

- AC-PMFBACKGROUND-1 : Given la build de production, When on lit la règle `.rb-pmf` de `rb-compound.css`, Then le fond est le rouge `--pmf-red` et une seule image, la tuile `pmf-dirt.webp`, sans `data:image/svg+xml` ni `feTurbulence` dans cette règle
- AC-PMFBACKGROUND-2 : Given la page `/rb-compound` ouverte sur un écran de 1280 px, When la bande pmf s'affiche, Then ses rayures, son grain, sa marbrure et ses taches sont visibles, sans couture ni répétition perceptible, et le texte papier reste lisible
- AC-PMFBACKGROUND-3 : Given la tuile pas encore chargée, When la bande apparaît, Then elle est déjà rouge et son texte est lisible
- AC-PMFBACKGROUND-4 : Given `yarn workspace @robusta/robusta-build run measure`, When on mesure les trois Locales, Then aucune longue tâche de peinture sur la bande pmf, et le score et le LCP de chaque Locale restent ceux de la baseline du README (`en` : 88, 3305 ms) à l'écart d'une passe à l'autre de cette baseline près
- AC-PMFBACKGROUND-5 : Given la build de production, When on compare la feuille au canvas et on liste la build, Then `rb-compound.css` porte la version du canvas `1795867022-5419`, sans édition à la main, et `pmf-dirt-<hash>.webp` est copiée dans la build et servie sans 404
- AC-PMFBACKGROUND-6 : Given les cas limites, When on les rejoue, Then `/fr/rb-compound` et `/es/rb-compound` ont le même fond que `/rb-compound` et leur perte d'un point reste dans la marge de l'AC-PMFBACKGROUND-4 ; sur un écran étroit la tuile (fixée à 1280 px) est rognée, pas réduite, et la bande reste le même rouge sale ; sur une bande plus grande que la tuile, la couture de répétition n'est pas visible ; sur une connexion lente, la première vue s'affiche sans attendre les 366 KB de la tuile, qui se charge avec la page et non au défilement

## Boundaries

Aucune API touchée : la feuille et sa tuile sont une copie verbatim du canvas Claude Design dans `apps/robusta-build/src/styles/`, sans signature ni contrat nouveau.

## Documentation updates

- change la section Styles de `apps/robusta-build/README.md` — why: nommer `rb-compound.css` et sa tuile `src/styles/assets/pmf-dirt.webp`, que la build copie
- change le package `styles` de `apps/robusta-build/robusta-build.archi.md` — why: il liste `fonts.css` et `globals.css`, pas `rb-compound.css` ni `assets/`

## Dependencies

- Dep 1: aucune. `css-js-weight` repart de la version du canvas `1795867022-5419` pour sa part CSS.
