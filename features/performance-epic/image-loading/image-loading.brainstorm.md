# Brainstorm : image-loading

**Date :** 2026-11-28
**Participants :** bsman (autonomous)
**Infix :** IMAGELOADING
**Story :** features/performance-epic/image-loading/image-loading.story.md

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Decision (autonomous):** for review.

## Acceptance Criteria challenge

Code read: `apps/robusta-build/src/landing/HomeTop.tsx`, `WorkshopSection.tsx`, `rb-compound/RbcTop.tsx`, `RbcPmf.tsx`, `chrome/Header.tsx`, `article/ArticleView.tsx`, `design-system/assets.ts`.

Verdict per AC:

- AC-IMAGELOADING-1: testable on the prerendered HTML (grep `loading="lazy"`). Sufficient once the list is explicit per page: the workshop mascot, the rooftop shot and the home flow mascot live on `/`, the pmf mascot and the agents flow mascot on `/rb-compound`, in three Locales. The testimonial mascot and the stonks billboard of the home hero are not in the list and stay eager. Business language: yes, except for the attribute names, which are the deliverable.
- AC-IMAGELOADING-2: not testable as written. The top of `/rb-compound` carries no `<img>` (`RbCompoundPage.spec.tsx` asserts it), so no image is the LCP candidate there and `fetchpriority="high"` has no target. The only above-the-fold images are on `/` (stonks billboard, testimonial mascot). See Gap-IMAGELOADING-1.
- AC-IMAGELOADING-3: testable by `yarn measure` (ratio) and by reading the file header (`width`/`height`). Sufficient. The `width="720" height="720"` of `RbcPmf.tsx` must follow the new file.
- AC-IMAGELOADING-4: testable, but "baseline de la série courante" is ambiguous: the current series weighs 572 KB (pmf-dirt tile included), the reference 205.7 KB. The AC means the current series, which `pmf-background` also moves. Proposed to storyman below.
- AC-IMAGELOADING-5: testable, but bundles five checks; each should be a line. CLS is read from Lighthouse; "sans JavaScript" is a prerendered-HTML check (lazy is native, no script).

Business edge cases proposed to storyman:

- Proposed to storyman: Given a visitor on `/` (not `/rb-compound`), When the hero shows, Then the stonks billboard and the testimonial mascot are not lazy, and the billboard carries `fetchpriority="high"` if it is the LCP candidate.
- Proposed to storyman: Given a lazy image without `width` and `height` (the testimonial mascot has none), When it loads on scroll, Then the layout does not shift; an image lacking dimensions stays eager or gets them.
- Proposed to storyman: Given the visitor jumps to an anchor or scrolls fast down to the pmf band, When the band enters the view, Then the mascot appears without a visible empty slot (the browser starts loading before the band is in view).
- Proposed to storyman: Given the pmf mascot is shown on a 2x screen, When it is displayed at about 478 px, Then it stays acceptably sharp at the delivered size.
- Proposed to storyman: Given `pmf-background` lands in the same batch, When `yarn measure` runs, Then AC-4 compares against the series that includes the pmf tile, and the report names which commit holds both changes.
- Proposed to storyman: Given the Locales `fr` and `es`, When their HTML is prerendered, Then the same attributes appear (the markup is shared; the AC says it, the test must cover three Locales).

---

## 1. Product Role

**Decision (autonomous):** the story is a set of attributes on existing `<img>` tags plus one resized asset. It is not an image optimizer, not a build step, not a new component.

**Rationale:** the project has no optimizer and the epic's baseline asks for a source fix.

---

## 2. Target Audience

**Decision (autonomous):** the mobile visitor on a mid-range device, the case Lighthouse mobile (4x CPU slowdown) models. The maintainer reads the result through `yarn measure`.

**Rationale:** the budgets of the epic are mobile.

---

## 3. Core Problem

**Problème:** images below the fold compete with the first paint, and the pmf mascot ships 720 px for 478 displayed (ratio 1.51).

**Options considérées:**
- Lazy attributes plus a resized mascot: no tooling, small diff.
- Add an image optimizer (responsive `srcset`, AVIF): more gain, a new build dependency, out of KISS.

**Decision (autonomous):** lazy attributes plus the resized mascot.

**Rationale:** the story is scoped to the source fix; an optimizer is a different epic.

---

## 4. Unique Value Proposition

**Decision (autonomous):** the page paints sooner and scrolls without surprise, with no change visible to the visitor.

**Rationale:** the measure (score not below 88, image weight under the baseline) is the proof.

---

## 5. Functional Scope

In:
- `loading="lazy"` and `decoding="async"` on the images below the fold: pmf mascot, workshop mascot, flow mascots (home and `/rb-compound`), rooftop shot.
- `fetchpriority="high"` on the LCP image, where one exists.
- `niktux-gangster.webp` resized.
- Specs that assert exact `<img>` markup updated (`LandingPage.spec.tsx`).

