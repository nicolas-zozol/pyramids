---
infix: CSSJSWEIGHT
---

# Brainstorm : css-js-weight

**Date :** 2026-11-28
**Participants :** bsman (autonomous)
**Infix :** CSSJSWEIGHT
**Story :** features/performance-epic/css-js-weight/css-js-weight.story.md

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Decision (autonomous):** for review.

The three Open Questions of the story are retained, signed `lgtm (boss atw)` and not yet folded: this brainstorm follows their Propositions (OQ-CSSJSWEIGHT-1 two sheets, OQ-CSSJSWEIGHT-2 `sketch.css` split only if the first split misses the budget, OQ-CSSJSWEIGHT-3 verification on `dist/client`).

Code read: `apps/robusta-build/src/routes/__root.tsx`, `routes/{-$locale}/index.tsx` and `rb-compound.tsx`, `routes/404.tsx`, `chrome/`, `styles/rb-compound.css`, `dist/client` (sizes, gzip, `<link>` and `<script>` of `articles.html` and `index.html`), `README.md` `## Performance`.

Facts measured on the current build:

- `__root.tsx` links five sheets on every page: `fonts`, `globals`, `colors_and_type`, `sketch`, `rb-compound`. Child routes add none.
- Gzip: `sketch` 12.3 KB, `rb-compound` 10.7 KB (raw 77 and 56 KB after the build). Together they are about 23 of the 28 KB of sheet weight of the baseline.
- `rb-compound.css` has four parts: 1 primitives `.sk-*` (line 19), 2 section layouts `.rb-*` (line 670), 3 responsive rules (line 2256), 4 pmf band (line 2570). The header and footer rules (`.rb-nav`, `.rb-logo`, `.rb-lang`, `.rb-sec`) sit in part 2, at line 674 and 1199 on.
- Articles and listings use no `rb-*` class. `chrome/` uses 11. The Landing page uses 77 and the page of RB Compound 97.
- JS, raw then gzip: `index` 234 KB / 70 KB, `preload-helper` 128 KB / 43 KB (React, despite the name), `page-data` 41 KB / 13 KB. All three are modulepreloaded on every page. The two big ones are the React and TanStack floor, not site code.
- `404.html` mounts no `<Scripts />`: no hydration, no client navigation from there.

## Acceptance Criteria challenge

Verdict per AC:

- AC-CSSJSWEIGHT-1: testable on the HTML of `dist/client` (`<link rel="stylesheet">` of `articles.html`, an article, `404.html`). Sufficient once "feuille de sections" is named: the file name is fixed by the prompt to Claude Design (Decision 5). Business language: partly, the sheet names are the deliverable.
- AC-CSSJSWEIGHT-2: testable, but "s'affiche comme avant" has no instrument. The repo has `RbCompoundPage.spec.tsx` and `LandingPage.spec.tsx`, which read markup, not styles. Proposed: the check is the set of `<link>` of the page (both sheets present, in order) plus a visual pass in the three Locales. See the edge cases below.
- AC-CSSJSWEIGHT-3: testable (git diff of `rb-compound.css` is a verbatim copy, the `prompt-design-*.md` exists). Sufficient. It is the only AC the run can close now.
- AC-CSSJSWEIGHT-4: testable on file sizes. "Plus de 100 KB" does not say raw or gzip. Raw is read here (what the listing of `dist/client` shows); the gzip size is written next to it. See Decision 7.
- AC-CSSJSWEIGHT-5: testable by `measure`. It bundles three thresholds and a report; each is a line. The budget of 90 is reported, not required, which matches what the CSS can do (see Risks).
- AC-CSSJSWEIGHT-6: not testable as one criterion: five cases in one sentence. Each deserves its own line. "Une feuille de page qui ne charge pas laisse le texte lisible" needs a method (block the request, read the page).

Business edge cases proposed to storyman:

- Proposed to storyman: Given a visitor on an article, When they follow the header link to the page of RB Compound, Then the page shows no unstyled frame before its sections sheet applies (the transition waits for the sheet).
- Proposed to storyman: Given a visitor on the page of RB Compound, When they go back to an article, Then the sections sheet may stay or leave, and the article looks the same either way.
- Proposed to storyman: Given a visitor who lands directly on the Landing page in `fr` or `es`, When the HTML is read, Then both sheets are linked in the order common then sections, as in `en`.
- Proposed to storyman: Given the 404 page, which mounts no script, When it loads, Then its header and footer are styled by the common sheet alone.
- Proposed to storyman: Given a rule moved from the common sheet to the sections sheet, When an article, a listing or the 404 uses it, Then the page is broken: the check is that none of the 11 classes of `chrome/` and none of the `.sk-*` used outside the two pages leaves the common sheet.
- Proposed to storyman: Given the pmf tile (`pmf-background`) lives in part 4, When the sheets are split, Then the tile rule follows the page of RB Compound and the prompt to Claude Design says which canvas version it starts from.

