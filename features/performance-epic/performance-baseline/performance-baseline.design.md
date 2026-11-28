# Design: Mesurer la page RB Compound et fixer les budgets

**Last update:** 2026-11-28
**Feature:** performance-baseline
**Infix:** PERFBASELINE
**Status:** APPROVED (2026-11-28 — validated by boss atw)
**Sources:** [story](performance-baseline.story.md), [brainstorm](performance-baseline.brainstorm.md), [epic](../performance.epic.md)

## Goal

Une commande `yarn measure` de l'app `robusta-build` construit la révision de référence dans un worktree temporaire, sert les deux builds en local avec gzip, et mesure `/rb-compound` dans chaque Locale : Lighthouse mobile, une trace de défilement jusqu'à la bande pmf, les poids. Elle imprime les deux séries côte à côte, un verdict par hypothèse de l'epic et l'état des budgets, lus dans un seul fichier. Aucune correction du site : `rb-compound.css` n'est ni édité ni lu autrement que par la build. Le pourquoi : [story](performance-baseline.story.md).

## Boundaries

Aucune API entre apps ou modules ne change. L'app `robusta-build` gagne une commande, deux fichiers dans `scripts/` et un fichier de budgets.

```
  Arrow = depends on, from client code to the API it uses.
  Zoom: the files the story adds to app `robusta-build`.

  maintainer shell
      │ CLI: yarn measure
      ↓
  scripts/measure-performance.mjs [new]
      │                  │                    │
      │ library          │ reads              │ library, CLI
      ↓                  ↓                    ↓
  scripts/           performance-          lighthouse, puppeteer-core,
  performance-       budgets.json [new]    git, Google Chrome
  report.mjs [new]                         (outside the workspace)
```

### CLI API of app `robusta-build` — new

Script `measure` de `apps/robusta-build/package.json` : `node scripts/measure-performance.mjs`. Lancé depuis l'app, ou depuis la racine par `yarn workspace @robusta/robusta-build run measure`.

```
yarn measure [--css <git-revision>] [--passes <n>] [--locale <en|fr|es>]

  --css      reference revision, default HEAD; its app is built in a
             temporary worktree. The current series is the working tree's
             dist/client.
  --passes   passes per series, integer >= 1, default 5
  --locale   one Locale only; default: en, fr and es

stdout  1. one header line per series: css state, revision, short sha
           ("+ working tree" when the app has uncommitted changes), ISO date
        2. per Locale, reference and current side by side: score, LCP ms,
           TBT ms, CLS, long paint tasks (count, longest ms), weight KB by
           resource type and total, mascot and wordmark served/displayed px,
           weight KB of each font file
        3. per Locale, one verdict line per hypothesis:
           <hypothesis> <confirmed|dismissed|inconclusive> <figure>
           (confirmed at <x>, dismissed below <y>)
        4. one line per budget of the current series: met | missed
stderr  the reason of an exit 2, one line, naming the prerequisite or the
        series; nothing on stdout in that case

exit 0  every budget met
exit 1  a budget missed
exit 2  measure unusable: usage error, prerequisite missing, stale build,
        reference build failed, page answered a 404, trace without arrival
        on the pmf band, spread still above the limit after one replay
```

Precedence : 2 sur 1 sur 0.

### Format `performance-budgets.json` of app `robusta-build` — new

Lu par la commande, cité par le README, jamais écrit par la commande. Seul endroit des seuils.

```ts
type HypothesisId =
  'pmf-background' | 'mascot' | 'blocking-css' | 'static-js' | 'fonts';

type Threshold = {
  confirmedAt: number;     // figure >= confirmedAt → confirmed
  dismissedBelow: number;  // figure < dismissedBelow → dismissed
};

type Budgets = {
  budgets: { minScore: number; maxLongPaintTasks: number };
  longPaintTaskMs: number; // 50
  maxSpread: number;       // 0.10, share of the median
  hypotheses: Record<HypothesisId, Threshold>;
};
```

Valeurs initiales : `minScore` 90 et `maxLongPaintTasks` 0, la décision de l'epic ; `longPaintTaskMs` 50, `maxSpread` 0.10. Seuils des hypothèses, `confirmedAt` / `dismissedBelow` :

