# Questions et décisions : performance-epic

**Date :** 2026-11-28
**Branche :** epic/robusta-v2, à `53beaad`
**Requête :** `boss atw performance-epic` — epic batch par batch, jusqu'au submit. Mode atw : boss tranche les entrées `ask` par délégation de Nicolas.

Ce fichier journalise les décisions prises seul par boss. À relire après coup.

---

## D0 : branche, état de départ

- Branche courante `epic/robusta-v2` gardée, à la demande de l'appelant : Nicolas interdit une branche nouvelle sans accord, et l'epic porte sur robusta.build v2. Confidence: high.
- Déjà dans l'arbre, non commité : la recopie de la réponse de Claude Design pour le fond pmf (canvas `1795867022-5419`, tuile `pmf-dirt.webp`). Elle appartient à la story pmf-background et part dans son commit d'implémentation. Confidence: high.
- `.claude/settings.local.json`, `features/web-analytics-epic/` et `packages/robusta-design-system/assets/robusta-build-logo-v2.png` restent hors des commits.

## D1 : epic et story performance-baseline (B1)

- epicman update : OQ-SITEPERFORMANCE-1 (Resolution `lgtm` de Nicolas) et OQ-SITEPERFORMANCE-2 (`lgtm (epicman)`) repliées dans `## Décisions structurantes`.
- storyman : story performance-baseline, Infix PERFBASELINE, 6 AC. OQ-PERFBASELINE-1 et 2 signées `lgtm (storyman)`, triées `decide`, ne contredisent aucun AC.
- bsman : OQ-PERFBASELINE-3 à 8 signées `lgtm (bsman)`, triées `decide` (worktree temporaire pour l'ancien CSS, définition d'une longue tâche de peinture, `puppeteer-core`, fichier de budgets, serveur gzip). Aucune entrée `ask`.
- storyman update avec brainstorm : tout replié, aucune entrée nouvelle.

## D2 : design performance-baseline

- designman : DRAFT, 22 R-, 6 AC cités. OQ-PERFBASELINE-3 à 5 signées `lgtm (designman)`, triées `decide`, ne contredisent aucun AC.
- D3 — atw Gap-PERFBASELINE-1 — performance-baseline.design.md — retained: Lighthouse 12.8.2 (engines `>=18.16`) et puppeteer-core 25.19.0 (`>=22.12`) sur Node 22.18, le plancher Node du projet ne bouge pas. Set aside: Lighthouse 13.6.0 avec Node 22.19 exigé. Confidence: medium.
- D4 — atw OQ-PERFBASELINE-2 — performance-baseline.design.md — retained: la Proposition (seuils confirmé / écarté par hypothèse, réglables dans le fichier de budgets). Set aside: aucun autre jeu de seuils. Confidence: medium.
- `CLAUDE.md` racine modifié pendant le run par un autre processus : ni lu comme entrée, ni commité.
- designman update : tout replié ; OQ-PERFBASELINE-6 (Lighthouse se connecte à Chrome par le port de débogage) née du repli, signée `lgtm (designman)`, `decide`. Design APPROVED par boss atw : 6 AC cités mot pour mot, Boundaries non vide.

## D5 : implémentation performance-baseline

