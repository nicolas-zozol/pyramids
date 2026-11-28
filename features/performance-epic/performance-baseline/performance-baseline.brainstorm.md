# Brainstorm : Mesurer la page RB Compound et fixer les budgets

**Date :** 2026-11-28
**Participants:** bsman (autonomous)
**Infix :** PERFBASELINE
**Story :** [performance-baseline.story.md](performance-baseline.story.md)

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Décision (autonome):** for review.

---

## Acceptance Criteria challenge

Verdict per AC of the story.

- AC-PERFBASELINE-1: testable (the command runs from a clean checkout and prints the score, the metrics and the weight per resource type). Insufficient as written: "sans autre installation que `yarn install`" contradicts Dep 1, Google Chrome installed on the machine. The machine prerequisite is real and must be stated.
- AC-PERFBASELINE-2: testable, business language. The side-by-side reading is the deliverable; the AC does not say the two series must come from the same machine and the same session. Without it, the gap mixes pmf-background and machine noise.
- AC-PERFBASELINE-3: testable once "longue tâche de peinture" is defined. SVG `feTurbulence` rasterization runs on raster threads, not on the main thread: a main-thread "long task" (50 ms) would miss it. The AC needs a definition that covers paint and raster work.
- AC-PERFBASELINE-4: testable, five hypotheses named. Each verdict (confirmed or dismissed) needs a stated threshold, otherwise "confirmed" is an opinion.
- AC-PERFBASELINE-5: testable. "Un seul endroit" is clear; the AC does not say whether the budgets or the measured baseline live there, and a baseline goes stale as soon as the first fix lands.
- AC-PERFBASELINE-6: sufficient on the four cases it lists; it says nothing on how wide the gap between passes may be, nor on a measure that is unusable for another reason (Chrome missing, build absent).

Business edge cases proposed to storyman (Given/When/Then):

- Proposed to storyman: Given the measure runs on a machine without Google Chrome, When the maintainer launches it, Then it stops with exit 2 and a message naming Chrome as the missing prerequisite, and no figure is printed.
- Proposed to storyman: Given `dist/client` is absent or older than the sources, When the maintainer launches the measure, Then it refuses (exit 2) and names `yarn build:robusta`, instead of measuring a stale build.
- Proposed to storyman: Given the old CSS and the current CSS are measured in two sessions, When the two series are written side by side, Then each series carries the date and the commit it was measured at, so a series is never compared with one from another machine state.
- Proposed to storyman: Given a hypothesis whose figure lands between the "confirmed" and "dismissed" thresholds, When the epic reads the verdict, Then the verdict reads "inconclusive" with the figure, never forced to one side.
- Proposed to storyman: Given the baseline written in the README after the first fix has landed, When the command is replayed, Then the old figures stay labelled with their commit and the new run is added, not substituted.
- Proposed to storyman: Given the pmf band renders below the fold on a 390 px page, When the scroll reaches it, Then the trace window opens at the arrival on the band and not at the page load, so a long task at load is not counted as a pmf task.

---

## 1. Product Role

**Problème:** the epic rests on hypotheses read in the code; no figure exists.

**Décision (autonome):** the story delivers a measurement tool and its first readings, plus the budgets. It is a measure, not a correction and not a CI gate.

**Rationale:** B2 and B3 are blocked until each hypothesis is confirmed or dismissed with a figure.

---

## 2. Target Audience

**Décision (autonome):** the maintainer of robusta.build, on his own machine (macOS, Chrome installed). One human, no CI.

**Rationale:** a local command with a macOS Chrome path is enough; portability would be unused work.

---

## 3. Core Problem

**Problème:** `/rb-compound` is slow to scroll, mostly at the pmf band, and nobody knows which of five causes weighs what, nor whether the new `pmf-dirt.webp` background already fixed the main one.

**Décision (autonome):** answer one question per hypothesis with one figure, on both CSS states.

**Rationale:** the value is the A/B on the background plus a verdict on the four other suspects.

---

## 4. Unique Value Proposition

**Options considérées:**
- Lighthouse alone: score and metrics, but it does not scroll and cannot see paint work at the pmf band.
- Chrome trace alone: sees the paint work, gives no comparable score.
- Both in one command.

**Décision (autonome):** both in one command: Lighthouse for the score and the weight, a scroll trace for paint work.

**Rationale:** the epic budget names both a mobile score and "no long paint task on the pmf band".

---

## 5. Functional Scope

In:
- one command of `robusta-build` measuring `/rb-compound`, `/fr/rb-compound`, `/es/rb-compound` on `dist/client`
- two CSS states, the current working tree and `HEAD`
- Lighthouse mobile (score, LCP, TBT, CLS), five passes, median
- scroll to the pmf band, trace, count and duration of long paint tasks
- weight per resource type, mascot and fonts served size against displayed size
- budgets in one place, exit codes 0 / 1 / 2
- README section "Performance"

Out:
- any correction (B2, B3)
- CI, Netlify, deployed-site measurement
- other pages than `/rb-compound`
- desktop Lighthouse

**Décision (autonome):** the scope above.

**Rationale:** it is the story's scope; "other pages" stays out because the CSS-blocking hypothesis is read from the same page's resource list.

---

## 6. Core Features

### Feature: one-command measure

**Capability:** build served locally, Lighthouse mobile, five passes, median, weight per resource type.

**Acceptance Criteria:** AC-PERFBASELINE-1, AC-PERFBASELINE-6 (from the story)
- Proposed to storyman: see the missing-Chrome and stale-build cases in the challenge section.

