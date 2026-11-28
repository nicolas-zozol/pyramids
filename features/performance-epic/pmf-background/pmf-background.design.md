# Design: Une tuile prérendue pour le fond de la bande pmf

**Last update:** 2026-11-28
**Feature:** pmf-background
**Infix:** PMFBACKGROUND
**Status:** APPROVED (2026-11-28 — validated by boss atw)
**Sources:** [story](pmf-background.story.md), [brainstorm](pmf-background.brainstorm.md), [epic](../performance.epic.md), [demande à Claude Design](../prompt-design-pmf-background-2026-11-28.md)

## Goal

Valider puis commiter la recopie déjà dans l'arbre de travail : `rb-compound.css` à la version canvas `1795867022-5419`, dont `.rb-pmf` peint `--pmf-red` sous une seule tuile `assets/pmf-dirt.webp`, et cette tuile. Aucun code TypeScript ne change ; le travail est une suite de vérifications sur la build de production, une mesure, et le commit. Le pourquoi : [story](pmf-background.story.md).

## Boundaries

Aucune API touchée : ni signature, ni type, ni export. Le module `robusta-design-system` ne change pas, la tuile vit dans l'app.

### Fichiers du package `styles` in app `robusta-build` — modified

Client code : `src/routes/__root.tsx` (import `@/styles/rb-compound.css?url`, cinquième feuille liée) et `src/test-support/design-system-css.ts` (lit la feuille par son chemin). Ni l'un ni l'autre ne change.

```
src/styles/
  rb-compound.css        modified  copie du canvas, version 1795867022-5419
  assets/pmf-dirt.webp   new       copie du canvas, 1280 × 1280, 374 904 octets,
                                   noir sur transparent
```

Garanties :

- `rb-compound.css` ne s'édite jamais dans le dépôt ; une correction passe par une demande à Claude Design, puis une recopie (skill `claude-design`).
- La feuille désigne la tuile par `url("assets/pmf-dirt.webp")`, chemin relatif à elle-même. Aucun code ne l'importe, `public/` ne la contient pas : seule Vite la résout depuis la feuille.
- Dans la build, la tuile est `dist/client/assets/pmf-dirt-<hash>.webp` et la règle `.rb-pmf` construite la cite par `/assets/pmf-dirt-<hash>.webp`.

## Technical Constraints

- Vite 8 traite les `url()` d'une feuille importée en `?url` : elle copie la tuile sous un nom haché et réécrit l'URL. 374 904 octets dépassent la limite d'inline par défaut (4 KB) : la tuile reste un fichier.
- Une image de fond CSS se télécharge dès que l'élément est stylé, pas à son entrée dans la vue : le navigateur la demande au chargement de la page, sans `loading="lazy"` possible. Elle ne bloque pas la première peinture.
- La bande est sous la ligne de flottaison à l'arrivée : la tuile n'est pas candidate au LCP.
- `background-size: 1280px 1280px` en pixels : sur un écran étroit, la tuile est rognée, jamais réduite. `background-repeat` reste par défaut (`repeat`).

## Requirements

Recopie :

- R-PMFBACKGROUND-01 : `src/styles/rb-compound.css` et `src/styles/assets/pmf-dirt.webp` sont, octet pour octet, les fichiers `rb-compound.css` et `assets/pmf-dirt.webp` du canvas à la version `1795867022-5419`. La feuille ne porte aucun marqueur de version : l'identité se prouve par l'empreinte SHA-256 (12 premiers caractères) des deux fichiers, comparée à celle des fichiers du canvas lus avec l'outil Artifact (skill `claude-design`, étape 3), la méthode du journal des passations. Sans accès au canvas dans la session, R-PMFBACKGROUND-02 tient lieu de preuve et le rapport le dit.
- R-PMFBACKGROUND-02 : le diff de `rb-compound.css` contre `HEAD` ne touche que le commentaire de la partie 4 et les déclarations `background-image` et `background-size` de `.rb-pmf`.
- R-PMFBACKGROUND-03 : le commit de la story ne change aucun fichier de `src` hors `src/styles/rb-compound.css` et `src/styles/assets/`.

Build :

