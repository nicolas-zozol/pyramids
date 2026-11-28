# Brainstorm: font-and-asset-weight

**Date:** 2026-11-28
**Participants:** bsman (autonomous)
**Infix :** FONTASSETWEIGHT
**Source:** `features/performance-epic/font-and-asset-weight/font-and-asset-weight.story.md`

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Decision (autonomous):** for review.

Facts read in the code, used below:

- `src/styles/fonts.css` declares IBM Plex Sans 300 to 700 over one variable file (44,6 KB), two italic faces over one file (49 KB), Caveat 600 and 700 over one file (73 KB), and three static IBM Plex Mono files (400, 500, 600: 14,4, 14,5 and 15,3 KB).
- A browser fetches a `@font-face` file only when text uses it. The baseline's four font files (44,8 + 14,6 + 15,4 + 14,7 KB) are Plex Sans normal and the three Mono: the italic and Caveat files are already not downloaded on the page.
- The weight counted by `fonts` is fonts + wordmark as served: 89,6 KB + about 60 KB compressed SVG = 150,25 KB. The woff2 files are already compressed; the wordmark is the only lever that moves the number without changing the look.
- `src/routes/__root.tsx` builds `head().links` from stylesheet URLs imported with `?url`; no `preload` link exists yet.
- The wordmark is one `<path>` with one-decimal coordinates (176 KB), `viewBox` 1597 px wide, shown at 389 px: a 0,24 scale.

---

## Acceptance Criteria challenge

- AC-FONTASSETWEIGHT-1: testable by the HTML (a `preload` link per file) and by CLS in Lighthouse. "Sans décalage visible" is not measurable as written. Proposal to storyman: read it as CLS not above the baseline's on the three Locales.
- AC-FONTASSETWEIGHT-2: already true at the baseline for the page (italic and Caveat are not fetched). The AC is a check that stays green, not work: no `@font-face` is removed, the 7 Sans weights and the Caveat faces stay declared for the pages that use them. The AC also holds the real risk: a preload of a file the page does not use breaks it. Testable by the network list of the page.
- AC-FONTASSETWEIGHT-3: testable (file size, side-by-side render). "Au moins deux fois moins" is on the source (176 KB to 88 KB or less); "même à l'œil" is subjective. Proposal to storyman: a pixel diff of header and footer at 389 px in 1x and 2x, threshold stated in the design.
- AC-FONTASSETWEIGHT-4: testable by `measure`. It is the only AC that closes the story. Sufficient, with one note: the verdict falls on the wordmark alone, since fonts cannot lose weight without changing the look (OQ-FONTASSETWEIGHT-2 in the story, retained Proposition).
- AC-FONTASSETWEIGHT-5: a list of five cases, each testable on its own; it reads as five ACs. Proposal to storyman: keep it, number the cases in the design.

Business edge cases missed, proposed to storyman:

- Given a visitor on a Locale page other than the one the prerender was measured on, When the page loads, Then the same preloaded files serve it: the preload list is the same on `en`, `fr` and `es`.
- Given a page that uses Caveat or the italic (an article with an `em`), When it displays, Then the file is fetched on that page only and not preloaded on the others.
- Given the wordmark appears in the header and the footer, When the lighter file is served, Then both show the same drawing and the structured data `logo` URL is unchanged.
- Given the epic's other stories (image-loading, css-js-weight) merge before or after this one, When `measure` is replayed, Then the fonts verdict is read on the combined commit, as the story's Dep 2 says.

---

## 1. Product Role

**Problem:** the story is an optimisation of weight and load order, not a feature.

**Decision (autonomous):** it is what it is: a lighter wordmark file and a font load order. It is not a redesign, a font change, a subsetting project or a build optimiser.

**Rationale:** the story forbids any change of look.

---

## 2. Target Audience

**Decision (autonomous):** the visitor on mobile and an average connection; the maintainer who reads the measure report. No new persona.

**Rationale:** the epic's goal is the mobile Lighthouse score.

---

## 3. Core Problem

**Problem:** 150,25 KB for a 150 threshold, and fonts discovered late (after the CSS), which delays the first render with the right face.

**Decision (autonomous):** two independent levers: preload the faces the first screen uses; shrink the wordmark at the source.

**Rationale:** only the wordmark lowers the weight; only the preload changes the order.

---

## 4. Unique Value Proposition

**Options considered:**
- Option A: build-time optimiser (svgo plugin in Vite) — rejected by the story: no optimiser at build.
- Option B: one-shot reduction of the committed file — the file stays the source, nothing runs at build.

**Decision (autonomous):** Option B.

**Rationale:** nothing to maintain, the diff is reviewable, and the story fixes it.

---

## 5. Functional Scope

**Decision (autonomous):**
- In: `preload` links in the root head for the first-screen font files; the wordmark SVG file; the doc updates listed in the story.
- Out: `<img>` attributes and the pmf mascot (image-loading, B2), the pmf band (pmf-background), CSS and JS weight (css-js-weight, B3), `rb-compound.css` (never edited in the repo), font subsetting, dropping a Mono weight or the italic (OQ-FONTASSETWEIGHT-2 Proposition).