- `pmf-background` : 0.5 / 0.1, réduction des longues tâches
- `mascot` : 2 / 1.25, largeur servie sur largeur affichée
- `blocking-css` : 300 / 100, ms de gain sur FCP
- `static-js` : 200 / 100, ms de TBT, 200 étant la borne « bon » de Lighthouse mobile
- `fonts` : 150 / 75, KB des polices et du wordmark

### library API of package `scripts` in app `robusta-build` — modified

Fichier nouveau `scripts/performance-report.mjs` : les parties pures, sans Chrome, réseau ni disque. Client code : `scripts/measure-performance.mjs` et `scripts/performance-report.spec.ts`.

Types :

```ts
type Locale = 'en' | 'fr' | 'es';
type TraceEvent; // a Chrome trace event as recorded: name, ph, ts, dur (µs)
type PaintTasks = { count: number; longestMs: number };

type Pass = {
  score: number;           // Lighthouse performance, 0-100
  lcpMs: number;
  tbtMs: number;
  cls: number;
  paint: PaintTasks;
  // … weight by resource type, mascot, wordmark and font figures
};

type Series = {
  css: 'reference' | 'current';
  revision: string;        // "HEAD 53beaad", "53beaad + working tree"
  measuredAt: string;      // ISO date
  locale: Locale;
  passes: Pass[];
};

type Verdict = {
  hypothesis: HypothesisId;
  outcome: 'confirmed' | 'dismissed' | 'inconclusive';
  figure: number;
  threshold: Threshold;
};
```

Interfaces :

```ts
interface PerformanceReport {
  /** throws on a missing field or a non-numeric threshold */
  readBudgets(json: unknown): Budgets;
  /** paint-family events starting within 1 s of the `pmf-arrival` mark;
      null when the trace has no such mark */
  paintTasks(events: TraceEvent[], longPaintTaskMs: number): PaintTasks | null;
  /** median of each figure over the passes */
  median(series: Series): Pass;
  /** true when the score or the longest paint task of a pass strays from
      the median by more than maxSpread of it */
  unstable(series: Series, budgets: Budgets): boolean;
  verdicts(reference: Series, current: Series, budgets: Budgets): Verdict[];
  /** one line per budget the current series misses; empty when all met */
  missedBudgets(current: Series, budgets: Budgets): string[];
  render(pairs: [Series, Series][], budgets: Budgets): string;
  exitCode(unusable: boolean, missed: string[]): 0 | 1 | 2;
}
```

Client code, dans `scripts/measure-performance.mjs` :

```ts
import { readBudgets, paintTasks, unstable, missedBudgets, render, exitCode }
  from './performance-report.mjs';

const budgets = readBudgets(JSON.parse(await readFile(budgetsFile, 'utf8')));
const paint = paintTasks(trace.traceEvents, budgets.longPaintTaskMs);
if (paint === null) unusable(`no arrival on the pmf band: ${locale} ${css}`);
process.stdout.write(render(pairs, budgets));
const missed = pairs.flatMap(([, cur]) => missedBudgets(cur, budgets));
process.exit(exitCode(false, missed));
```

Erreurs et règles :

- Seul `readBudgets` lève. `measure-performance.mjs` traduit toute levée et tout prérequis manquant en une ligne sur stderr et le code 2, avant d'imprimer le moindre chiffre.
- `paintTasks` ne connaît que les noms d'événements `Paint`, `RasterTask`, `ImageDecodeTask`, en événements complets (`ph: 'X'`) ; `longestMs` est la plus longue de cette famille dans la fenêtre, longue ou non.
- `verdicts` lit la médiane ; `pmf-background` vaut `inconclusive` quand la médiane du nombre de longues tâches de la référence est 0, quelle que soit la figure.

## Technical Constraints

