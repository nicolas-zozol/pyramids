/**
 * Pure parts of the performance measure: budgets, trace reading, medians,
 * verdicts and the printed report. No Chrome, network or disk.
 *
 * Design: ./features/performance-epic/performance-baseline/performance-baseline.design.md
 * Requirements: R-PERFBASELINE-42, R-PERFBASELINE-43, R-PERFBASELINE-63, R-PERFBASELINE-101, R-PERFBASELINE-102, R-PERFBASELINE-103, R-PERFBASELINE-104
 */

const HYPOTHESES = [
  'pmf-background',
  'mascot',
  'blocking-css',
  'static-js',
  'fonts',
];
const PAINT_FAMILY = new Set(['Paint', 'RasterTask', 'ImageDecodeTask']);
const WINDOW_US = 1_000_000;

function assertNumber(value, label) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new Error(`performance-budgets.json: ${label} is not a number`);
  }
  return value;
}

/** The budgets file checked field by field; throws on a missing field or a non-numeric threshold. */
export function readBudgets(json) {
  if (json === null || typeof json !== 'object') {
    throw new Error('performance-budgets.json: not an object');
  }
  const budgets = json.budgets ?? {};
  const hypotheses = json.hypotheses ?? {};
  const read = {
    budgets: {
      minScore: assertNumber(budgets.minScore, 'budgets.minScore'),
      maxLongPaintTasks: assertNumber(
        budgets.maxLongPaintTasks,
        'budgets.maxLongPaintTasks',
      ),
    },
    longPaintTaskMs: assertNumber(json.longPaintTaskMs, 'longPaintTaskMs'),
    maxSpread: assertNumber(json.maxSpread, 'maxSpread'),
    hypotheses: {},
  };
  for (const id of HYPOTHESES) {
    const threshold = hypotheses[id] ?? {};
    read.hypotheses[id] = {
      confirmedAt: assertNumber(threshold.confirmedAt, `${id}.confirmedAt`),
      dismissedBelow: assertNumber(
        threshold.dismissedBelow,
        `${id}.dismissedBelow`,
      ),
    };
  }
  return read;
}

/** Paint-family events starting within 1 s of the pmf-arrival mark; null without the mark. */
export function paintTasks(events, longPaintTaskMs) {
  const mark = events.find((event) => event.name === 'pmf-arrival');
  if (mark === undefined) return null;
  const inWindow = events.filter(
    (event) =>
      event.ph === 'X' &&
      PAINT_FAMILY.has(event.name) &&
      event.ts >= mark.ts &&
      event.ts - mark.ts <= WINDOW_US,
  );
  const durationsMs = inWindow.map((event) => event.dur / 1000);
  return {
    count: durationsMs.filter((ms) => ms >= longPaintTaskMs).length,
    longestMs: durationsMs.length === 0 ? 0 : Math.max(...durationsMs),
  };
}

function kbOf(request) {
  return Number.isFinite(request.transferSize) ? request.transferSize / 1024 : 0;
}

/** Transfer size in KB of each font file, one entry per URL (a preload and a stylesheet request count once). */
export function fontWeightsKb(requests) {
  const byUrl = new Map();
  for (const request of requests) {
    if (request.resourceType !== 'Font') continue;
    byUrl.set(request.url, Math.max(byUrl.get(request.url) ?? 0, kbOf(request)));
  }
  return [...byUrl.values()];
}

/** The weights by kind with the font kind and the total rebuilt from the font files, each counted once. */
export function withFontsOnce(weightKb, fontsKb) {
  const font = fontsKb.reduce((a, b) => a + b, 0);
  return { ...weightKb, font, total: weightKb.total - weightKb.font + font };
}

/** Transfer size in KB of the heaviest request on a path; 0 without a request or a size. */
export function requestWeightKb(requests, path) {
  return Math.max(
    0,
    ...requests.filter((r) => new URL(r.url).pathname === path).map(kbOf),
  );
}

