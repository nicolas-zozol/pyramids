# Robusta Build — Design System

> independent senior engineering for high-stakes software projects, where architecture, reliability, and maintainability matter.

This design system gives Robusta Build a distinctive, **hand-drawn sketchnote** voice — like a senior engineer explaining a hard problem on a napkin or a sheet of printer paper. White paper. Imperfect black ink. Lowercase handwriting. Small touches of color where it earns the emphasis.

---

## Install

This package ships as `@robusta/pyramids-design-system` in the `@robusta/pyramids` yarn-workspaces monorepo. To consume it from another workspace:

```jsonc
// apps/<your-app>/package.json
{
  "dependencies": {
    "@robusta/pyramids-design-system": "workspace:*"
  }
}
```

Then `yarn install` from the repo root. The package is built as part of `yarn build:deps` (between `pyramids-themes` and `pyramids-layouts`).

## Import — CSS

The stylesheets are subpath exports. Load them once per app, in this order:

```ts
import '@robusta/pyramids-design-system/colors_and_type.css';
import '@robusta/pyramids-design-system/sketch.css';
```

The robusta site links them from the head of its root route, `apps/robusta-build/src/routes/__root.tsx`.

`colors_and_type.css` defines the CSS variables (`--paper`, `--ink`, `--font-sans`, `--t-h1`, …) and loads no font: the header of that file says how a consumer supplies the faces. `fonts.css`, linked before it, is the Google Fonts delivery for a consumer with no build step, IBM Plex Sans with its italic in 400 and 600. `sketch.css` defines the hand-drawn primitives (`.sk-box`, `.sk-btn`, `.sk-callout`, `.sk-arrow-right`, …) and the layout of the marketing sections, and depends on those variables.

## Import — assets

Each asset is exposed at `assets/<filename>` as a subpath export, and the consuming bundler resolves the import to a hashed URL at build time. Under Vite, the import is that URL as a string.

```ts
import wordmark from '@robusta/pyramids-design-system/assets/robusta-build-wordmark.svg';
import thinks   from '@robusta/pyramids-design-system/assets/niktux-thinks.webp';
```

Available assets:
- Niktux, the mascot, in WebP illustrations:
  - `niktux-thinks.webp` — thinking, 720×720
  - `niktux-thinks-centered.webp` — thinking, centred on a white ground, the picture of `.sk-testimonial`, 720×720
  - `niktux-gangster.webp` — Niktux in a suit, aiming a revolver, on a transparent ground, 720×720
  - `niktux-gangster-560.webp` — the same picture at 560×560, for the smaller `srcset` candidate of the pmf mascot
  - `niktux-stonks.webp` — Niktux in a suit, arms crossed, before a rising gold arrow on a purple grid of figures, 960×720
  - `niktux-presentation.webp` — Nicolas as Niktux, with handwritten notes around him, 720×720
  - `niktux-working-hard.webp` — working hard, 720×720
  - `rooftop-batches.webp`, `rooftop-stories.webp` — two screenshots of Rooftop, for its door on the home page
  - `niktux-throw-money.webp` — throwing money, 720×720
  - `niktux-furious-at-computer.webp` — furious at the computer, 720×600
  - `niktux-pack-ice.webp` — on the pack ice, 1600×533
- `robusta-build-wordmark.svg` — the napkin wordmark, vectorized (1597×273), 68 342 bytes. Its path data is minified once with `svgo@4` (`convertPathData`, precision 1), outside the repository; the file is committed, nothing optimises it at build.
- `decor/*.svg` — the pack-ice decor, 17 drawings for dividers and panel feet, exported as `assets/decor/<name>.svg`: penguins, a polar bear, an oak, igloos, a snowman, towers, houses, phone booths, a rainbow. Each sits in a 160×160 box on the same ground line (y = 148), so they line up in a frieze; ink outline 3, details 2, fills from the brand hues and their nuances, plus a green for the oak. Gallery: `preview/decor.html`

## Import — components

