import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  exitCode,
  fontWeightsKb,
  median,
  withFontsOnce,
  missedBudgets,
  paintTasks,
  readBudgets,
  render,
  requestWeightKb,
  unstable,
  verdicts,
} from './performance-report.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const budgets = readBudgets(
  JSON.parse(
    readFileSync(join(HERE, '..', 'performance-budgets.json'), 'utf8'),
  ),
);

const mark = (ts: number) => ({ name: 'pmf-arrival', ph: 'R', ts });
const task = (name: string, ts: number, ms: number) => ({
  name,
  ph: 'X',
  ts,
  dur: ms * 1000,
});

function pass(over: Record<string, unknown> = {}) {
  return {
    score: 95,
    lcpMs: 1800,
    tbtMs: 50,
    cls: 0,
    paint: { count: 0, longestMs: 20 },
    weightKb: { document: 30, script: 100, stylesheet: 40, image: 200, font: 60, other: 0, total: 430 },
    mascot: { servedPx: 400, displayedPx: 350, ratio: 400 / 350, weightKb: 80 },
    wordmark: { servedPx: 300, displayedPx: 280, ratio: 300 / 280, weightKb: 10 },
    fontsKb: [30, 30],
    blockingCssGainMs: 40,
    ...over,
  };
}

function series(css: 'reference' | 'current', passes: unknown[]) {
  return {
    css,
    revision: 'HEAD 53beaad',
    measuredAt: '2026-11-28T10:00:00Z',
    locale: 'en',
    passes,
  };
}

describe('readBudgets', () => {
  it('returns the file as budgets', () => {
    expect(budgets.budgets.minScore).toBe(90);
    expect(budgets.longPaintTaskMs).toBe(50);
  });

  it('throws on a missing field', () => {
    expect(() => readBudgets({ budgets: { minScore: 90 } })).toThrow();
  });

  it('throws on a non-numeric threshold', () => {
    const bad = JSON.parse(JSON.stringify(budgets));
    bad.hypotheses.mascot.confirmedAt = 'two';
    expect(() => readBudgets(bad)).toThrow();
  });
});

describe('paintTasks', () => {
  it('returns null without the pmf-arrival mark', () => {
    expect(paintTasks([task('Paint', 0, 80)], 50)).toBeNull();
  });

  it('counts long paint-family tasks within one second after the mark', () => {
    const events = [
      mark(1_000_000),
      task('Paint', 1_100_000, 80),
      task('RasterTask', 1_200_000, 60),
      task('ImageDecodeTask', 1_300_000, 10),
      task('Layout', 1_400_000, 300),
    ];
    expect(paintTasks(events, 50)).toEqual({ count: 2, longestMs: 80 });
  });

  it('ignores a long task before the mark', () => {
    const events = [task('Paint', 100, 200), mark(1_000_000)];
    expect(paintTasks(events, 50)).toEqual({ count: 0, longestMs: 0 });
  });

  it('ignores a task starting more than one second after the mark', () => {
    const events = [mark(0), task('Paint', 1_000_001, 90)];
    expect(paintTasks(events, 50)).toEqual({ count: 0, longestMs: 0 });
  });

  it('ignores events that are not complete events', () => {
    const events = [mark(0), { name: 'Paint', ph: 'B', ts: 10, dur: 90_000 }];
    expect(paintTasks(events, 50)).toEqual({ count: 0, longestMs: 0 });
  });
});

describe('median', () => {
  it('takes the median of each figure', () => {
    const s = series('current', [
      pass({ score: 80 }),
      pass({ score: 90 }),
      pass({ score: 100 }),
    ]);
    expect(median(s).score).toBe(90);
  });

  it('takes the median of the paint figures', () => {
    const s = series('current', [
      pass({ paint: { count: 1, longestMs: 60 } }),
      pass({ paint: { count: 3, longestMs: 90 } }),
      pass({ paint: { count: 2, longestMs: 70 } }),
    ]);
    expect(median(s).paint).toEqual({ count: 2, longestMs: 70 });
  });
});

