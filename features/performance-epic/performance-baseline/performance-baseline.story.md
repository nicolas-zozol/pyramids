# Story : Mesurer la page RB Compound et fixer les budgets

**Dernière mise à jour :** 2026-11-28
**Feature :** performance-baseline
**Infix :** PERFBASELINE
**Status :** ACTIVE

## Story

En tant que mainteneur de robusta.build, je veux des chiffres reproductibles sur la page RB Compound, avec l'ancien fond pmf et le nouveau, afin de fixer des budgets réalistes et de savoir quelles corrections de l'epic valent leur coût.

## Contexte & objectif

La page `/rb-compound` rame, surtout à l'arrivée sur la bande pmf, mais aucune mesure n'existe : les causes de l'epic sont des hypothèses. Le travail de correction (B2, B3) est bloqué tant que cette story n'a pas confirmé ou écarté chacune.

Deux états du CSS sont mesurés : l'ancien (`git show HEAD:apps/robusta-build/src/styles/rb-compound.css`, quatre bruits SVG `feTurbulence`) et l'actuel de l'arbre de travail (version canvas `1795867022-5419`, `pmf-dirt.webp` de 366 KB). Le livrable est une mesure, des budgets et une façon de la rejouer, pas une correction.

## Mesure

- Cible : la build de production (`yarn build:robusta`, `dist/client`) servie en local par la commande elle-même, avec gzip, poids lus compressés ; page `/rb-compound` en `en`, `fr` et `es`
- Lighthouse mobile, version épinglée en dépendance de développement de `robusta-build` : score de performance et ses métriques (LCP, TBT, CLS), cinq passes, médiane retenue
- Défilement vers la bande pmf : trace de Chrome headless pilotée par `puppeteer-core` (dépendance de développement épinglée, Chrome installé, aucun téléchargement), rendu mobile par émulation de métriques et non par taille de fenêtre
- Longue tâche de peinture : événement Paint, Raster ou ImageDecode de 50 ms ou plus, dans la fenêtre qui court de l'arrivée sur la bande pmf à une seconde après
- Poids sur le réseau : CSS, JS, images, polices de la page, dont la tuile `pmf-dirt.webp` face aux anciens bruits SVG
- Sur la mascotte et les polices : taille servie contre taille affichée, pour confirmer ou écarter les hypothèses de l'epic
- Ancien CSS : worktree git temporaire de la révision de référence (`HEAD` par défaut, paramètre de la commande), construit puis supprimé ; l'arbre de travail n'est jamais touché, et l'ancien état ne réclame pas `pmf-dirt.webp`
- Les chiffres valent pour une mesure locale et comparent deux CSS : ils ne sont pas le score du site déployé

## Acceptance Criteria

- AC-PERFBASELINE-1 : Given la build de production et Google Chrome installé, When le mainteneur lance la mesure documentée, Then il obtient pour la page RB Compound le score Lighthouse mobile, ses métriques et le poids par type de ressource, sans autre installation que `yarn install`
- AC-PERFBASELINE-2 : Given l'ancien CSS puis l'actuel mesurés dans la même session sur la même machine, When les séries sont consignées, Then elles sont côte à côte, chacune porte sa date et son commit, et l'écart du fond pmf se lit directement
- AC-PERFBASELINE-3 : Given le défilement jusqu'à la bande pmf, When la trace est relevée, Then le nombre et la durée des longues tâches de peinture, comptées de l'arrivée sur la bande à une seconde après, sont consignés pour chaque CSS ; la série de l'ancien CSS doit être non nulle, sinon le verdict est « non concluant »
- AC-PERFBASELINE-4 : Given chaque hypothèse de l'epic (fond pmf, mascotte, CSS bloquant, JS statique, polices), When les chiffres sont lus, Then l'epic sait pour chacune si elle est confirmée, écartée ou non concluante, avec le chiffre et le seuil qui le montrent
- AC-PERFBASELINE-5 : Given les chiffres réels, When les budgets sont fixés, Then ils recalent la décision de l'epic (score mobile de 90 ou plus, aucune longue tâche de peinture sur la bande pmf), sont écrits dans un seul fichier de `robusta-build` que la commande lit et que le README cite, et les chiffres de base du README restent étiquetés de leur commit quand une nouvelle mesure s'y ajoute
- AC-PERFBASELINE-6 : Given les cas limites, When ils sont rejoués, Then Chrome absent ou `dist/client` absent ou plus ancien que les sources arrête la mesure en code 2, sans chiffre, en nommant le prérequis ou `yarn build:robusta` ; un écart entre passes de plus de 10 % de la médiane (score ou plus longue tâche) rejoue la mesure une fois, puis code 2 s'il persiste ; une trace sans bande pmf atteinte est refusée ; une page déjà au-dessus de 90 garde le budget de l'epic ; les trois Locales sont mesurées, pas seulement `en`

## Boundaries

Aucune API entre apps ou modules n'est touchée. Une commande de mesure s'ajoute à l'app `robusta-build`, dans `scripts/` comme les scripts existants ; son nom et ses options relèvent du design.

### CLI API of app `robusta-build` — new

```
yarn measure [--css <git-revision>] [--passes <n>] [--locale <en|fr|es>]
stdout: per CSS state and Locale: Lighthouse score, LCP, TBT, CLS,
        long paint tasks (count, longest ms), weight by resource type
exit 0: budgets met ; exit 1: a budget missed ; exit 2: measure unusable
```

Le fichier de budgets, seul endroit des seuils (budgets, 50 ms, 10 %), est lu par la commande.

## Documentation updates

- create une section « Performance » dans `apps/robusta-build/README.md` — why: la commande de mesure, les budgets et les chiffres de base au même endroit
- change `features/performance-epic/performance.epic.md` — why: hypothèses confirmées ou écartées, budgets recalés (via epicman)

## Dependencies

- Dep 1 : Google Chrome installé en local (`/Applications/Google Chrome.app`) pour la mesure headless
- Dep 2 : le CSS de l'arbre de travail est non commité ; la mesure de l'ancien CSS lit `git show HEAD:` sans toucher à l'arbre