The package exports six primitives, `BrandLogo`, `SkButton`, `SkCallout`, `SkTag`, `SkInput` and `SkArrowRight`, and eight marketing sections, `Hero`, `SiteHeader`, `SiteFooter`, `ServicesGrid`, `FlowDiagram`, `PrinciplesList`, `NotesPreview` and `CTA`, each with its props type, plus `SkLinkProps` and `SkLinkComponent`.

```tsx
import { SiteHeader, type SkLinkProps } from '@robusta/pyramids-design-system';
import wordmarkSrc from '@robusta/pyramids-design-system/assets/robusta-build-wordmark.svg';
import { Link } from '@tanstack/react-router';

function RouterLink({ href, ...anchor }: SkLinkProps) {
  return <Link {...anchor} to={href} />;
}

export function Header() {
  return (
    <SiteHeader
      wordmarkSrc={wordmarkSrc}
      homeHref="/en"
      links={[{ label: 'Français', href: '/fr', locale: 'fr' }]}
      ctaLabel="contact me"
      ctaHref="mailto:nicolas@robusta.build"
      linkComponent={RouterLink}
    />
  );
}
```

`homeHref` is the wordmark's target, `/` when absent. A `NavLink` given a `locale` writes it as the `lang` and `hrefLang` of its anchor. `FlowDiagram` takes the `id` of its section, `approach` when absent: two diagrams on one page need two.

No component carries a `'use client'` or `'use server'` directive or reads the viewport in JavaScript, and `src/package-contract.spec.tsx` fails on any of them. Every call to action of `Hero`, `SiteHeader` and `CTA` is an anchor to its `primaryCtaHref`, `secondaryCtaHref` or `ctaHref`. Submitting the CTA email input is wired by the consuming site, in a component of its own around the section.

`SiteHeader`, `SiteFooter`, `Hero`, `CTA`, `NotesPreview` and `ServicesGrid` take a `linkComponent`, an `SkLinkComponent`, and so does `SkButton` given an `href`. It renders every anchor of the section, those of its buttons included, with the `href`, `className` and children the anchor would carry; without one, the anchor is a plain `<a>`. The package imports no router and creates no React context.

Every text a marketing section or `BrandLogo` renders, alternative text included, is a prop the site passes (BR-PYRAMID-8). Absent, `null` or `''`, a text prop renders no element, and an absent list renders no item; a `Hero` with no `mascotAlt` renders its mascot with `alt=""`. The brand lockup alone is fixed: the wordmark's alt text and the 💪 🏗 glyphs. `src/page-copy.spec.tsx` renders every export of `src/index.ts` with no text and fails on any readable text, alt, placeholder, aria-label and title included, that the render did not pass, naming the export. The robusta site passes its text in `apps/robusta-build/src/landing` and `src/chrome`, from its site configuration's `pageCopy`.

`SkButton` renders an anchor when given an `href`, a button otherwise. A footer item and a service card's link line take an optional `href`; without one, the label renders as text and no anchor. The props are typed in `dist/**/*.d.ts`; the architectural map is `design-system.archi.md`.

---

## Sources