---

## 1. Product Role

Problem: say what the story is and is not.

Decision (autonomous): it moves bytes off pages that do not use them. It is not a CSS rewrite, not a JS refactor, not a new loader.

Rationale: the baseline confirms blocking CSS (750 ms) and rules out script time (TBT 0 ms), so only download weight is in play.

---

## 2. Target Audience

Decision (autonomous): the visitor on mobile, arriving by search on an article, a listing or the Landing page. Maintainers of `rb-compound.css` through Claude Design are the second audience: the split must not make their canvas harder to keep in sync.

Rationale: SEO entry points are articles and listings, exactly the pages carrying sheets they do not use.

---

## 3. Core Problem

Problem: every page blocks on 23 KB gzip of sheets, about half of it for sections that only two pages draw.

Options considered:

- Option A: split `rb-compound.css` in two, common and sections. Smallest cut that frees articles, listings and 404.
- Option B: one sheet per page. More requests to the canvas for a marginal gain.
- Option C: inline critical CSS. Needs a build step and edits the verbatim copy.

Decision (autonomous): Option A, as OQ-CSSJSWEIGHT-1 retains.

Rationale: simplest cut that respects the rule that the sheet is never edited in the repo.

---

## 4. Unique Value Proposition

Decision (autonomous): an article, a listing and the 404 stop downloading the 97 `rb-*` rules of two marketing pages. There is no alternative to compare: this is internal hygiene, valued through the score.

Rationale: no external user sees a proposition here, only a faster first paint.

---

## 5. Functional Scope

In:

- A request to Claude Design for two sheets.
- The loading of the sections sheet by the Landing page and the page of RB Compound only.
- The cause of each script above 100 KB, written in `## Performance`.
- A check of AC-1 and AC-4 on `dist/client`.

Out:

- Any edit of `rb-compound.css` in the repo.
- Fonts, wordmark, images (B3 `font-and-asset-weight`, `image-loading`).
- The split of `sketch.css`, unless the measure after the first split misses the budget (OQ-CSSJSWEIGHT-2).
- Replacing React or the router, hand-tuned chunking, a lighter runtime.

Decision (autonomous): the scope above.

Rationale: KISS; each out item belongs to another story or to an option held for later.

---

## 6. Core Features

### Feature: Request for the split to Claude Design

Capability: a `prompt-design-css-split-2026-11-28.md` next to the story, flagged pending, asking for `rb-compound.css` (common: parts 1 and 3 as needed by chrome, header, footer, `.sk-*`) and a sections sheet (the rest of part 2 and 3, and part 4). The prompt fixes both names and says the canvas version it starts from (the copy that already carries the pmf tile).

Acceptance Criteria: AC-CSSJSWEIGHT-3 (verdict above). AC-CSSJSWEIGHT-1 depends on the names.
- Proposed to storyman: Given the answer of Claude Design changes the load order contract, When the sheets are recopied, Then the order common, then sections, is stated in the prompt and kept in `__root.tsx`.

Test Approach: file exists; `git diff` on `src/styles/rb-compound.css` is empty before the answer and a verbatim copy after it.

Deliverable now: yes. Waits: the answer.

---

### Feature: Loading per page

Capability: the root keeps the common sheets; the two page routes add the sections sheet in their `head`. The load order contract of `__root.tsx` (Tailwind preflight, design system, `sketch`, then canvas sheets) stays.

Acceptance Criteria: AC-CSSJSWEIGHT-1, -2, -6.
- Proposed to storyman: Given a client navigation article to page of RB Compound, When the transition ends, Then the sections sheet is present and applied (the stylesheet `<link>` carries `data-precedence`, so React holds the transition until it loads).

Test Approach: a spec on the route heads (`-heads.spec.tsx` already exists) for the link list of each route; a build, then a grep of the `<link>` of `dist/client` pages; a browser pass with the sheet blocked.

Deliverable now: no. The file and its name come from Claude Design; shipping the route change before the answer would link a sheet that does not exist, and splitting differently would break articles. What can be prepared now is the test (the expected link list per page, written against the names the prompt fixes) so the code follows the answer in minutes.

---

### Feature: Cause of the scripts above 100 KB

Capability: `## Performance` of the app README lists each script above 100 KB with its cause. `index` (React DOM, router, start runtime) and `preload-helper` (React core) are the framework floor; `page-data` (41 KB) is under the threshold.

Acceptance Criteria: AC-CSSJSWEIGHT-4: the "or kept with its cause" branch. Verdict: sufficient.

Test Approach: list `dist/client/assets/*.js` over 100 KB, compare with the README block; a source check that no site module sits in those two chunks (read the build output).

Deliverable now: yes, with the check of what is inside the chunks. No refactor: TBT is 0 ms, the story says so.