Out:
- the wordmark SVG (`font-and-asset-weight`), the pmf background (`pmf-background`), `ArticleView` (already `loading="eager"`), the other 720 px mascots (OQ-IMAGELOADING-1 of the story, decided), `rb-compound.css`, `srcset`, AVIF.

**Decision (autonomous):** the scope above, the hero images of `/` left untouched.

**Rationale:** the hero images are above the fold, and a lazy hero image delays the LCP.

---

## 6. Core Features

### Feature: Deferred loading of below-the-fold images

**Capability:** the listed images carry `loading="lazy"` and `decoding="async"` in the prerendered HTML, in the three Locales.

**Acceptance Criteria:** AC-IMAGELOADING-1, AC-IMAGELOADING-5
- Proposed to storyman: see the hero, dimensions and fast-scroll cases above.

**Test Approach:** vitest on the rendered markup (updated specs), then a grep on `dist/client` HTML for the three Locales.

---

### Feature: Priority of the LCP image

**Capability:** the image that is the LCP candidate is eager and `fetchpriority="high"`; no other image carries that attribute.

**Acceptance Criteria:** AC-IMAGELOADING-2 (not testable as written, Gap-IMAGELOADING-1)

**Test Approach:** vitest on the markup of `/`; Lighthouse's LCP element on both pages to name the candidate before coding.

---

### Feature: Mascot at display size

**Capability:** `niktux-gangster.webp` is delivered at a width near its displayed width, with matching `width` and `height`.

**Acceptance Criteria:** AC-IMAGELOADING-3

**Test Approach:** `yarn measure` ratio; a spec that the `width`/`height` of the `<img>` equal the file's dimensions.

---

### Feature: No regression

**Capability:** score, weight, CLS and sans-JavaScript behaviour hold.

**Acceptance Criteria:** AC-IMAGELOADING-4, AC-IMAGELOADING-5

**Test Approach:** `yarn measure` on the three Locales, before and after on the same machine and commit.

---

## 7. Critical Edge Cases

Listed in the AC challenge above.

**Decision (autonomous):** the six cases are proposed to storyman; none is an entry.

**Rationale:** they are story-level, not arbitration.

---

## 8. Non-Functional Constraints

**Decision (autonomous):** Lighthouse mobile score not below 88, no CLS increase, image weight under the current series. No JavaScript added: `loading` is native. No cost.

**Rationale:** the story's AC-4 and AC-5.

---

## 9. External Dependencies

**Decision (autonomous):** none beyond the browser's native `loading`, `decoding` and `fetchpriority` (supported by the browsers Lighthouse mobile and current mobile browsers use). A tool to resize the webp (`cwebp` or `sharp`, whichever is installed) is used once, offline; nothing enters the repository's dependencies.

**Rationale:** no optimizer in the project; a one-shot resize needs none.

---

## 10. Major Risks

- Resizing a webp that is already lossy: no PNG source exists for `niktux-gangster.webp`. Resize from the 720 px webp at high quality; visible loss is unlikely at a downscale.
- A lazy image above the fold on a tall viewport or a desktop screen delays the LCP; mitigated by keeping the hero images eager.
- `rb-compound.css` is uncommitted and shared with `pmf-background`: the measure of this story reads a working tree that the other story changes.
- The sibling story changes the same commit's weight: figures of the two stories cannot be attributed separately unless measured one at a time.

**Decision (autonomous):** accept these risks; measure this story's change alone against the working tree as found, and name it in the README block.

**Rationale:** the epic already reads both on the same commit.

---

## 11. Boundaries

No API changes. The design system module's asset file is replaced under the same name, the app's markup gains attributes.

```
  apps/robusta-build [modified: image-loading]
        |
        | library (import of the asset URL, unchanged)
        v
  packages/robusta-design-system [modified: image-loading]
        (assets/niktux-gangster.webp replaced, same name)
```

### library API of package `design-system` in app `robusta-build` — unchanged

`design-system/assets.ts` keeps `pmfMascotSrc` and the other `*Src` exports. Cited, not redrawn.

**Decision (autonomous):** no new boundary, no new type or interface.

**Rationale:** the story's own Boundaries section holds; attributes are markup, not API.

---

## Next Steps

- `rb-compound:storyman update image-loading avec brainstorm`: fold the AC-2 rewording (Gap-IMAGELOADING-1), the AC-4 baseline wording and the six proposed edge cases.
- Then designman on the story; the design names the exact `<img>` list per page and Locale.
- Before coding, read the LCP element of `/` and `/rb-compound` with Lighthouse to settle Gap-IMAGELOADING-1 on a measure.