function medianOf(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function medianTree(values) {
  const first = values[0];
  if (typeof first === 'number') return medianOf(values);
  if (Array.isArray(first)) {
    return first.map((_, i) => medianTree(values.map((value) => value[i])));
  }
  if (first !== null && typeof first === 'object') {
    return Object.fromEntries(
      Object.keys(first).map((key) => [
        key,
        medianTree(values.map((value) => value[key])),
      ]),
    );
  }
  return first;
}

/** Median of each figure over the passes. */
export function median(series) {
  return medianTree(series.passes);
}

function strays(values, spread) {
  const mid = medianOf(values);
  return values.some((value) => Math.abs(value - mid) > spread * mid);
}

/** True when the score or the longest paint task of a pass strays from the median by more than maxSpread of it. */
export function unstable(series, budgets) {
  const { passes } = series;
  if (strays(
    passes.map((p) => p.score),
    budgets.maxSpread,
  )) {
    return true;
  }
  const longest = passes.map((p) => p.paint.longestMs);
  const reachesLimit = longest.some((ms) => ms >= budgets.longPaintTaskMs);
  return reachesLimit && strays(longest, budgets.maxSpread);
}

function figureOf(hypothesis, reference, current) {
  switch (hypothesis) {
    case 'pmf-background':
      return reference.paint.count === 0
        ? 0
        : 1 - current.paint.count / reference.paint.count;
    case 'mascot':
      return current.mascot.ratio;
    case 'blocking-css':
      return current.blockingCssGainMs;
    case 'static-js':
      return current.tbtMs;
    default:
      return current.fontsKb.reduce((a, b) => a + b, 0) + current.wordmark.weightKb;
  }
}

function outcomeOf(figure, threshold) {
  if (figure >= threshold.confirmedAt) return 'confirmed';
  if (figure < threshold.dismissedBelow) return 'dismissed';
  return 'inconclusive';
}

/** One verdict per hypothesis, read on the medians of both series. */
export function verdicts(reference, current, budgets) {
  const ref = median(reference);
  const cur = median(current);
  return HYPOTHESES.map((hypothesis) => {
    const threshold = budgets.hypotheses[hypothesis];
    const figure = figureOf(hypothesis, ref, cur);
    const noBaseline = hypothesis === 'pmf-background' && ref.paint.count === 0;
    return {
      hypothesis,
      outcome: noBaseline ? 'inconclusive' : outcomeOf(figure, threshold),
      figure,
      threshold,
    };
  });
}

function budgetLines(current, budgets) {
  const cur = median(current);
  return [
    {
      met: cur.score >= budgets.budgets.minScore,
      text: `${current.locale} score ${round(cur.score)} (min ${budgets.budgets.minScore})`,
    },
    {
      met: cur.paint.count <= budgets.budgets.maxLongPaintTasks,
      text: `${current.locale} long paint tasks ${round(cur.paint.count)} (max ${budgets.budgets.maxLongPaintTasks})`,
    },
  ];
}

/** One line per budget the current series misses; empty when all met. */
export function missedBudgets(current, budgets) {
  return budgetLines(current, budgets)
    .filter((line) => !line.met)
    .map((line) => line.text);
}

function round(value, digits = 1) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function seriesHeader(series) {
  return `${series.locale} ${series.css}: ${series.revision}, ${series.measuredAt}`;
}

function pairRows(reference, current) {
  const ref = median(reference);
  const cur = median(current);
  const row = (label, pick, digits = 1) =>
    `  ${label.padEnd(28)}${String(round(pick(ref), digits)).padStart(10)}${String(round(pick(cur), digits)).padStart(10)}`;
  const kinds = ['document', 'script', 'stylesheet', 'image', 'font', 'other', 'total'];
  return [
    `  ${''.padEnd(28)}${'reference'.padStart(10)}${'current'.padStart(10)}`,
    row('score', (p) => p.score),
    row('LCP ms', (p) => p.lcpMs, 0),
    row('TBT ms', (p) => p.tbtMs, 0),
    row('CLS', (p) => p.cls, 3),
    row('long paint tasks', (p) => p.paint.count),
    row('longest paint task ms', (p) => p.paint.longestMs),
    ...kinds.map((kind) => row(`weight KB ${kind}`, (p) => p.weightKb[kind])),
    row('mascot served px', (p) => p.mascot.servedPx, 0),
    row('mascot displayed px', (p) => p.mascot.displayedPx, 0),
    row('wordmark served px', (p) => p.wordmark.servedPx, 0),
    row('wordmark displayed px', (p) => p.wordmark.displayedPx, 0),
    ...cur.fontsKb.map((_, i) =>
      row(`font file ${i + 1} KB`, (p) => p.fontsKb[i] ?? 0),
    ),
  ];
}

function verdictLine(verdict) {
  const { threshold } = verdict;
  return `  ${verdict.hypothesis} ${verdict.outcome} ${round(verdict.figure, 2)} (confirmed at ${threshold.confirmedAt}, dismissed below ${threshold.dismissedBelow})`;
}

/** The report printed on stdout for every pair of series. */
export function render(pairs, budgets) {
  const lines = [];
  for (const [reference, current] of pairs) {
    lines.push(seriesHeader(reference), seriesHeader(current), '');
    lines.push(...pairRows(reference, current), '');
    lines.push(...verdicts(reference, current, budgets).map(verdictLine), '');
  }
  for (const [, current] of pairs) {
    for (const line of budgetLines(current, budgets)) {
      lines.push(`budget ${line.text}: ${line.met ? 'met' : 'missed'}`);
    }
  }
  return `${lines.join('\n')}\n`;
}

/** 2 when unusable, else 1 on a missed budget, else 0. */
export function exitCode(unusable, missed) {
  if (unusable) return 2;
  return missed.length > 0 ? 1 : 0;
}