**Test Approach:** unit tests on the pure parts (median, spread check, budget comparison, exit code mapping) in vitest; one manual run for the Lighthouse and Chrome parts, which cannot be asserted deterministically.

---

### Feature: old and current CSS side by side

**Capability:** measure the same page with `HEAD` CSS and with the working-tree CSS, and print both series.

**Acceptance Criteria:** AC-PERFBASELINE-2 (from the story)
- Proposed to storyman: each series carries its date and its commit.

**Test Approach:** unit test on the series formatting; manual run to check that the old series really carries the four SVG noises (grep the served CSS for `feTurbulence`).

---

### Feature: pmf band scroll trace

**Capability:** load the page, scroll to the pmf band, record a Chrome trace, count the paint and raster tasks above the threshold.

**Acceptance Criteria:** AC-PERFBASELINE-3, AC-PERFBASELINE-6 (from the story)
- Proposed to storyman: the trace window opens at the arrival on the band.

**Test Approach:** unit test of the trace analyser on a small recorded trace fixture (long tasks counted, trace without band refused); manual run for the real trace.

---

### Feature: hypothesis verdicts and budgets

**Capability:** each of the five hypotheses gets a figure and a verdict; budgets are set from the figures.

**Acceptance Criteria:** AC-PERFBASELINE-4, AC-PERFBASELINE-5 (from the story)
- Proposed to storyman: an "inconclusive" verdict exists.

**Test Approach:** review of the README section and the epic update against the printed figures; unit test that the command reads its budgets from the one place.

---

## 7. Critical Edge Cases

Cases are the proposals of the challenge section. Two more come from the working tree:

- The working-tree CSS is not committed: if the maintainer commits it before the first run, `HEAD` is the new CSS and the old one is `HEAD~1` or the last commit that carried it. The command takes the reference CSS as a git revision, `HEAD` by default.
- `pmf-dirt.webp` lives in `src/styles/assets/`, untracked: the old CSS state has no such asset and must not 404 on it.

**Décision (autonome):** the reference revision is a parameter of the command, `HEAD` by default.

**Rationale:** costs one option and survives the commit of the port.

---

## 8. Non-Functional Constraints

- Reproducibility: pinned Lighthouse, five passes, median, simulated mobile throttling (the Lighthouse default), spread check.
- Cost: a full run is minutes (three Locales, two CSS, five passes plus the trace); acceptable for a local, occasional command.
- Isolation: the old CSS is measured without touching the working tree (Dep 2).
- Local server fidelity: the production host compresses; a bare static server does not. Transfer weights must be read compressed.

**Décision (autonome):** the command serves `dist/client` itself with gzip, and reports encoded sizes.

**Rationale:** otherwise the weight and the score are worse than the production ones for a reason unrelated to the site.

---

## 9. External Dependencies

- Google Chrome at `/Applications/Google Chrome.app` (Dep 1), headless.
- Lighthouse, pinned dev dependency of `robusta-build` (OQ-PERFBASELINE-1, folded in the story as lgtm).
- A Chrome driver library for the scroll trace: Lighthouse depends on one internally, but a transitive dependency is not imported by the app.
- git, for `git show HEAD:...`.

**Décision (autonome):** `puppeteer-core` as a second pinned dev dependency, pointing at the installed Chrome, no browser download.

**Rationale:** it drives the scroll and records the trace, and it is the same driver family Lighthouse uses.

---

## 10. Major Risks

- Lighthouse on localhost with simulated throttling is a model, not the deployed site: the figures compare two CSS and are not the production score. Budgets must say "measured locally".
- The trace may not show the SVG rasterization at all if Chrome rasterizes off the traced thread: a "zero long task" on the old CSS would falsify the hypothesis wrongly. Mitigation: the analyser counts Paint, Raster and ImageDecode events, and the old CSS series must show a non-zero figure; if it shows zero, the verdict is inconclusive, not dismissed.
- Machine noise (laptop heat, other apps): the spread check and the median.
- A 390 px render: headless Chrome has a minimum window width; use device-metrics emulation or an iframe wrapper, not a window size.

**Décision (autonome):** the mitigations above, no more.

**Rationale:** each is one line in the command or the README.

---

## 11. Boundaries

```
  maintainer (shell)
        |
        |  CLI
        v
  app robusta-build [modified: performance-baseline]
        |
        |  CLI (invocation)           CLI
        +-----------> Lighthouse ---> Google Chrome (headless)
        |
        |  CLI
        +-----------> git show HEAD:<css>
```

Lighthouse and Chrome are external tools, not modules of the repository. Nothing depends on the app; no arrow enters it from a module.

### CLI API of app `robusta-build` — new

Existing scripts live in `apps/robusta-build/scripts/` (`check-seo.mjs`, `check-route-table.mjs`, `emit-site-files.mjs`) and are wired in `package.json` `scripts`. The new command follows that place and that style.

```
yarn measure [--css <git-revision>] [--passes <n>] [--locale <en|fr|es>]
stdout: for each CSS state and Locale: Lighthouse score, LCP, TBT, CLS,
        long paint tasks (count, longest ms), weight per resource type
exit 0: budgets met ; exit 1: a budget missed ; exit 2: measure unusable
```

Budgets file: one file read by the command and quoted by the README.

The name `measure` and its options are a sketch; design decides.

---

## Next Steps

- `rb-compound:storyman update performance-baseline avec brainstorm`: fold the AC challenge (Chrome prerequisite in AC-1, long paint task definition in AC-3, inconclusive verdict in AC-4, spread number in AC-6), the six edge cases and the CLI sketch.
- `rb-compound:designman performance-baseline`: name the command, the budgets file, the trace analyser, the series format.