- Node 22.18, le plancher du projet (`.nvmrc`), inchangé : `lighthouse` 12.8.2 exige Node 18.16 ou plus, `puppeteer-core` 25.19.0 Node 22.12 ou plus.
- `lighthouse` 12.8.2 et `puppeteer-core` 25.19.0, épinglés à la version exacte en `devDependencies` de `robusta-build`. Lighthouse 12.8.2 dépend de `puppeteer-core` ^24.17.1 : deux copies. Chrome est lancé par `puppeteer-core` 25.19.0 avec `--remote-debugging-port` sur un port libre ; Lighthouse s'y connecte avec sa propre copie, `lighthouse(url, { port, … }, config)`, sans page passée (OQ-PERFBASELINE-6).
- Chrome : `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` en `executablePath`, headless. `puppeteer-core` ne télécharge rien. macOS seulement, le mainteneur étant le seul public (brainstorm, axe 2).
- Lighthouse en configuration mobile par défaut, `onlyCategories: ['performance']`, throttling simulé. Audits lus : `total-blocking-time`, `largest-contentful-paint`, `cumulative-layout-shift`, `resource-summary`, `render-blocking-insight`.
- Trace : émulation `Emulation.setDeviceMetricsOverride` aux métriques de Lighthouse mobile (412 × 823, DPR 1.75, mobile, tactile), CPU ralenti × 4, le facteur de Lighthouse mobile, constante de la commande. Catégories `devtools.timeline`, `disabled-by-default-devtools.timeline`, `blink.user_timing`.
- Raster anticipé : Chrome rastérise les tuiles avant leur entrée dans la vue. Sur l'ancien CSS, les tâches de raster de la bande tombent 14 à 220 ms avant son entrée dans la vue, au pas de molette de 400 px ; une marque posée à l'entrée dans la vue les laisse hors fenêtre. La marge de 200 % (environ 1 650 px CSS) devance la vue de plusieurs pas de molette (OQ-PERFBASELINE-7).
- Worktree de référence : `git worktree add --detach` dans `os.tmpdir()`, hors du dépôt. Pas de `yarn` dedans, il n'a pas d'install : `node_modules` de la racine et de l'app y sont des liens vers le checkout principal, sans réseau. Les modules, design system compris, viennent donc du `dist/` du checkout principal : seule l'app est à la révision de référence.
- Scripts en `.mjs` avec JSDoc, imports locaux en `.mjs`, comme les scripts existants. vitest prend déjà `scripts/**/*.spec.ts`.
- Netlify installe les `devDependencies` : les deux paquets alourdissent l'install sans rien télécharger d'autre ; `yarn.lock` change.
- Durée : trois Locales, deux séries, cinq passes de Lighthouse et de trace, plus la build de référence : plusieurs minutes. Les passes sont séquentielles, un seul Chrome à la fois.

## Requirements

Commande et prérequis :

- R-PERFBASELINE-01: `yarn measure` mesure `/rb-compound`, `/fr/rb-compound` et `/es/rb-compound` ; `--locale` restreint à une Locale.
- R-PERFBASELINE-02: une option inconnue, `--passes` qui n'est pas un entier de 1 ou plus, ou `--locale` hors de `en`, `fr`, `es` arrête en code 2 avec l'usage.
- R-PERFBASELINE-03: avant toute mesure, dans cet ordre : Chrome à son chemin, `dist/client/rb-compound.html` présent et plus récent que tout fichier de `apps/robusta-build/src`, révision `--css` résolue par `git rev-parse --verify`, `performance-budgets.json` lisible. Le premier manquant arrête en code 2 en le nommant, ou en nommant `yarn build:robusta` pour la build.
- R-PERFBASELINE-04: le serveur local (`node:http`, `127.0.0.1`, port libre) sert un dossier de build : `/<chemin>` répond `<chemin>.html`, HTML, CSS, JS, SVG et JSON partent en gzip quand la requête l'accepte. Il s'arrête en fin de commande.
- R-PERFBASELINE-05: une requête de la page qui reçoit un 404 rend la série inutilisable, code 2. L'ancien état ne réclame pas `pmf-dirt.webp`.

Séries :

- R-PERFBASELINE-21: la série `reference` est construite dans un worktree détaché de la révision `--css` : `scripts/emit-v1-map.mjs`, `scripts/copy-article-images.mjs`, puis `vite build` depuis l'app du worktree. Un échec de build arrête en code 2.
- R-PERFBASELINE-22: le worktree est retiré (`git worktree remove --force`) en fin de commande, sur erreur et sur interruption comprises. L'arbre de travail n'est jamais écrit.
- R-PERFBASELINE-23: la série `current` est `apps/robusta-build/dist/client` de l'arbre de travail, tel quel.
- R-PERFBASELINE-24: chaque série porte sa révision, son sha court, la mention `+ working tree` si l'app a des changements non commités, et la date de sa mesure.