describe('unstable', () => {
  it('is false when the passes agree', () => {
    const s = series('current', [pass(), pass(), pass()]);
    expect(unstable(s, budgets)).toBe(false);
  });

  it('is true when a score strays by more than 10 % of the median', () => {
    const s = series('current', [
      pass({ score: 100 }),
      pass({ score: 100 }),
      pass({ score: 80 }),
    ]);
    expect(unstable(s, budgets)).toBe(true);
  });

  it('ignores the longest task spread while every pass stays under 50 ms', () => {
    const s = series('current', [
      pass({ paint: { count: 0, longestMs: 5 } }),
      pass({ paint: { count: 0, longestMs: 40 } }),
      pass({ paint: { count: 0, longestMs: 10 } }),
    ]);
    expect(unstable(s, budgets)).toBe(false);
  });

  it('counts the longest task spread once a pass reaches 50 ms', () => {
    const s = series('current', [
      pass({ paint: { count: 1, longestMs: 60 } }),
      pass({ paint: { count: 1, longestMs: 200 } }),
      pass({ paint: { count: 1, longestMs: 60 } }),
    ]);
    expect(unstable(s, budgets)).toBe(true);
  });
});

describe('verdicts', () => {
  const find = (vs: { hypothesis: string }[], h: string) =>
    vs.find((v) => v.hypothesis === h) as unknown as {
      outcome: string;
      figure: number;
    };

  it('is inconclusive for the pmf background when the reference has no long task', () => {
    const ref = series('reference', [pass()]);
    const cur = series('current', [pass()]);
    expect(find(verdicts(ref, cur, budgets), 'pmf-background').outcome).toBe(
      'inconclusive',
    );
  });

  it('confirms the pmf background on a halved count', () => {
    const ref = series('reference', [pass({ paint: { count: 4, longestMs: 90 } })]);
    const cur = series('current', [pass({ paint: { count: 1, longestMs: 60 } })]);
    const v = find(verdicts(ref, cur, budgets), 'pmf-background');
    expect(v.outcome).toBe('confirmed');
    expect(v.figure).toBeCloseTo(0.75);
  });

  it('dismisses the pmf background when the count barely moves', () => {
    const ref = series('reference', [pass({ paint: { count: 10, longestMs: 90 } })]);
    const cur = series('current', [pass({ paint: { count: 10, longestMs: 90 } })]);
    expect(find(verdicts(ref, cur, budgets), 'pmf-background').outcome).toBe(
      'dismissed',
    );
  });

  it('is inconclusive between dismissedBelow and confirmedAt, with the figure', () => {
    const ref = series('reference', [pass()]);
    const cur = series('current', [pass({ tbtMs: 150 })]);
    const v = find(verdicts(ref, cur, budgets), 'static-js');
    expect(v.outcome).toBe('inconclusive');
    expect(v.figure).toBe(150);
  });

  it('confirms the mascot on a served width twice the displayed one', () => {
    const ref = series('reference', [pass()]);
    const cur = series('current', [
      pass({ mascot: { servedPx: 800, displayedPx: 350, ratio: 800 / 350, weightKb: 300 } }),
    ]);
    expect(find(verdicts(ref, cur, budgets), 'mascot').outcome).toBe(
      'confirmed',
    );
  });

  it('sums fonts and wordmark weight for the fonts hypothesis', () => {
    const ref = series('reference', [pass()]);
    const cur = series('current', [pass({ fontsKb: [100, 60] })]);
    const v = find(verdicts(ref, cur, budgets), 'fonts');
    expect(v.figure).toBe(170);
    expect(v.outcome).toBe('confirmed');
  });

  it('reads the blocking css gain', () => {
    const ref = series('reference', [pass()]);
    const cur = series('current', [pass({ blockingCssGainMs: 350 })]);
    expect(find(verdicts(ref, cur, budgets), 'blocking-css').outcome).toBe(
      'confirmed',
    );
  });
});

