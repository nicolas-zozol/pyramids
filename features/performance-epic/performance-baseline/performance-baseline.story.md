# Story : Mesurer la page RB Compound et fixer les budgets

**Dernière mise à jour :** 2026-11-28
**Feature :** performance-baseline
**Infix :** PERFBASELINE
**Status :** SUBMITTED (2026-11-28, commit 09f8296)

## Story

En tant que mainteneur de robusta.build, je veux des chiffres reproductibles sur la page RB Compound, avec l'ancien fond pmf et le nouveau, afin de fixer des budgets réalistes et de savoir quelles corrections de l'epic valent leur coût.

## Contexte & objectif

La page `/rb-compound` rame, surtout à l'arrivée sur la bande pmf, et les causes de l'epic étaient des hypothèses. Le livrable est une mesure rejouable (`yarn measure`), des budgets et une première base chiffrée, pas une correction.

## Livré

### Requirements

- R-PERFBASELINE-01: `yarn measure` mesure `/rb-compound`, `/fr/rb-compound` et `/es/rb-compound` ; `--locale` restreint à une Locale.
- R-PERFBASELINE-02: une option inconnue, `--passes` qui n'est pas un entier de 1 ou plus, ou `--locale` hors de `en`, `fr`, `es` arrête en code 2 avec l'usage.
- R-PERFBASELINE-03: avant toute mesure, dans cet ordre : Chrome à son chemin, `dist/client/rb-compound.html` présent et plus récent que tout fichier de `apps/robusta-build/src`, révision `--css` résolue par `git rev-parse --verify`, `performance-budgets.json` lisible. Le premier manquant arrête en code 2 en le nommant, ou en nommant `yarn build:robusta` pour la build.
- R-PERFBASELINE-04: le serveur local (`node:http`, `127.0.0.1`, port libre) sert un dossier de build : `/<chemin>` répond `<chemin>.html`, HTML, CSS, JS, SVG et JSON partent en gzip quand la requête l'accepte. Il s'arrête en fin de commande.
- R-PERFBASELINE-05: une requête de la page qui reçoit un 404 rend la série inutilisable, code 2. L'ancien état ne réclame pas `pmf-dirt.webp`.
- R-PERFBASELINE-21: la série `reference` est construite dans un worktree détaché de la révision `--css` : `scripts/emit-v1-map.mjs`, `scripts/copy-article-images.mjs`, puis `vite build` depuis l'app du worktree. Un échec de build arrête en code 2.
- R-PERFBASELINE-22: le worktree est retiré (`git worktree remove --force`) en fin de commande, sur erreur et sur interruption comprises. L'arbre de travail n'est jamais écrit.
- R-PERFBASELINE-23: la série `current` est `apps/robusta-build/dist/client` de l'arbre de travail, tel quel.
- R-PERFBASELINE-24: chaque série porte sa révision, son sha court, la mention `+ working tree` si l'app a des changements non commités, et la date de sa mesure.
- R-PERFBASELINE-41: une passe Lighthouse par page neuve ; chiffres retenus : score × 100, LCP, TBT, CLS, et `transferSize` par type de ressource (`document`, `script`, `stylesheet`, `image`, `font`, `other`) et total, compressés.
- R-PERFBASELINE-42: chaque figure d'une série est la médiane de ses passes.
- R-PERFBASELINE-43: une série `unstable` est rejouée une fois en entier ; encore instable, code 2 en nommant la série. L'écart sur la plus longue tâche ne compte que si une passe atteint `longPaintTaskMs`.
- R-PERFBASELINE-61: l'arrivée sur la bande est l'entrée de `.rb-pmf` dans la marge de raster de Chrome, pas dans la vue. Un script injecté avant le chargement observe `.rb-pmf` (IntersectionObserver, `rootMargin: '0px 0px 200% 0px'`, deux hauteurs de vue sous la vue) et pose `performance.mark('pmf-arrival')` à sa première entrée dans cette marge.
- R-PERFBASELINE-62: la trace démarre après `load`, la page défile à la molette par pas jusqu'à l'entrée de `.rb-pmf` dans la vue, et la trace s'arrête une seconde après cette entrée. La fenêtre comptée court de la marque `pmf-arrival` à une seconde après, donc toujours dans la trace. Une passe de trace par passe Lighthouse.
- R-PERFBASELINE-63: une trace sans marque est refusée : code 2, en nommant la Locale et la série.
- R-PERFBASELINE-81: pour la mascotte `.rb-pmf-tux` et le wordmark `.rb-logo-word` : largeur servie (`naturalWidth`) contre largeur affichée en pixels d'appareil (`clientWidth` × DPR de l'émulation), et poids transféré.
- R-PERFBASELINE-82: une police n'a pas de taille affichée : sa figure est le poids transféré de chaque fichier de police.
- R-PERFBASELINE-101: `apps/robusta-build/performance-budgets.json` porte tous les seuils : budgets, 50 ms, 10 %, seuils des hypothèses. Aucune constante de seuil dans les scripts.
- R-PERFBASELINE-102: verdict par hypothèse et par Locale : figure ≥ `confirmedAt` → `confirmed`, figure < `dismissedBelow` → `dismissed`, sinon `inconclusive`. Figures : `pmf-background`, 1 − (longues tâches current / reference) ; `mascot`, servie / affichée ; `blocking-css`, gain en ms sur FCP de `render-blocking-insight` ; `static-js`, TBT ; `fonts`, KB des polices et du wordmark. Toutes sur la série `current` sauf `pmf-background`.
- R-PERFBASELINE-103: les budgets se jugent sur la série `current` de chaque Locale mesurée : score médian ≥ `minScore`, nombre médian de longues tâches ≤ `maxLongPaintTasks`.
- R-PERFBASELINE-104: la commande ne dérive aucun budget des chiffres. Un changement de valeur du fichier se fait à la main et passe par l'epic ; une page déjà au-dessus de 90 garde `minScore` à 90.