Lighthouse et poids :

- R-PERFBASELINE-41: une passe Lighthouse par page neuve ; chiffres retenus : score × 100, LCP, TBT, CLS, et `transferSize` par type de ressource (`document`, `script`, `stylesheet`, `image`, `font`, `other`) et total, compressés.
- R-PERFBASELINE-42: chaque figure d'une série est la médiane de ses passes.
- R-PERFBASELINE-43: une série `unstable` est rejouée une fois en entier ; encore instable, code 2 en nommant la série. L'écart sur la plus longue tâche ne compte que si une passe atteint `longPaintTaskMs`.

Trace de la bande pmf :

- R-PERFBASELINE-61: l'arrivée sur la bande est l'entrée de `.rb-pmf` dans la marge de raster de Chrome, pas dans la vue. Un script injecté avant le chargement observe `.rb-pmf` (IntersectionObserver, `rootMargin: '0px 0px 200% 0px'`, deux hauteurs de vue sous la vue) et pose `performance.mark('pmf-arrival')` à sa première entrée dans cette marge.
- R-PERFBASELINE-62: la trace démarre après `load`, la page défile à la molette par pas jusqu'à l'entrée de `.rb-pmf` dans la vue, et la trace s'arrête une seconde après cette entrée. La fenêtre comptée court de la marque `pmf-arrival` à une seconde après, donc toujours dans la trace. Une passe de trace par passe Lighthouse.
- R-PERFBASELINE-63: une trace sans marque est refusée : code 2, en nommant la Locale et la série.

Images et polices :

- R-PERFBASELINE-81: pour la mascotte `.rb-pmf-tux` et le wordmark `.rb-logo-word` : largeur servie (`naturalWidth`) contre largeur affichée en pixels d'appareil (`clientWidth` × DPR de l'émulation), et poids transféré.
- R-PERFBASELINE-82: une police n'a pas de taille affichée : sa figure est le poids transféré de chaque fichier de police.

Verdicts et budgets :

- R-PERFBASELINE-101: `apps/robusta-build/performance-budgets.json` porte tous les seuils : budgets, 50 ms, 10 %, seuils des hypothèses. Aucune constante de seuil dans les scripts.
- R-PERFBASELINE-102: verdict par hypothèse et par Locale : figure ≥ `confirmedAt` → `confirmed`, figure < `dismissedBelow` → `dismissed`, sinon `inconclusive`. Figures : `pmf-background`, 1 − (longues tâches current / reference) ; `mascot`, servie / affichée ; `blocking-css`, gain en ms sur FCP de `render-blocking-insight` ; `static-js`, TBT ; `fonts`, KB des polices et du wordmark. Toutes sur la série `current` sauf `pmf-background`.
- R-PERFBASELINE-103: les budgets se jugent sur la série `current` de chaque Locale mesurée : score médian ≥ `minScore`, nombre médian de longues tâches ≤ `maxLongPaintTasks`.
- R-PERFBASELINE-104: la commande ne dérive aucun budget des chiffres. Un changement de valeur du fichier se fait à la main et passe par l'epic ; une page déjà au-dessus de 90 garde `minScore` à 90.

## Acceptance Criteria