**Brand inputs used:**
- written direction document ("Robusta Build — Design System Direction")
- aesthetic references: hand-drawn sketchnotes, napkin diagrams, [Wizard Zines](https://wizardzines.com) by Julia Evans
- mascot brief: "Crystal Tux" — a cross-eyed Linux penguin

---

## Index — what's in this folder

```
README.md                  — you are here
SKILL.md                   — agent skill manifest (Claude Code compatible)
colors_and_type.css        — css vars: color, type scale, semantic styles, paper textures
sketch.css                 — hand-drawn primitives, marketing section layout, breakpoints

assets/                    — mascot and wordmark, listed under Import — assets
articles/                  — the rules of blog articles, their text and their figures, and one guideline per piece

ui_kits/
  marketing/
    BrandLogo.jsx          — logo component (💪 + 🏗 robusta\build), inline so emoji glyphs render
    index.html             — full clickable home page
    *.jsx                  — modular components
```

---

## Content fundamentals

The voice is the design. Get the writing right and the visuals follow.

### tone

- **first-person plural, casual.** "we ship," "we won't pretend," not "the team will deliver."
- **direct second-person.** "you have a system that needs to work in five years." not "users may find that…"
- **no hedging.** confident but not boastful. we say what we'll do and what we won't.
- **technically precise.** real terms (idempotency, backpressure, p99 latency) used correctly. assume the reader has read a postmortem before.

### casing

- **a sentence starts with a capital letter**: every headline, paragraph, note and caption, and every `//` line of a page. `We ship things that last.`, never `we ship things that last.`
- **lowercase stays fine in bullet points**, like these, and in short UI labels: menu links, buttons, tags, the names and captions inside a diagram. buttons and tags are lowercased by their class in any case.
- **proper nouns keep their capitalization** — "Postgres," "Kafka," "Robusta Build." never "robusta build" mid-sentence.
- **acronyms stay caps** — SLO, AWS, gRPC.
- avoid Title Case, in buttons and in headlines. it's `book a call`, not `Book A Call`; `Invest in your code for the long term`, not `Invest In Your Code For The Long Term`.

### punctuation

- em dashes are fine — used as a thinking pause, like in handwritten notes.
- ellipses sparingly… they read tentative. we are not tentative.
- arrows in copy are encouraged: `request → queue → worker → db`.
- code voice in body is fine: `if it fails, retry with jitter.`

### emoji

- **no emoji in product copy.** they read consumer-friendly; we read engineering-serious.
- exception: terminal-style ascii (`->`, `~`, `[ok]`, `// todo`) is welcome — it's the same family as the rest of the system.
- one more exception, by design: the **logo itself** uses two emoji glyphs (💪 + 🏗) as its mark. it's a deliberate napkin-doodle gag, not decoration. don't repeat the pattern elsewhere.

### examples

> ✅ `We build software you can still maintain in five years.`
> ✅ `Your stack has grown faster than your invariants. Let's fix that.`
> ✅ `// Note to self: this is the tricky part.`
> ❌ `🚀 Robusta Build is a Premier Engineering Solutions Provider!`
> ❌ `We empower teams to deliver excellence at scale.` *(generic SaaS)*
> ❌ `BOOK A CALL TODAY` *(shouty title case)*

---

## Visual foundations

### palette

A near-monochrome system: paper and ink, with three brand ramps used sparingly. Color appears on perhaps 5–10% of any composition.

- `--paper` `#fafaf7` — primary background, warm off-white like printer paper
- `--paper-2` `#f3f1ea` — secondary panels
- `--ink` `#1a1a1a` — every stroke and heading
- `--ink-soft` `#2b2b2b` — body text
- `--ink-mute` `#6b6b66` — captions and side notes
- `--brand-primary` `#562571` — royal purple, the primary action
- `--brand-secondary` `#FFCC3F` — champagne gold, warmer secondary actions
- `--brand-accent` `#0B65C2` — signal blue, links and focus rings
- `--brand-error` `#b3261e` — errors

Each brand ramp has a `-soft` tint and a `-deep` tone. The `-soft` tints are highlighter washes — think of a light marker swept under a word — never full backgrounds. The `-deep` tones are hover and pressed states.

The error ramp, `--brand-error`, `--brand-error-soft` and `--brand-error-deep`, is consumed by no component of the package: a consuming site aliases its own semantic name onto it, as the v2 site does with `--destructive`, and coins no color. The base reads 6.25:1 against `--paper`, as text on paper and as a fill under paper text.

`--accent-blue`, `--accent-green`, `--accent-pink`, their `-soft` variants and `--accent-yellow-soft` are aliases onto the brand ramps: blue onto the accent, green onto the primary, pink onto the secondary's deep tone.

### typography

- `--font-sans`: IBM Plex Sans — body, headings and UI. `--font-display`, `--font-hand` and `--font-annot` are aliases onto it.
- `--font-script`: Caveat — the logo and rare hand-drawn accents.
- `--font-mono`: IBM Plex Mono — code.

The type scale is ten `--t-*` steps, each a `clamp()` running from its size at 320px to its size at 1536px, so text shrinks continuously as the viewport narrows:

- `--t-display` — 34–80px, the largest text of a section: the hero and closing-CTA headlines
- `--t-h1` — 28–56px, a section headline
- `--t-h2` — 24–40px
- `--t-h3` — 20–28px
- `--t-h4` — 18–20px
- `--t-lead` — 17–19px, one step above running text: intro, eyebrow, nav and button labels
- `--t-body` — 16–17px, running text and the font size of `html`
- `--t-small` — 14–15px, captions, side notes, footer links
- `--t-tiny` — 12–13px, the smallest labels
- `--t-code` — 13–14px, monospace

No component of the package declares a font size: every text size reads one of these steps. The emoji glyphs of `BrandLogo` are sized with the lockup, not as type.

Line length is a token: `--measure`, 68ch, the width a text-heavy page holds its body to. Written in characters, it follows the type scale.

### spacing & layout

- a loose 4px-based scale (`--sp-1` through `--sp-9`) — but we **deliberately allow a few px of irregularity** between sibling elements when it sells the hand-drawn feel.
- **no perfect grids.** if a row of three things is laid out, allow ~6–10px of vertical jitter between them. CSS `transform: rotate(-0.6deg)` on a card is encouraged.
- generous whitespace. paper is allowed to breathe.

### responsive

The package switches at five breakpoints, the Tailwind default set shadcn sits on, restated in plain CSS: the package imports no Tailwind theme.

- `sm` — 40rem, 640px
- `md` — 48rem, 768px
- `lg` — 64rem, 1024px
- `xl` — 80rem, 1280px
- `2xl` — 96rem, 1536px

Each width is written once, in one `@media (min-width: …)` block at the end of `sketch.css`; no `--bp-*` custom property exists. The rules are mobile-first: the base rule set is the narrow layout and each block widens it. 320px is a floor, not a breakpoint: no rule keys on it, and no section scrolls sideways there. A consuming site picks no breakpoint of its own; on Tailwind 4, its `md:` switches at the same width as the sections.

`preview/marketing-page.html` composes the eight sections as one page, to resize from 320px up.

### backgrounds

- **default**: solid `--paper`.
- `.paper` adds a faint two-layer dot grain (~2% black) so it doesn't look like a sterile white screen.
- `.paper-grid` for diagrams: a 22px dotted bullet-journal grid.
- `.paper-ruled` for note-style content.
- **never** gradients. **never** glassmorphism. **never** photographic backgrounds.

### borders & "shadows"

- borders are drawn by hand, as SVG, never with `border:`. A panel (`.sk-box`) or a callout (`.sk-callout`) is outlined by four strokes of the pen, one per side, that cross at the corners; buttons, tags and inputs keep a single closed outline. See "hand-drawn edges" in `sketch.css` and `preview/components-edges.html`.
- each side has four drawings. Boxes side by side take them in turn, so that neighbours do not look alike; `.sk-edge-t-1` … `.sk-edge-l-4` pick the drawing of a side by hand (`t` top, `r` right, `b` bottom, `l` left). A box alone two levels or more under a repeated parent always takes the same drawings: pick its sides there, from something stable such as the rank of the item, never at random.
- two modes: `sketch`, the default, and `serious`, the same strokes from a steadier hand. `data-sk-mode="serious"` on `<html>` or on a block sets it, `data-sk-mode="sketch"` brings the default back inside it. The mode changes the outlines of panels and callouts, nothing else.
- the band is the strip along a side that its stroke is drawn in, the pen line in its middle: it sets how far the line sits from the side and how much it wobbles. A panel takes `--edge-lg` (12px), a callout `--edge-md` (8px), a label `--edge-sm` (6px). `.sk-edge-md` suits a box under about 80px tall, `.sk-edge-sm` one under about 40px.
- never stretch a hand-drawn outline in both directions: on a wide, low box its bends turn into kinks.
- the 32 drawings are generated by `tools/gen_edges.py`, never edited by hand: change the numbers of `MODES`, run `python3 tools/gen_edges.py out.css`, replace the whole "hand-drawn edges" block of `sketch.css`, then the fingerprint in `src/stylesheets.spec.ts`.
- there are **no drop shadows** in this system. depth is conveyed by **offset stamps** — a solid black duplicate sitting 4px down-and-right behind a card. See `.sk-sticker` and `.sk-btn`: each is its own stacking context, `::after` the ink stamp under `::before`, which carries the fill and the outline, so the stamp shows on any background and never covers the label.
- corner radii are tiny (3–10px) because the wobbly stroke does the softening.

### animation

- **understated.** elements rarely bounce or zoom.
- preferred motion:
  - `transform: translate(2px, 2px)` on press (the sticker depresses into its shadow)
  - subtle `rotate` jitter on hover (–0.5° to +0.5°)
  - opacity fades 120–180ms `ease-out`
- **no parallax. no scroll-triggered choreography. no spring physics on UI.** an engineer's notebook doesn't bounce.

### hover & press states

- **hover**: shadow offset grows from 4px → 6px (the sticker "lifts"). optional 0.5° wobble.
- **press**: card depresses — `transform: translate(2px,2px)`, shadow inset to 0.
- **focus**: 2px dashed outline in `--accent-blue`, offset 4px. Visibly hand-drawn-feeling, never a clean rectangle.

### imagery

- no photography by default. if used, it should be **black-and-white, high-grain, half-tone** — dithered or screen-printed feel. never warm consumer photography.
- prefer hand-drawn diagrams over screenshots.
- the only "character" in the system is **Niktux**, used sparingly.

### transparency & blur

- effectively **none**. paper is opaque. ink is opaque. no `backdrop-filter`, no glass.
- the one exception: highlighter washes (`--accent-*-soft`) which feel translucent because the color is light, not because of opacity.

---

## Iconography

This system **avoids icon fonts** — they look too geometric and clean. Icons should look hand-drawn, matching the rest of the system.

**Approach (in order of preference):**

1. **Inline hand-drawn SVGs** with `stroke="#1a1a1a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"` and slight path imperfections. The primitives in `sketch.css` (`.sk-arrow-right`, `.sk-check`, `.sk-circle`) are the seed of an icon set — extend it as needed.
2. **Lucide via CDN** as a fallback for utility icons (chevrons, x, search, etc.) **with `stroke-width="1.6"` and a `class` that applies a slight `transform: rotate(-1deg)`** to fight the cleanness. This is a substitution — flag it whenever it appears in a real section.
3. **Unicode characters** are acceptable for terminal-style accents: `→ ← ↗ ✓ ✗ ~ //`.
4. **No emoji** in the product itself, with one exception: the brand logo uses 💪 + 🏗 as its mark (see `BrandLogo.jsx`). They break tone everywhere else.

**Niktux** is the one exception — a recurring mascot, not a generic icon. Use sparingly: hero areas, empty states, footer, occasional inline annotation. Never decorative on every screen.

---

## Component vocabulary

The visual language is built from these motifs, CSS classes of `sketch.css` except the highlighter washes, which live in `colors_and_type.css`:

- **rough boxes** — `.sk-box` — paper panels in a hand-drawn outline of four pen strokes, for cards, panels, sections.
- **stickers** — `.sk-sticker` — boxes with a 4px solid offset behind, conveying weight without shadow.
- **callouts** — `.sk-callout` — a note as wide as its text, in the same outline on a narrower band; `--yellow` for a gold wash, `--label` for a few words beside the thing they name.
- **edges** — `data-sk-mode` sets the mode of the outlines, `.sk-edge-t-1` … `.sk-edge-l-4` the drawing of one side, `.sk-edge-sm`, `.sk-edge-md` and `.sk-edge-lg` the band.
- **arrows** — `.sk-arrow-right` — the light pen arrow for copy (`request → queue → worker`).
- **flows** — `.sk-flow` lays out `.sk-flow-item` columns joined by `.sk-flow-arrow`, a bold marker arrow; `.sk-step` is a numbered disk on the ink stamp, `--primary`, `--secondary` or `--accent` for its fill; `--sk-step` on the row sizes the steps.
- **flag** — `.sk-flag` — the stop the reader plants: a gold cloth folded once, a purple outline, an ink pole; `--flag-size` sets its height, 64px by default.
- **console** — `.sk-console` on an `ol` or a `pre` — code on `--night`, the deep plum (`--brand-primary-deep`), the one dark surface: a hand-cut night sticker on the ink stamp. `.sk-console-line` per command, `.sk-console-cmd` on its `code` after a `›` prompt, `.sk-console-agent` in gold on the agent's `strong`, `.sk-console-note` beside it, under it below 560px of console. In a `pre`, `.sk-console-key` or a `strong` sets the words to spot in gold. Only code goes dark: never a section, a card or a page.
- **scribbles** — `.sk-scribble` — pink under-squiggle for emphasized words.
- **separators** — `.sk-divider` — wavy section breaks.
- **highlighter washes** — `.highlight-blue/green/pink/yellow` on text spans.
- **circles** — `.sk-circle` — a plain ring around a number or a word, for annotations.
- **tags** — `.sk-tag` — small inline labels.
- **buttons** — `.sk-btn`, `.sk-btn--primary`, `.sk-btn--ghost`.
- **inputs** — `.sk-input` inside `.sk-input-wrap`.
- **banquise bands** — `.sk-floe` between two sections (drawings on an ice floe over water), `.sk-snowline` as a panel's last child (drawings on a snow drift); the drawings come from `assets/decor/`, `--decor-size` sets their height. At most two or three bands per page.
- **testimonial** — `.sk-testimonial` on a `figure`, with `.sk-testimonial-quote` on its `blockquote`, `.sk-testimonial-author` on an optional `figcaption` and `.sk-testimonial-niktux` on an `img` of `niktux-thinks-centered.webp`, `alt=""`, last. Niktux speaks from a hand-cut card, small in its bottom-right corner; `--niktux-size` sets him, 120px by default, about 100px in a narrow column. Without a name line the words are Niktux's, in Robusta Build's voice; with one, they are that person's, word for word and with their agreement. One per section.
- **article** — `.sk-article` on the `article` of a blog article written in Markdown: the column (`--article-wide`, 720px) and its text on the measure (`--article-measure`, 640px), at 18px. It styles the bare elements of its direct children, so the rendered HTML needs no class; `.sk-article-lede` and `.sk-article-meta` mark the standfirst and the meta line, `.sk-article-wide` gives the wide column to anything else than a figure, a console or a testimonial. The only rules that read the `--article-*` tokens, used inside an article only. Rules and sizes: `articles/README.md` and `articles/Article.md`.
- **article figures** — `.sk-figure`, with `.sk-figure-head`, `.sk-figure-title`, `.sk-figure-sub`, `.sk-figure-body` and `.sk-figure-source`: the frame of a figure in a blog article, the only rules that read the `--chart-*` tokens. A category apart, used inside an article only.

The marketing sections carry their layout as classes of `sketch.css`, one block per section named after its component in kebab-case: `.sk-hero`, `.sk-site-header`, `.sk-site-footer`, `.sk-services-grid`, `.sk-flow-diagram`, `.sk-questions-list`, `.sk-principles-list`, `.sk-notes-preview`, `.sk-cta`, the home page's `.sk-home-hero` (the building, one floor per product), `.sk-product-doors`, `.sk-library-showcase` and `.sk-workshop`, and `.sk-brand-logo` for the logo. A part is `.sk-<section>__<part>` and a variant `--<modifier>`, as in `.sk-hero__title` or `.sk-services-grid__card--tilt-left`.

These class names are what a site overrides in the layout. Every layout rule of the package is written at single-class specificity with no `!important`, so a site selector carrying one class more, `.home .sk-hero__grid` for instance, wins whatever the load order. A section root takes `className` and `style`, `style` applied last; no section takes a prop per part.

---

## Don't

- ❌ glossy gradients, photo-realistic shading, 3D anything
- ❌ glassmorphism, frosted blur, neumorphism
- ❌ rounded-corners-with-colored-left-border cards
- ❌ generic SaaS hero templates ("hero on left, screenshot on right, gradient blob in corner")
- ❌ emoji in product copy
- ❌ Inter, Roboto, system-ui, SF Pro, or any clean geometric sans
- ❌ ruler-perfect alignment everywhere — the system *needs* a touch of irregularity
- ❌ an icon for every label