**Rationale:** the other batches own the other levers.

---

## 6. Core Features

### Feature: Preload of the first-screen fonts

**Capability:** the root head emits `rel=preload as=font type=font/woff2 crossorigin` for the files the top of every page uses (Plex Sans normal, and the Mono faces the first screen shows), from the same Locales and routes.

**Acceptance Criteria:** AC-FONTASSETWEIGHT-1, AC-FONTASSETWEIGHT-2, AC-FONTASSETWEIGHT-5 (from the story)
- Proposed to storyman: Given a page that does not use Caveat or the italic, When the HTML is read, Then no preload names them.

**Test Approach:** unit test on the head (the existing `-heads.spec.tsx` pattern) for the links; prerendered HTML grep on the three Locales; network list of one page by Lighthouse.

---

### Feature: Declarations of fonts.css stay honest

**Capability:** `fonts.css` declares only faces the site uses; the 7 weights over one file cost nothing since the file is fetched once.

**Acceptance Criteria:** AC-FONTASSETWEIGHT-2 (verdict: already met at the baseline)

**Test Approach:** the existing `fonts.spec.ts` keeps the faces; the check is the page's network list.

---

### Feature: Lighter wordmark file

**Capability:** `robusta-build-wordmark.svg` loses its coordinate precision (one decimal to integer or half unit at a 0,24 scale) and redundant segments; same `<title>`, `aria-label`, `viewBox`, same `id`.

**Acceptance Criteria:** AC-FONTASSETWEIGHT-3, AC-FONTASSETWEIGHT-4 (from the story)
- Proposed to storyman: Given the lighter file, When the structured data and the `alt` are read, Then they are unchanged.

**Test Approach:** file size check; pixel diff at 389 px in 1x and 2x against the old file; `yarn measure` verdict.

---

## 7. Critical Edge Cases

**Decision (autonomous):** the cases of the AC challenge above go to storyman. In addition: a preload without `crossorigin` downloads the font twice, so the attribute is part of the feature, tested on the link.

**Rationale:** fonts are always fetched in CORS mode.

---

## 8. Non-Functional Constraints

**Decision (autonomous):**
- Performance: mobile score not under 88, CLS not above the baseline, fonts verdict under 150 KB.
- Compatibility: a browser that ignores `preload` still renders through `font-display: swap`.
- No JavaScript needed: preload links are in the prerendered HTML.

**Rationale:** the story's AC-4 and AC-5.

---

## 9. External Dependencies

**Decision (autonomous):** none at runtime. The one-shot reduction uses a tool run by hand (OQ-FONTASSETWEIGHT-3). Fontsource files are already vendored.

**Rationale:** no optimiser at build.

---

## 10. Major Risks

- Preloading too many files competes with the CSS and the LCP image and lowers the score: preload only the first-screen faces, not all four Mono weights by reflex.
- Over-reduction of the wordmark rounds a curve visibly: pixel diff at 2x before keeping it, and fall back to a half-unit precision if it shows.
- The wordmark gain is small against the threshold (the story needs a few KB, AC-3 asks 88 KB): the fonts verdict can flip back with any later font or asset addition; the budget file catches it.
- Overlap with B2: `Header.tsx` is image-loading's; this story touches only the SVG file and `__root.tsx` links.

---

## 11. Boundaries

No API between app and module changes (the story's Boundaries section holds). One head contract is new inside the app.

```
 apps/robusta-build [modified]
   src/routes/__root.tsx      --links--> font files (?url)
   src/styles/fonts.css        unchanged declarations
   src/design-system/assets.ts --import--> robusta-build-wordmark.svg
        |
        v library
 packages/robusta-design-system [modified: file only]
   assets/robusta-build-wordmark.svg
```

### library API of package `design-system` in app `robusta-build` — unchanged

`wordmarkSrc` keeps its name and its import path; only the file behind it changes.

### head contract of app `robusta-build` — modified

```ts
type FontPreload = { href: string }   // the hashed woff2 URL, imported with ?url

interface RootHead {
  /** one preload link per first-screen font, same on every Locale */
  links(): Link[]
}
```

Client code: the router's `head()` in `__root.tsx`. Dependencies go one way: app to module, nothing depends on the app.

---

## Open Questions & Gaps

---

## Next Steps

- `rb-compound:storyman update font-and-asset-weight avec brainstorm`: fold the AC proposals (CLS reading of AC-1, pixel diff of AC-3, the four edge cases) and OQ-FONTASSETWEIGHT-1 and 2 (retained Propositions, signed `lgtm (boss atw)`), delete OQ-FONTASSETWEIGHT-3 once folded.
- `rb-compound:designman`: list which font files the first screen uses (network list of the prerendered page), set the pixel-diff threshold, choose the wordmark precision.