### Acceptance Criteria

- AC-PERFBASELINE-1 : Given la build de production et Google Chrome installé, When le mainteneur lance la mesure documentée, Then il obtient pour la page RB Compound le score Lighthouse mobile, ses métriques et le poids par type de ressource, sans autre installation que `yarn install`
- AC-PERFBASELINE-2 : Given l'ancien CSS puis l'actuel mesurés dans la même session sur la même machine, When les séries sont consignées, Then elles sont côte à côte, chacune porte sa date et son commit, et l'écart du fond pmf se lit directement
- AC-PERFBASELINE-3 : Given le défilement jusqu'à la bande pmf, When la trace est relevée, Then le nombre et la durée des longues tâches de peinture, comptées de l'arrivée sur la bande à une seconde après, sont consignés pour chaque CSS ; la série de l'ancien CSS doit être non nulle, sinon le verdict est « non concluant »
- AC-PERFBASELINE-4 : Given chaque hypothèse de l'epic (fond pmf, mascotte, CSS bloquant, JS statique, polices), When les chiffres sont lus, Then l'epic sait pour chacune si elle est confirmée, écartée ou non concluante, avec le chiffre et le seuil qui le montrent
- AC-PERFBASELINE-5 : Given les chiffres réels, When les budgets sont fixés, Then ils recalent la décision de l'epic (score mobile de 90 ou plus, aucune longue tâche de peinture sur la bande pmf), sont écrits dans un seul fichier de `robusta-build` que la commande lit et que le README cite, et les chiffres de base du README restent étiquetés de leur commit quand une nouvelle mesure s'y ajoute
- AC-PERFBASELINE-6 : Given les cas limites, When ils sont rejoués, Then Chrome absent ou `dist/client` absent ou plus ancien que les sources arrête la mesure en code 2, sans chiffre, en nommant le prérequis ou `yarn build:robusta` ; un écart entre passes de plus de 10 % de la médiane (score ou plus longue tâche) rejoue la mesure une fois, puis code 2 s'il persiste ; une trace sans bande pmf atteinte est refusée ; une page déjà au-dessus de 90 garde le budget de l'epic ; les trois Locales sont mesurées, pas seulement `en`

## Boundaries

Aucune API entre apps ou modules n'est touchée. Une commande de mesure s'ajoute à l'app `robusta-build`, dans `scripts/` comme les scripts existants ; son nom et ses options relèvent du design.

### CLI API of app `robusta-build` — delivered

```
yarn measure [--css <git-revision>] [--passes <n>] [--locale <en|fr|es>]
stdout: per CSS state and Locale: Lighthouse score, LCP, TBT, CLS,
        long paint tasks (count, longest ms), weight by resource type
exit 0: budgets met ; exit 1: a budget missed ; exit 2: measure unusable
```

Le fichier de budgets, seul endroit des seuils (budgets, 50 ms, 10 %), est lu par la commande.
## Décisions

- 2026-11-28 — base chiffrée du README `## Performance` : score mobile 88-89 sur les deux CSS (budget de 90 manqué), aucune longue tâche de peinture sur la bande pmf avec les bruits SVG comme avec la tuile, la tuile ajoute 366 Ko d'image (total 458 à 824 Ko). Pourquoi : la mesure ne départage pas les deux fonds.
- 2026-11-28 — verdicts : pmf-background et mascot non concluants, blocking-css confirmé (750 ms de FCP), static-js écarté (TBT 0), fonts confirmé au seuil. Pourquoi : chiffres contre les seuils de `performance-budgets.json`.

## Documentation updates

- created la section « Performance » et l'entrée `measure` dans `apps/robusta-build/README.md` (commit 09f8296)
- changed `features/performance-epic/performance.epic.md` : verdicts des hypothèses et budget manqué consignés (epicman)

## Dependencies

- Dep 1 : Google Chrome installé en local (`/Applications/Google Chrome.app`) pour la mesure headless
- Dep 2 : le CSS de l'arbre de travail est non commité ; la mesure de l'ancien CSS lit `git show HEAD:` sans toucher à l'arbre