- R-PMFBACKGROUND-21 : `yarn build:robusta` émet `dist/client/assets/pmf-dirt-<hash>.webp`, et la règle `.rb-pmf` de la feuille construite porte `background-color: var(--pmf-red)`, une seule `url(...)`, celle de cette tuile, et ni `data:image/svg+xml` ni `feTurbulence`. Les autres `data:image/svg+xml` de la feuille (masque, icônes, drapeaux) restent hors de la vérification.
- R-PMFBACKGROUND-22 : servie en local, la build répond 200 sur `/assets/pmf-dirt-<hash>.webp` pour `/rb-compound`, `/fr/rb-compound` et `/es/rb-compound`.

Rendu :

- R-PMFBACKGROUND-41 : requête de la tuile bloquée, la bande s'affiche en `--pmf-red` avec son texte papier lisible.
- R-PMFBACKGROUND-42 : la tuile part avec le chargement de la page ; aucun script ni observateur ne la retarde ou ne l'avance.

Mesure :

- R-PMFBACKGROUND-61 : `yarn workspace @robusta/robusta-build run measure`, lancé avant le commit avec la référence par défaut (`HEAD`, les bruits SVG) sur une build fraîche de l'arbre de travail, sort sans code 2. Sur la série courante de chaque Locale : 0 longue tâche de peinture sur la bande pmf, score et LCP médians à 1 point et 75 ms près de la baseline du README (`en` : 88, 3305 ms). La marge se lit sur les médianes que `measure` imprime ; ce sont les écarts entre Locales que la baseline consigne (« agree within 75 ms of LCP », un point de score), et la sortie de `measure` ne change pas. Le code de sortie 1 (budget de score 90 manqué) est attendu et n'invalide pas la mesure.

## Acceptance Criteria

- AC-PMFBACKGROUND-1 : Given la build de production, When on lit la règle `.rb-pmf` de `rb-compound.css`, Then le fond est le rouge `--pmf-red` et une seule image, la tuile `pmf-dirt.webp`, sans `data:image/svg+xml` ni `feTurbulence` dans cette règle
- AC-PMFBACKGROUND-2 : Given la page `/rb-compound` ouverte sur un écran de 1280 px, When la bande pmf s'affiche, Then ses rayures, son grain, sa marbrure et ses taches sont visibles, sans couture ni répétition perceptible, et le texte papier reste lisible
- AC-PMFBACKGROUND-3 : Given la tuile pas encore chargée, When la bande apparaît, Then elle est déjà rouge et son texte est lisible
- AC-PMFBACKGROUND-4 : Given `yarn workspace @robusta/robusta-build run measure`, When on mesure les trois Locales, Then aucune longue tâche de peinture sur la bande pmf, et le score et le LCP de chaque Locale restent ceux de la baseline du README (`en` : 88, 3305 ms) à l'écart d'une passe à l'autre de cette baseline près
- AC-PMFBACKGROUND-5 : Given la build de production, When on compare la feuille au canvas et on liste la build, Then `rb-compound.css` porte la version du canvas `1795867022-5419`, sans édition à la main, et `pmf-dirt-<hash>.webp` est copiée dans la build et servie sans 404
- AC-PMFBACKGROUND-6 : Given les cas limites, When on les rejoue, Then `/fr/rb-compound` et `/es/rb-compound` ont le même fond que `/rb-compound` et leur perte d'un point reste dans la marge de l'AC-PMFBACKGROUND-4 ; sur un écran étroit la tuile (fixée à 1280 px) est rognée, pas réduite, et la bande reste le même rouge sale ; sur une bande plus grande que la tuile, la couture de répétition n'est pas visible ; sur une connexion lente, la première vue s'affiche sans attendre les 366 KB de la tuile, qui se charge avec la page et non au défilement

AC-PMFBACKGROUND-2 et la couture de l'AC-PMFBACKGROUND-6 se jugent sur des captures Chrome headless lues par un humain.

Edge cases to test:

- `fr` et `es` : même règle `.rb-pmf`, même tuile, même rendu que `en`.
- Écran de téléphone (360 px) : tuile rognée à droite, pas réduite.
- Bande plus haute ou plus large que 1280 px : aucune couture visible à la jonction des tuiles.
- Connexion lente : la première vue est peinte avant la fin du téléchargement de la tuile, et la tuile est demandée avant tout défilement.

## Dependencies

- Blocks : `image-loading`, dont l'AC-IMAGELOADING-4 compare son poids d'image à la série qui inclut la tuile.
- `css-js-weight` repart de la version canvas `1795867022-5419` pour sa part CSS.
