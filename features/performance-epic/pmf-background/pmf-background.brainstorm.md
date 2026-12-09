# Brainstorm : pmf-background

**Date:** 2026-11-28
**Participants:** bsman (autonomous)
**Infix :** PMFBACKGROUND
**Story:** features/performance-epic/pmf-background/pmf-background.story.md

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Decision (autonomous):** for review.

Facts read in the code: `.rb-pmf` in `apps/robusta-build/src/styles/rb-compound.css` already carries `background-color: var(--pmf-red)`, `background-image: url("assets/pmf-dirt.webp")` and `background-size: 1280px 1280px`. The tile `src/styles/assets/pmf-dirt.webp` is 374 904 bytes. The build already emits `pmf-dirt-<hash>.webp` in `dist/client/assets`. `__root.tsx` loads the sheet through `@/styles/rb-compound.css?url`. The remaining `data:image/svg+xml` in the sheet (mask, icons, flags) are not the pmf background.

---

## Acceptance Criteria challenge

- AC-PMFBACKGROUND-1: testable, business-readable enough. The grep must target the `.rb-pmf` rule only: the sheet still holds many other `data:image/svg+xml`. Verdict: keep, the Given already scopes it to the rule.
- AC-PMFBACKGROUND-2: sufficient but visual. Testable by a headless Chrome screenshot at 1280 px read by a human. "Sans répétition perceptible" is a judgement, not a measure. Verdict: keep, accepted as a human check.
- AC-PMFBACKGROUND-3: testable by throttling the network and capturing the first paint; the red `background-color` is already in the rule. Verdict: keep.
- AC-PMFBACKGROUND-4: weak. The baseline already shows no long paint task with the SVG, so the first clause cannot fail and proves no gain. The second clause says "marge de mesure près" without a number, while the context says `fr` and `es` lose a point and are not covered. Verdict: testable only once the margin is a number (OQ-PMFBACKGROUND-1).
- AC-PMFBACKGROUND-5: three checks in one. Identity with the canvas is verifiable by the sheet's version marker `1795867022-5419`, not by diff against a canvas the repo does not hold. Verdict: keep, split in the design.

Business edge cases proposed to storyman:

- Proposed to storyman: Given a visitor on a narrow phone screen, When the pmf band shows, Then the tile (fixed at 1280 px) is cropped, not scaled, and the band still reads as the same dirty red
- Proposed to storyman: Given a band taller or wider than the tile, When it shows, Then the repetition seam is not visible
- Proposed to storyman: Given a visitor with a slow connection, When the page loads, Then the band downloads the 366 KB tile without delaying the first screen (the tile is fetched at page load, not on scroll, because the rule applies as soon as the element exists)
- Proposed to storyman: Given `fr` and `es`, When measured, Then their score loss (1 point) stays within the margin of AC-PMFBACKGROUND-4

---

## 1. Product Role

**Problem:** The pmf band background was computed by the browser at each paint.

**Decision (autonomous):** The feature is the validation and commit of a port already done: one prerendered tile instead of four `feTurbulence` SVG. It is not a new design, not a lighter tile, not an image-loading change.

**Rationale:** The story states the decision holds and the cost is assumed.

---

## 2. Target Audience

**Decision (autonomous):** Visitors of `/rb-compound`, `/fr/rb-compound`, `/es/rb-compound`, on desktop and mobile; the maintainer who must keep the sheet verbatim.

**Rationale:** Same three pages as the baseline measure.

---

## 3. Core Problem

**Problem:** Smooth scroll to the pmf band. The measure did not prove the SVG guilty (inconclusive, not cleared).

**Options considered:**
- Keep the SVG until proven guilty: no cost, but the likeliest cause stays.
- Tile: 366 KB heavier, score unchanged in `en`.

**Decision (autonomous):** Tile, as the epic decided.

**Rationale:** Removing the likeliest cause costs one image; the story already assumes it.

---