- AC-PERFBASELINE-1 : Given la build de production et Google Chrome installé, When le mainteneur lance la mesure documentée, Then il obtient pour la page RB Compound le score Lighthouse mobile, ses métriques et le poids par type de ressource, sans autre installation que `yarn install`
- AC-PERFBASELINE-2 : Given l'ancien CSS puis l'actuel mesurés dans la même session sur la même machine, When les séries sont consignées, Then elles sont côte à côte, chacune porte sa date et son commit, et l'écart du fond pmf se lit directement
- AC-PERFBASELINE-3 : Given le défilement jusqu'à la bande pmf, When la trace est relevée, Then le nombre et la durée des longues tâches de peinture, comptées de l'arrivée sur la bande à une seconde après, sont consignés pour chaque CSS ; la série de l'ancien CSS doit être non nulle, sinon le verdict est « non concluant »
- AC-PERFBASELINE-4 : Given chaque hypothèse de l'epic (fond pmf, mascotte, CSS bloquant, JS statique, polices), When les chiffres sont lus, Then l'epic sait pour chacune si elle est confirmée, écartée ou non concluante, avec le chiffre et le seuil qui le montrent
- AC-PERFBASELINE-5 : Given les chiffres réels, When les budgets sont fixés, Then ils recalent la décision de l'epic (score mobile de 90 ou plus, aucune longue tâche de peinture sur la bande pmf), sont écrits dans un seul fichier de `robusta-build` que la commande lit et que le README cite, et les chiffres de base du README restent étiquetés de leur commit quand une nouvelle mesure s'y ajoute
- AC-PERFBASELINE-6 : Given les cas limites, When ils sont rejoués, Then Chrome absent ou `dist/client` absent ou plus ancien que les sources arrête la mesure en code 2, sans chiffre, en nommant le prérequis ou `yarn build:robusta` ; un écart entre passes de plus de 10 % de la médiane (score ou plus longue tâche) rejoue la mesure une fois, puis code 2 s'il persiste ; une trace sans bande pmf atteinte est refusée ; une page déjà au-dessus de 90 garde le budget de l'epic ; les trois Locales sont mesurées, pas seulement `en`

Edge cases to test:

- La référence n'a aucune longue tâche de peinture : `pmf-background` est `inconclusive`, jamais `dismissed`.
- Une figure entre `dismissedBelow` et `confirmedAt` : `inconclusive`, avec la figure.
- Une trace sans marque `pmf-arrival` : refusée, code 2.
- Une longue tâche avant la marque, au chargement : hors fenêtre, non comptée.
- Une tâche de raster de la bande avant son entrée dans la vue, après son entrée dans la marge : dans la fenêtre, comptée.
- Un écart de plus de 10 % sur le score : série rejouée une fois, code 2 s'il persiste ; toutes les passes sous 50 ms : l'écart de la plus longue tâche ne compte pas.
- `dist/client` plus ancien qu'un fichier de `src` : code 2 nommant `yarn build:robusta`, aucun chiffre sur stdout.
- Un budget manqué et une série inutilisable dans la même commande : code 2.
- Score current au-dessus de 90 : budget tenu, `minScore` reste 90.
- Sans `--locale`, les trois Locales sont mesurées ; avec `--locale fr`, la seule `fr`.

## Dependencies

- Depends on: Google Chrome installé (story, Dep 1).
- Blocks: les stories des batches B2 et B3 de l'[epic](../performance.epic.md).
- Tant que le port pmf-background n'est pas commité, `HEAD` porte l'ancien CSS et `--css` garde sa valeur par défaut ; après ce commit, l'ancien CSS se mesure avec `--css <commit qui le précède>`.

## Open Questions & Gaps

- OQ-PERFBASELINE-6: Lighthouse reçoit-il la page de `puppeteer-core` 25, ou se connecte-t-il à Chrome par le port de débogage avec sa propre copie ?
- Proposition: par le port : `lighthouse(url, { port }, config)` sans page, Lighthouse 12.8.2 se connectant avec son `puppeteer-core` 24.
- Rationale: Lighthouse 12.8.2 est construit sur `puppeteer-core` 24 ; lui passer une page de la version 25 croise deux versions majeures, alors que la connexion par port est son chemin par défaut.
- Rloq: false
- Resolution: lgtm (designman)

- OQ-PERFBASELINE-7: De combien la marge d'arrivée sur la bande pmf devance-t-elle la vue : une hauteur de vue, au ras des 220 ms mesurés, ou deux ?
- Proposition: deux hauteurs de vue, `rootMargin: '0px 0px 200% 0px'`, constante de la commande comme le pas de molette.
- Rationale: une hauteur de vue (823 px) couvre à peine deux pas de molette, soit l'avance mesurée sans marge ; deux la couvrent avec de la marge, et la fenêtre d'une seconde reste dans la trace qui s'arrête une seconde après l'entrée dans la vue.
- Rloq: false
- Resolution: lgtm (designman)
