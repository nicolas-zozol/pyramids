# Articles — figures in blog articles

A category of its own: the diagrams and charts of a blog article. Nothing here is used outside an article, and a figure uses nothing from the rest of the system but its paper, its type and its pen line.

## What belongs to it

- **This section**: the rules every figure follows.
- **Guidelines**, one per figure, named `Article…`: `ArticleFigure.md`, the common frame, then one per kind of figure, starting with `ArticleFailureFlow.md`.
- **Tokens**, all named `chart-…`, in `colors_and_type.css`: nine colors and three numbers for Rough.js.
- **Classes**, all named `.sk-figure…`, in one block of `sketch.css`.

Kept apart, both ways: no page, rule or component outside an article figure reads a `chart-*` token or a `.sk-figure` class; and a figure reads no other color than those tokens and `paper`, and takes none of the marketing pieces: no sticker, no numbered step, no floe, no tilt.

## Who draws

The application draws its figures itself: D3.js computes, Rough.js gives the hand line, and its own components write the SVG. The system ships neither library. It fixes what they must produce: the tokens, the frame, and a guideline per kind of figure. The reference drawings are the cards of the Claude Design design system; what binds is the guideline and its numbers.

## Color

- **Gray first.** `chart-data` and `chart-text-mute` carry everything the title does not talk about.
- **One accent per figure.** `chart-accent`, the purple, goes on the one thing the title talks about: a series, a step, a label. `chart-accent-alt`, the gold, is for the rare figure whose title compares two things.
- **The alert is a state, not an emphasis.** `chart-alert` marks an error in a figure that shows states, with a legend. It is the one color outside the three brand hues, and it is used nowhere else in the system. A figure uses the accent or the alert, never both.
- **Never color alone.** A state also carries a glyph or a label, a cross on an error, a check on a processed cell, and a highlighted label is also set in 600. `chart-alert` was chosen to stay apart from the purple, the gold, the gray and the ink for color-blind readers (ΔE2000 of 21 or more under simulated protanopia, deuteranopia and tritanopia), but it is exactly as light as `chart-data` (1:1 between them): printed in gray, only the cross tells an error from a processed cell.
- **Fills that need an outline.** The gold (1.4:1 on `paper`) and `chart-wash` (1.1:1) are fills, always inside a `chart-axis` outline: never a line, a point or text. `chart-grid` (2.3:1) is for gridlines and ticks, never for text.
- By name, never by value: `fill="var(--chart-accent)"`. No hex in a figure, no gradient, no shadow, no opacity.

## Line

- **What wobbles.** Boxes, and annotation lines of 48px or more, drawn with Rough.js as one stroke at the pen line: `roughness` from `chart-roughness-frame`, `bowing` 1, `strokeWidth` 1.5, `disableMultiStroke`, `preserveVertices`, fills solid (`fillStyle: "solid"`, never hachure). Rough's own defaults, two strokes at roughness 1, read twice as heavy as the system's pen line. A solid fill may miss its outline by a pixel, like a marker: leave it.
- **What stays straight.** Arrows: the system's marker arrow, a 3px shaft and a solid head, as `.sk-flow-arrow`. Lines under 48px: Rough's wobble does not scale down, and kinks them. And every data mark, lines, points, bars and cells: data is crisp, like code (`chart-roughness-data` is 0).
- **The same at every load.** Each shape takes `chart-seed` plus its rank in the figure, so a figure drawn at build time and drawn again in the browser is the same drawing.
- **The stamp is the frame's.** The figure's card stands on the 4px ink stamp; nothing inside a figure is stamped.
- **No motion.** A figure does not animate.

## Text

- Nothing under 14px, at any width: names in 600, notes and ticks in `chart-text-mute`.
- Draw the `svg` at the width of its container, in pixels, and draw it again when that width changes. Never scale it down with a `viewBox`: its text shrinks with it, and a 14px label drawn for 720px renders at 7px on a phone. When a row no longer fits, the figure stacks.
- The title states the finding, as a sentence with its capital. Names and captions inside the drawing may stay lowercase.
- Figures of numbers use tabular figures; the frame sets them.

## For a reader who does not see the drawing

- The title and the source are text in the page, not in the `svg`.
- The drawing has `role="img"` and an `aria-label` that says it in one or two sentences: what is shown, then what to notice. A chart also gives its numbers as a table.

## Before a figure ships

- Look at it at 720px and at 328px: no text under 14px, nothing cut, no label over another.
- One accent, or the alert; every state with its glyph; every gold or wash fill inside its outline.
- Every color a `chart-*` token, every size from this section or from the figure's guideline.
