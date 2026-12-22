# Story : Une tuile prérendue pour le fond de la bande pmf

**Dernière mise à jour :** 2026-11-28
**Feature :** pmf-background
**Infix :** PMFBACKGROUND
**Status :** SUBMITTED (2026-11-28, commit 14118d5)

## Story

En tant que visiteur de robusta.build, je veux que la bande pmf garde son rouge sale sans que son fond se calcule à chaque peinture, afin de défiler jusqu'à elle sans à-coup.

## Contexte & objectif

Le fond de `.rb-pmf` empilait quatre bruits SVG `feTurbulence`, calculés sur le processeur à chaque peinture. Une seule tuile prérendue, `pmf-dirt.webp`, les remplace, recopiée verbatim du canvas Claude Design (`rb-compound.css` version `1795867022-5419`). La mesure ne montre aucune longue tâche de peinture, ni avec les SVG ni avec la tuile : verdict non concluant, la décision de l'epic tient et le coût d'image est assumé.

## Delivered

### Requirements

- R-PMFBACKGROUND-01 : `src/styles/rb-compound.css` et `src/styles/assets/pmf-dirt.webp` sont, octet pour octet, les fichiers du canvas à la version `1795867022-5419`
- R-PMFBACKGROUND-02 : le diff de `rb-compound.css` contre `HEAD` ne touche que le commentaire de la partie 4 et les déclarations `background-image` et `background-size` de `.rb-pmf`
- R-PMFBACKGROUND-03 : le commit de la story ne change aucun fichier de `src` hors `src/styles/rb-compound.css` et `src/styles/assets/`
- R-PMFBACKGROUND-21 : la build émet `dist/client/assets/pmf-dirt-<hash>.webp`, et `.rb-pmf` porte `--pmf-red`, une seule `url(...)`, ni `data:image/svg+xml` ni `feTurbulence`
- R-PMFBACKGROUND-22 : la build répond 200 sur la tuile pour `/rb-compound`, `/fr/rb-compound` et `/es/rb-compound`
- R-PMFBACKGROUND-41 : requête de la tuile bloquée, la bande s'affiche en `--pmf-red`, texte papier lisible
- R-PMFBACKGROUND-42 : la tuile part avec le chargement de la page, sans script ni observateur
- R-PMFBACKGROUND-61 : `measure` sort sans code 2 ; 0 longue tâche de peinture sur la bande, score et LCP à 1 point et 75 ms de la baseline du README

### Acceptance Criteria

- AC-PMFBACKGROUND-1 : Given la build de production, When on lit la règle `.rb-pmf` de `rb-compound.css`, Then le fond est le rouge `--pmf-red` et une seule image, la tuile `pmf-dirt.webp`, sans `data:image/svg+xml` ni `feTurbulence` dans cette règle
- AC-PMFBACKGROUND-2 : Given la page `/rb-compound` ouverte sur un écran de 1280 px, When la bande pmf s'affiche, Then ses rayures, son grain, sa marbrure et ses taches sont visibles, sans couture ni répétition perceptible, et le texte papier reste lisible
- AC-PMFBACKGROUND-3 : Given la tuile pas encore chargée, When la bande apparaît, Then elle est déjà rouge et son texte est lisible
- AC-PMFBACKGROUND-4 : Given `yarn workspace @robusta/robusta-build run measure`, When on mesure les trois Locales, Then aucune longue tâche de peinture sur la bande pmf, et le score et le LCP de chaque Locale restent ceux de la baseline du README à l'écart d'une passe à l'autre près
- AC-PMFBACKGROUND-5 : Given la build de production, When on compare la feuille au canvas et on liste la build, Then `rb-compound.css` porte la version du canvas `1795867022-5419`, sans édition à la main, et `pmf-dirt-<hash>.webp` est servie sans 404
- AC-PMFBACKGROUND-6 : Given les cas limites, When on les rejoue, Then `fr` et `es` ont le même fond que `en` dans la marge de l'AC-4 ; sur un écran étroit la tuile est rognée, pas réduite ; sur une bande plus grande que la tuile, la couture n'est pas visible ; sur une connexion lente, la première vue s'affiche sans attendre les 366 KB de la tuile

## Boundaries

Aucune API touchée : la feuille et sa tuile sont une copie verbatim du canvas Claude Design dans `apps/robusta-build/src/styles/`, sans signature ni contrat nouveau.

## Decisions

- 2026-11-28 — La tuile reste telle quelle, aucune tuile plus légère n'est demandée à Claude Design. Why: la mesure ne tranche pas (0 longue tâche de peinture des deux côtés) ; le poids d'image se traite dans `image-loading` et `font-and-asset-weight`.
- 2026-11-28 — R-PMFBACKGROUND-01 prouvé par le diff borné (R-02) et les empreintes locales `rb-compound.css` 7aeeb1bf102e, `pmf-dirt.webp` f7906af60ed7. Why: canvas inaccessible dans la session de validation.
- 2026-11-28 — Mesure après portage : `en`, `fr`, `es` à 88, LCP environ 3306 ms, aucune longue tâche de peinture ; poids d'image 205,7 → 572 KB. Why: dans la marge de 1 point et 75 ms de la baseline.

## Open Questions & Gaps

- Gap-PMFBACKGROUND-1 : AC-2 (rendu, couture) et la coupe à 390 px de l'AC-6 restent à juger par l'utilisateur sur capture ; le handoff `prompt-code-pmf-background-2026-11-28.md` de Claude Design n'est pas dans le dépôt
- Proposition: l'utilisateur juge les captures et dépose le handoff
- Rationale: ces vérifications sont visuelles, hors de portée de la session
- Rloq: true
- Answer: Le rendu est validé par Nicolas : la vision est bonne. Le handoff est dans Claude Design, l'image de fond y a été réduite. C'est prioritaire : le fond ralentit le chargement et coûte une pénalité Google.

## Documentation updates

- changed la section Styling de `apps/robusta-build/README.md` : cinq feuilles, `rb-compound.css` et sa tuile `src/styles/assets/pmf-dirt.webp`
- changed la phrase de baseline de la section Performance de `apps/robusta-build/README.md` : le portage est commité en 14118d5
- changed le package `styles` de `apps/robusta-build/robusta-build.archi.md` : son dossier `assets/` porte la tuile `pmf-dirt.webp`

## Dependencies

- Dep 1: aucune. `css-js-weight` repart de la version du canvas `1795867022-5419` pour sa part CSS.