- tddman : `yarn measure` (Lighthouse 12.8.2, puppeteer-core 25.19.0), `performance-budgets.json`, 31 tests ; 786 tests et lint verts.
- Première mesure : les tâches de raster de la bande tombaient 14 à 220 ms avant la marque `pmf-arrival`. Boss a renvoyé le constat à designman (arrivée = entrée dans une marge de raster de deux hauteurs d'écran, OQ-PERFBASELINE-7 `lgtm (designman)`, aucun contrat touché, design reste APPROVED), puis tddman a remesuré. Confidence: high.
- Résultat : score mobile 88 à 89 sur les deux CSS (budget 90 manqué), aucune longue tâche de peinture sur la bande pmf, ni avec les bruits SVG ni avec la tuile. La tuile ajoute 366 KB d'image (458 → 824 KB). Verdicts : fond pmf et mascotte non concluants, CSS bloquant confirmé (750 ms de FCP), JS statique écarté, polices confirmées de justesse.

## D6 : stories du batch B2

- storyman image-loading : Infix IMAGELOADING, 5 AC. OQ-IMAGELOADING-1 (seule la mascotte pmf est redimensionnée) signée `lgtm (storyman)`, `decide`.
- storyman pmf-background : Infix PMFBACKGROUND, 5 AC ; la story valide et commite la recopie de Claude Design déjà dans l'arbre.
- D7 — atw OQ-PMFBACKGROUND-1 — pmf-background.story.md — retained: la Proposition, garder la tuile de 366 KB telle quelle, sans nouvelle demande à Claude Design ; la mesure ne montre aucun gain de peinture à échanger contre ce poids, et le score mobile ne bouge pas. Set aside: demander une tuile plus légère. Confidence: medium.
- bsman image-loading : OQ-IMAGELOADING-2 et 3 signées `lgtm (bsman)`, `decide` (images de tête de `/` intactes, mascotte pmf livrée à 560 px).
- D8 — atw Gap-IMAGELOADING-1 — image-loading.brainstorm.md — retained: la Proposition, AC-IMAGELOADING-2 reformulé (aucune image de `/rb-compound` en `fetchpriority="high"`, le panneau stonks de `/` le reçoit si Lighthouse le confirme candidat LCP). Set aside: garder une image LCP sur `/rb-compound`, qui n'en a pas. Confidence: high.
- D9 — atw OQ-PMFBACKGROUND-1 — pmf-background.brainstorm.md — retained: la Proposition, la marge « inchangé » du score et du LCP est l'écart entre passes de la baseline du README, sur les trois Locales. Set aside: un seuil fixe arbitraire. Confidence: medium.
- storyman update avec brainstorm : image-loading 5 AC, pmf-background 6 AC ; tout replié, aucune entrée nouvelle.

## D10 : designs du batch B2

- designman pmf-background : DRAFT, 9 R-, 6 AC cités. OQ-PMFBACKGROUND-2 (preuve de la version du canvas par empreintes, sinon diff contre HEAD limité à la partie 4) signée `lgtm (designman)`, `decide`.
- D11 — atw Gap-PMFBACKGROUND-1 — pmf-background.design.md — retained: la Proposition, marge « inchangé » de 1 point de score et 75 ms de LCP sur les médianes, les écarts entre Locales de la baseline. Set aside: une marge tirée d'un écart entre passes que la mesure n'imprime pas. Confidence: medium.
- designman image-loading : DRAFT, 11 R-, 5 AC cités. OQ-IMAGELOADING-2 (cwebp q85, alpha sans perte) signée `lgtm (designman)`, `decide`.
- D12 — atw Gap-IMAGELOADING-1 — image-loading.design.md — retained: deux tailles par `srcset`/`sizes`, le 720 gardé à son chemin, un 560 ajouté ; le mobile tient le ratio d'AC-IMAGELOADING-3, l'écran 2x large ne perd pas en netteté. Set aside: la Proposition, un seul fichier 560 affiché sur 768 px en 2x large (0.73x). Confidence: medium.
- D13 — atw Gap-IMAGELOADING-3 — image-loading.design.md — retained: la Proposition, `yarn measure` lit la largeur du fichier de `currentSrc` (identique sans `srcset`, la baseline reste comparable). Set aside: un `<picture>` à media query, qui prive un téléphone 3x du 720. Confidence: medium.
- storyman update image-loading : Boundaries et plan de documentation alignés sur D12 et D13 ; AC-IMAGELOADING-3 et 5 reformulées (fichier de `currentSrc`, l'écran 2x large garde le 720).
- designman update : Gap-IMAGELOADING-3 replié, AC re-citées, `width`/`height` restent 720 (fichier de repli). Design APPROVED par boss atw.
- pmf-background : design APPROVED par boss atw (6 AC citées, Boundaries non vide).

## D14 : implémentation pmf-background

- tddman : story de validation, aucun code. Diff contre HEAD borné à la partie 4 (canvas injoignable, empreintes locales `rb-compound.css` 7aeeb1bf102e, `pmf-dirt.webp` f7906af60ed7). Build vert, tuile émise, 786 tests et lint verts. Mesure : 88, LCP 3306 ms, aucune longue tâche de peinture, dans la marge D11 de la baseline du README.
- Restent pour Nicolas : AC-PMFBACKGROUND-2 et la couture et le recadrage d'AC-PMFBACKGROUND-6, contrôles visuels ; la passation `prompt-code-pmf-background-2026-11-28.md` n'est pas dans le dépôt.

## D15 : stories du batch B3

- storyman font-and-asset-weight : Infix FONTASSETWEIGHT, 5 AC.
- D16 — atw OQ-FONTASSETWEIGHT-1 — font-and-asset-weight.story.md — retained: la Proposition, aucune différence visible du wordmark à 389 px en 2x (précision des coordonnées, segments fusionnés, sans retracer). Set aside: un trait simplifié. Confidence: high.
- D17 — atw OQ-FONTASSETWEIGHT-2 — font-and-asset-weight.story.md — retained: la Proposition, sortir du seuil de 150 Ko. Set aside: descendre sous 75 Ko en sous-ensemblant les polices ou en retirant l'italique. Confidence: medium.
- storyman css-js-weight : Infix CSSJSWEIGHT, 6 AC. OQ-CSSJSWEIGHT-3 (poids des autres pages vérifié sur `dist/client`) signée `lgtm (storyman)`, `decide`.
- D18 — atw OQ-CSSJSWEIGHT-1 — css-js-weight.story.md — retained: la Proposition, demander à Claude Design deux feuilles, une commune (en-tête, pied, primitives) et une de sections. Set aside: une feuille par page. Confidence: medium.
- D19 — atw OQ-CSSJSWEIGHT-2 — css-js-weight.story.md — retained: la Proposition, `sketch.css` scindé seulement si la première découpe laisse le budget de 90 manqué. Set aside: le scinder d'emblée, avec un export public de plus. Confidence: high.
- bsman font-and-asset-weight : OQ-FONTASSETWEIGHT-3 (svgo par `npx`, une fois) signée `lgtm (bsman)`, `decide`. Les fichiers italique et Caveat ne sont déjà pas chargés sur la page RB Compound.
- bsman css-js-weight : OQ-CSSJSWEIGHT-4 (`rb-compound.css` reste la feuille commune, `rb-compound-sections.css` nouvelle) et 5 (seuil de 100 KB en brut, `index` et `preload-helper` gardés : socle React et routeur) signées `lgtm (bsman)`, `decide`. Gain attendu de la découpe : 5 à 8 KB gzip.
- storyman update avec brainstorm : font-and-asset-weight 5 AC, css-js-weight 6 AC, tout replié. css-js-weight : AC-1, 2, 5, 6 et la recopie d'AC-3 attendent la réponse de Claude Design.

## D20 : design font-and-asset-weight

- designman : DRAFT, 9 R-, 5 AC cités. OQ-FONTASSETWEIGHT-3 (svgo une décimale, puis l'entier) signée `lgtm (designman)`, `decide`. svgo n'a pas pu tourner sur une copie (permission refusée) : le passage sous 88 Ko reste à prouver à l'implémentation.
- D21 — atw Gap-FONTASSETWEIGHT-1 — font-and-asset-weight.design.md — retained: la Proposition, l'URL `logo` reste construite de la même façon, seul le hash du fichier change ; AC-FONTASSETWEIGHT-5 à reformuler. Set aside: garder l'URL identique, donc le fichier. Confidence: high.
- D22 — atw OQ-FONTASSETWEIGHT-2 — font-and-asset-weight.design.md — retained: la Proposition, précharger IBM Plex Sans normal seul, depuis la route racine. Set aside: précharger aussi IBM Plex Mono sur la page RB Compound. Confidence: medium.
- storyman update : AC-FONTASSETWEIGHT-1 et 5 reformulées (D21, D22), phrase `fonts.css` des Boundaries corrigée. designman update : tout replié, AC re-citées. Design APPROVED par boss atw.

## D23 : implémentation image-loading

- tddman : images sous la ligne de flottaison en `lazy`/`async`, mascotte pmf en `srcset` 560/720, `niktux-gangster-560.webp` (50.6 KB), `yarn measure` lit le fichier de `currentSrc`. 788 tests, 237 tests du design system, lint verts.
- Lighthouse sur `/` : l'élément LCP est un texte (`figure.sk-testimonial`), aucune image ne reçoit `fetchpriority`.
- Mesure contre 14118d5 : score 88 → 89, LCP 3306 → 3169 ms, image 572 → 497 KB, mascotte servie 560 pour 478 (ratio 1.17, écarté). Budget de 90 toujours manqué.

## D24 : design css-js-weight

- designman : DRAFT, 21 R-, 6 AC cités. R-01 à 42 livrables sans Claude Design (prompt, contrôle `dist/client` dans la build, test des liens de route, causes des scripts dans le README) ; R-61 à 83 attendent la réponse du canvas.
- D25 — atw Gap-CSSJSWEIGHT-1 — css-js-weight.design.md — retained: la Proposition, garder `index` et `preload-helper` avec la cause que les chunks montrent (React, TanStack Router, runtime Start, texte des pages et en-tête) ; sortir le texte des pages devient une autre story, ouverte seulement si 90 reste manqué. Set aside: réduire les scripts dans cette story. Confidence: high.
- D26 — atw OQ-CSSJSWEIGHT-2 — css-js-weight.design.md — retained: la Proposition, 0,5 KB de marge sur le poids de feuille de la page RB Compound. Set aside: aucune marge. Confidence: medium.
- storyman update : AC-CSSJSWEIGHT-5 reçoit la marge de 0,5 KB, contexte JS corrigé (D25), plan de doc complété. designman update : tout replié. Design APPROVED par boss atw.

## D27 : implémentation font-and-asset-weight

- tddman : préchargement d'IBM Plex Sans normal depuis la route racine, wordmark passé par svgo (précision 1) de 176 385 à 68 342 octets, diff de pixels 0,0066 % en 1x et 0,0059 % en 2x. Tests (796), design system (237) et lint verts.
- La première mesure ne se lisait pas : deux défauts de `yarn measure` (police préchargée comptée deux fois, verdict `fonts` en NaN sur `fr`). Boss les a renvoyés à tddman dans la même story, corrigés test d'abord. Confidence: high.
- Mesure contre 14118d5 : score 90 à 93 sur les trois Locales, budget de 90 tenu ; polices et wordmark 114,3 KB, verdict `fonts` non concluant (sous le seuil de 150).

## D28 : implémentation partielle css-js-weight

- tddman : prompt `prompt-design-css-split-2026-11-28.md` écrit (canvas `1795867022-5419`, ouvre par « En attente »), `check-page-assets.mjs` chaîné à la build avec 10 tests, test des feuilles par route (moitié en attente en `it.skip`), README `### Scripts over 100 KB`. Build, 807 tests et lint verts.
- La story s'arrête là : R-61 à 64 et 81 à 83, et AC-1, 2, 5, 6, attendent la réponse de Claude Design. Pas de submit. Bloc Progress écrit dans le design (53 %). Confidence: high.
- Le budget de 90 est déjà tenu (90 à 93 après font-and-asset-weight) : la découpe vise le poids des articles, listings et 404, pas le score.