describe('missedBudgets', () => {
  it('is empty when the median score is 90 or more and no long task', () => {
    expect(missedBudgets(series('current', [pass({ score: 97 })]), budgets)).toEqual([]);
  });

  it('keeps the score budget at 90 for a page above it', () => {
    expect(missedBudgets(series('current', [pass({ score: 100 })]), budgets)).toEqual([]);
  });

  it('names the score when under 90', () => {
    const missed = missedBudgets(series('current', [pass({ score: 70 })]), budgets);
    expect(missed).toHaveLength(1);
    expect(missed[0]).toContain('score');
  });

  it('names the long paint tasks when any', () => {
    const missed = missedBudgets(
      series('current', [pass({ paint: { count: 2, longestMs: 80 } })]),
      budgets,
    );
    expect(missed).toHaveLength(1);
    expect(missed[0]).toContain('long paint tasks');
  });
});

describe('exitCode', () => {
  it('is 0 with nothing missed', () => {
    expect(exitCode(false, [])).toBe(0);
  });
  it('is 1 with a missed budget', () => {
    expect(exitCode(false, ['x'])).toBe(1);
  });
  it('is 2 when unusable, even with a missed budget', () => {
    expect(exitCode(true, ['x'])).toBe(2);
  });
});

describe('render', () => {
  const ref = series('reference', [pass({ paint: { count: 4, longestMs: 90 } })]);
  const cur = series('current', [pass()]);
  const out = render([[ref, cur]], budgets);

  it('prints one header line per series with revision and date', () => {
    expect(out).toContain('reference');
    expect(out).toContain('HEAD 53beaad');
    expect(out).toContain('2026-11-28');
  });

  it('prints a verdict line per hypothesis', () => {
    for (const h of ['pmf-background', 'mascot', 'blocking-css', 'static-js', 'fonts']) {
      expect(out).toContain(h);
    }
  });

  it('prints one line per budget, met or missed', () => {
    expect(out).toMatch(/met/);
  });
});

describe('fontWeightsKb', () => {
  const font = (url: string, transferSize?: number) => ({
    url,
    resourceType: 'Font',
    transferSize,
  });

  it('counts a font URL once when the preload and the stylesheet both request it', () => {
    const requests = [
      font('http://x/a.woff2', 2048),
      font('http://x/b.woff2', 1024),
      font('http://x/a.woff2', 2048),
    ];
    expect(fontWeightsKb(requests)).toEqual([2, 1]);
  });

  it('ignores a request that is not a font', () => {
    const image = { url: 'http://x/a.svg', resourceType: 'Image', transferSize: 4096 };
    expect(fontWeightsKb([image, font('http://x/a.woff2', 1024)])).toEqual([1]);
  });

  it('counts a font without a transfer size as 0 rather than NaN', () => {
    expect(fontWeightsKb([font('http://x/a.woff2')])).toEqual([0]);
  });
});

describe('requestWeightKb', () => {
  it('reads the transfer size of the request on the path', () => {
    const requests = [{ url: 'http://x/assets/w.svg', transferSize: 2048 }];
    expect(requestWeightKb(requests, '/assets/w.svg')).toBe(2);
  });

  it('is 0 without a request, or without a transfer size', () => {
    expect(requestWeightKb([], '/assets/w.svg')).toBe(0);
    expect(requestWeightKb([{ url: 'http://x/assets/w.svg' }], '/assets/w.svg')).toBe(0);
  });

  it('keeps the heaviest of several requests on the same path', () => {
    const requests = [
      { url: 'http://x/assets/w.svg', transferSize: 0 },
      { url: 'http://x/assets/w.svg', transferSize: 2048 },
    ];
    expect(requestWeightKb(requests, '/assets/w.svg')).toBe(2);
  });
});

describe('withFontsOnce', () => {
  it('replaces the font weight by the sum of the files and corrects the total', () => {
    const weightKb = { document: 10, font: 134, other: 0, total: 144 };
    expect(withFontsOnce(weightKb, [30, 30])).toEqual({
      document: 10,
      font: 60,
      other: 0,
      total: 70,
    });
  });
});