---

### Feature: Check on `dist/client`

Capability: a spec or script reading the prerendered HTML of an article, a listing, the 404, the Landing page and the page of RB Compound: sheets linked, scripts and sizes.

Acceptance Criteria: AC-CSSJSWEIGHT-1, -4 (OQ-CSSJSWEIGHT-3).

Test Approach: it is the test.

Deliverable now: the script part for AC-4 and the sheet list as it is today; the AC-1 expectation is red until the answer lands.

---

## 7. Critical Edge Cases

Covered in the challenge section above. Decision (autonomous): the failing sheet case (AC-6) is checked by blocking the sections sheet in Chrome and reading that the text of the Landing page and of RB Compound stays readable, since the layouts degrade to flow content.

Rationale: no new code, only a pass with the tool `measure` already uses (Chrome).

---

## 8. Non-Functional Constraints

- Performance: no regression of 1 point or 75 ms against the baseline (AC-5). The split saves at most the gzip weight of the sections, a few KB.
- Compatibility: hydration and client navigation unchanged (AC-6).
- Documentation: the three updates the story lists.

Decision (autonomous): keep these as the story states them.

Rationale: nothing to add at product level.

---

## 9. External Dependencies

- Claude Design (canvas): produces the split. Pending until Nicolas brings the answer back (Dep 1 of the story).
- No third-party service.

Decision (autonomous): treat the answer as the only blocker of the CSS part.

Rationale: the JS part, the check and the documentation do not wait.

---

## 10. Major Risks

- Gain smaller than the budget gap: the whole sections sheet is about 5 to 8 KB gzip, the score is 88 for a budget of 90. The CSS split alone will probably not reach 90; AC-5 says to report it, and OQ-CSSJSWEIGHT-2 holds the next lever. Read the measure after the split, not before.
- Moving a rule the chrome needs out of the common sheet breaks every page. Mitigation: the prompt lists the 11 classes of `chrome/` and the primitives used outside the two pages as "stay common".
- A page nude on client navigation. Mitigation: stylesheet `<link>` with precedence; tested.
- The canvas answers on a version that differs from the copy already in the repo (pmf tile committed in `14118d5`). Mitigation: the prompt names the starting version.
- The story stays ACTIVE until the answer: the batch B3 cannot close on it.

Decision (autonomous): accept the risks with the mitigations above.

Rationale: none is a reason to change the plan.

---

## 11. Boundaries

```
  canvas Claude Design ──(copie verbatim)──→ app robusta-build [modified]
  module robusta-design-system ──(library)──→ app robusta-build
  [modified only if OQ-CSSJSWEIGHT-2 leads to a split of sketch.css]
```

The brainstorm adds nothing to the two blocks of the story. Grep of the real names:

- `__root.tsx` holds `STYLESHEETS` (five `?url` imports) read by `head.links`. The page routes `routes/{-$locale}/index.tsx` and `rb-compound.tsx` have a `head` that returns meta only.
- The package `styles` of the app holds `rb-compound.css`; the package `routes` links it. No other package imports a sheet.

Internal change, no API: `routes` adds one link in two `head` functions; `styles` receives one more file. Direction of dependencies unchanged: `routes` reads `styles`, nothing reads `routes`.

Decision (autonomous): no new boundary; the library API of the design system changes only through OQ-CSSJSWEIGHT-2.

Rationale: the page routes already own their head.

---

## Decisions of the brainstorm

1. Two sheets, following OQ-CSSJSWEIGHT-1.
2. The sections sheet is linked by the two page routes through their `head`; the root keeps the common sheets.
3. The prompt to Claude Design is the deliverable of this run for the CSS part; the route change and its test wait for the answer.
4. `sketch.css` stays whole, following OQ-CSSJSWEIGHT-2, until `measure` after the split says otherwise.
5. The prompt fixes the names: `rb-compound.css` stays the common sheet (the root import does not change), the sections sheet is `rb-compound-sections.css`.
6. Check on `dist/client`, following OQ-CSSJSWEIGHT-3.
7. A script is "above 100 KB" in raw size; the gzip size is written next to it. `index` and `preload-helper` are kept with their cause, the framework floor.

## Open Questions & Gaps

## Next Steps

- storyman update css-js-weight avec brainstorm: fold the edge cases above, split AC-6 into its five cases, give the pending status of AC-1, AC-2, AC-5 and the CSS part of AC-3 until the answer, and fold OQ-CSSJSWEIGHT-1, -2, -3 (already signed).
- designman: design the head of the two page routes and the dist check; the deliverable of this run is the `prompt-design-css-split-<date>.md`, the check, the README cause of the scripts and the route test written against the names of OQ-CSSJSWEIGHT-4.
- After the answer: recopy the sheets, switch the two heads, run `yarn measure`, then decide OQ-CSSJSWEIGHT-2 from the numbers.
