# Articles — blog articles: the text and the figures

A category of its own: the page of a blog article, its text and its figures. Nothing here is used outside an article, and an article takes little from the rest of the system: its paper, its ink, its pen line, its console for code.

## What belongs to it

- **This section**: the rules an article follows, for its text, then for its figures.
- **Guidelines**, all named `Article…`: `Article.md`, the column and the text; `ArticleFigure.md`, the common frame of a figure; then one per kind of figure, starting with `ArticleFailureFlow.md`.
- **Tokens**, in `colors_and_type.css`, named `article-…` for the text (the two widths of the column, the sizes of its text and its line height) and `chart-…` for the figures (nine colors and three numbers for Rough.js).
- **Classes**, named `.sk-article…` and `.sk-figure…`, in one block of `sketch.css`; the title's size from `sm` up and the table's layout sit in its `sm` query.

Kept apart, both ways: no page, rule or component outside an article reads an `article-*` or a `chart-*` token, a `.sk-article` or a `.sk-figure` class; and a figure reads no other color than the `chart-*` tokens and `paper`, and takes none of the marketing pieces: no sticker, no numbered step, no floe, no tilt.

## The text of an article

### The column

- **Text keeps to a measure of 640px** (`article-measure`). A line is comfortable between 45 and 75 characters, and WCAG 1.4.8 stops at 80. Measured with IBM Plex Sans, in French and in English: 18px on 640px gives about 77 characters a line. The system's page text, 16px, would give 97 on 720px.
- **Figures and code take 720px** (`article-wide`), 40px more on each side. 80 columns of code at 14px fit it exactly, and so does a row of four steps in a figure. A frame justifies the wider block: what has no frame, a table, a picture, stays on the measure unless it needs the room.
- **On a phone nothing shrinks.** The column takes the width there is, about 38 characters a line, and the text stays at 18px. Only the title goes from 40px to 32px.

### The type

- Five sizes, all IBM Plex Sans, each an `article-*` token: the title 40px (32px under `sm`, its own token), the standfirst 22px, an `h2` 28px, an `h3` 22px, the text 18px. Each level is a quarter larger than the one below, or more, so it is seen at a glance and none shouts. The stylesheet reads the tokens: a size changed there changes the article.
- Text is set at 1.6: a long line needs the room to find the next one. Headings are tighter, 1.15 to 1.3.
- Left-aligned, never justified; no hyphenation. Headings and the standfirst are balanced over their lines.
- Emphasis is the true italic and the 600 of the family. Links are `brand-accent` and underlined: color alone does not say “link”.

### The rhythm

- One space between two blocks, 24px. A heading sits close to what it introduces and far from what came before: 64px above an `h2` and 16px under, 48px above an `h3` and 12px under.
- A figure, a console or a testimonial has 32px above and under it, and its 4px ink stamp.
- The head of the article, title, standfirst and meta line, is closed by a hand-drawn rule; a break inside the text is a short one.

### Code

- A block of code is the console, on `night`, at 14px: 80 columns to a line, the limit to write code for. Longer lines wrap.
- Inline code keeps the system's chip, at the size of its line.

## The figures of an article

### Who draws

The application draws its figures itself: D3.js computes, Rough.js gives the hand line, and its own components write the SVG. The system ships neither library. It fixes what they must produce: the tokens, the frame, and a guideline per kind of figure. The reference drawings are the cards of the Claude Design design system, each loading the two libraries from a CDN for itself alone; what binds is the guideline and its numbers.

### Color

- **Gray first.** `chart-data` and `chart-text-mute` carry everything the title does not talk about.
- **One accent per figure.** `chart-accent`, the purple, goes on the one thing the title talks about: a series, a step, a label. `chart-accent-alt`, the gold, is for the rare figure whose title compares two things.
- **The alert is a state, not an emphasis.** `chart-alert` marks an error in a figure that shows states, with a legend. It is the one color outside the three brand hues, and it is used nowhere else in the system. A figure uses the accent or the alert, never both.
- **Never color alone.** A state also carries a glyph or a label, a cross on an error, a check on a processed cell, and a highlighted label is also set in 600. `chart-alert` was chosen to stay apart from the purple, the gold, the gray and the ink for color-blind readers (ΔE2000 of 21 or more under simulated protanopia, deuteranopia and tritanopia), but it is exactly as light as `chart-data` (1:1 between them): printed in gray, only the cross tells an error from a processed cell.
- **Fills that need an outline.** The gold (1.4:1 on `paper`) and `chart-wash` (1.1:1) are fills, always inside a `chart-axis` outline: never a line, a point or text. `chart-grid` (2.3:1) is for gridlines and ticks, never for text.
- By name, never by value: `fill="var(--chart-accent)"`. No hex in a figure, no gradient, no shadow, no opacity.

### Line

- **What wobbles.** Boxes, and annotation lines of 48px or more, drawn with Rough.js as one stroke at the pen line: `roughness` from `chart-roughness-frame`, `bowing` 1, `strokeWidth` 1.5, `disableMultiStroke`, `preserveVertices`, fills solid (`fillStyle: "solid"`, never hachure). Rough's own defaults, two strokes at roughness 1, read twice as heavy as the system's pen line. A solid fill may miss its outline by a pixel, like a marker: leave it.
- **What stays straight.** Arrows: the system's marker arrow, a 3px shaft and a solid head, as `.sk-flow-arrow`. Lines under 48px: Rough's wobble does not scale down, and kinks them. And every data mark, lines, points, bars and cells: data is crisp, like code (`chart-roughness-data` is 0).
- **The same at every load.** Each shape takes `chart-seed` plus its rank in the figure, so a figure drawn at build time and drawn again in the browser is the same drawing.
- **The stamp is the frame's.** The figure's card stands on the 4px ink stamp; nothing inside a figure is stamped.
- **No motion.** A figure does not animate.

### Text in a figure

- Nothing under 14px, at any width: names in 600, notes and ticks in `chart-text-mute`.
- Draw the `svg` at the width of its container, in pixels, and draw it again when that width changes. Never scale it down with a `viewBox`: its text shrinks with it, and a 14px label drawn for 720px renders at 7px on a phone. When a row no longer fits, the figure stacks.
- The title states the finding, as a sentence with its capital. Names and captions inside the drawing may stay lowercase.
- Figures of numbers use tabular figures; the frame sets them.

### For a reader who does not see the drawing

- The title and the source are text in the page, not in the `svg`.
- The drawing has `role="img"` and an `aria-label` that says it in one or two sentences: what is shown, then what to notice. A chart also gives its numbers as a table.

### Before a figure ships

- Look at it at 720px and at 328px: no text under 14px, nothing cut, no label over another.
- One accent, or the alert; every state with its glyph; every gold or wash fill inside its outline.
- Every color a `chart-*` token, every size from this section or from the figure's guideline.