## 4. Unique Value Proposition

**Decision (autonomous):** Same look (stripes, grain, marbling, stains), no per-paint computation.

**Rationale:** The visual identity is unchanged, only its production moves from runtime to build.

---

## 5. Functional Scope

**Decision (autonomous):**
- In: validate the port, run the checks of AC 1 to 5, update README Styles and the `styles` package in `robusta-build.archi.md`.
- Out: editing `rb-compound.css`, a lighter tile, `img` loading, the mascot (`image-loading`), font and asset weight, CSS/JS weight (`css-js-weight`).

**Rationale:** The epic splits those concerns across other stories.

---

## 6. Core Features

### Feature: Single prerendered tile on `.rb-pmf`

**Capability:** The band shows red plus one tile, no SVG noise.

**Acceptance Criteria:** AC-PMFBACKGROUND-1, AC-PMFBACKGROUND-2, AC-PMFBACKGROUND-3
- Proposed to storyman: see the narrow screen and seam cases above

**Test Approach:** Grep of the `.rb-pmf` rule on the production build; headless Chrome screenshots at 1280 px and at a phone width; first paint with network throttled.

---

### Feature: No regression on performance

**Capability:** The measure shows no long paint task on the band and `en` keeps its baseline.

**Acceptance Criteria:** AC-PMFBACKGROUND-4 (weak, see challenge)

**Test Approach:** `yarn workspace @robusta/robusta-build run measure` on the three Locales, compared with the baseline in the README `## Performance`.

---

### Feature: Verbatim port and complete build

**Capability:** The sheet equals the canvas, the tile ships in the build, all Locales share the background.

**Acceptance Criteria:** AC-PMFBACKGROUND-5

**Test Approach:** Check the sheet's version marker; list the built assets for `pmf-dirt-*.webp`; request it from a served build and expect 200; screenshot the three Locales.

---

## 7. Critical Edge Cases

**Decision (autonomous):** The four cases proposed to storyman above (narrow screen, tile smaller than the band, slow connection, `fr`/`es` margin).

**Rationale:** They are the situations the AC do not cover.

---

## 8. Non-Functional Constraints

**Decision (autonomous):**
- Performance: +366 KB, accepted; no budget change in this story (budget 90 already missed in the baseline).
- Fidelity: `rb-compound.css` never edited; any change is a prompt to Claude Design (skill `claude-design`).
- Accessibility: paper text stays readable on the red.

**Rationale:** Constraints come from the epic and the project CLAUDE.md.

---

## 9. External Dependencies

**Decision (autonomous):** Claude Design canvas (source of the sheet and the tile, already ported); Vite asset pipeline (hash and copy); Lighthouse through the `measure` command.

**Rationale:** Nothing else is involved.

---

## 10. Major Risks

**Decision (autonomous):**
- The tile is fetched on every page load, even for visitors who never scroll to the band: the cost lands on the LCP-sensitive load. Accepted by the story, followed in `image-loading` and `font-and-asset-weight`.
- `fr` and `es` lose a point: accepted if within the margin.
- The working tree mixes other uncommitted files (`CLAUDE.md`, other features): the commit scope belongs to boss.

**Rationale:** The story assumes the first two; the third is a commit hygiene point, not a product choice.

---

## 11. Boundaries

**Decision (autonomous):** No boundary crossed or created. The sheet and its tile are a verbatim copy inside `apps/robusta-build/src/styles/`; the sheet is consumed only by `__root.tsx` (`?url` import) and by the `design-system-css` test support. No interface, no method.

**Rationale:** Matches the story's Boundaries section; nothing to draw.

---

## Open Questions & Gaps


## Next Steps

- `rb-compound:storyman update pmf-background avec brainstorm`: fold the four edge cases, split AC-PMFBACKGROUND-5, give AC-PMFBACKGROUND-4 its margin.
- `rb-compound:designman`: the checks (grep, screenshots, measure) and the two documentation updates.
