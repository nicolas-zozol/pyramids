# ArticleFigure

The common frame of every figure in a blog article: a title that states the finding, a line that says what is shown, the drawing, and its source, on a hand-cut card standing on the ink stamp.

**Articles only.** What may be drawn inside the frame, and how (color, line, text), is in the section “Articles — blog articles: the text and the figures” (`README.md`).

- `.sk-figure` is the card: `paper` cut by hand, the 1.5px pen line and the system's 4px ink stamp, like the testimonial. It stays level, without the testimonial's tilt: an axis and a row of boxes must read straight. It takes the width of the article column; leave 4px free on its right and under it for the stamp. Its padding is 24px, 16px on a phone.
- `.sk-figure-head`, a `figcaption`, holds `.sk-figure-title` (20px in 600) and, optional, `.sk-figure-sub` (16px in `chart-text-mute`).
- `.sk-figure-body` holds the drawing, an `svg`. Text in it inherits IBM Plex Sans at 14px with tabular figures, in `chart-text`. Give it `role="img"` and an `aria-label` that says the figure in one or two sentences; the `svg` inside is `aria-hidden`.
- `.sk-figure-source`, optional, 14px in `chart-text-mute`: where the numbers or the case come from.

The reference drawing is the ArticleFigure card of the Claude Design design system.

## The title

- The title states the finding, as a sentence with its capital and its period: `One poisoned message stops the whole queue.` A label is not a title: `Queue states`, `Lag over time`.
- The line under it says what is shown: the unit, the scope, the period. `Consumer lag in messages, one partition, 30 minutes.`
- The source says where the numbers or the case come from. A diagram of a mechanism needs none.

## When to use it

- Around every figure of a blog article: a diagram, a chart, a before and after.

## When not to use it

- Outside an article: a marketing page uses the system's boxes, stickers and flow.
- Around a picture, a screenshot or code: a picture needs no card, and code goes in the console.
- As a card for text: it frames a drawing.

## Mistakes to avoid

- A title that names the subject instead of stating the finding.
- A drawing whose `svg` scales with a `viewBox`: on a phone its 14px labels render at 7px.
- A stamp, a tilt or a sticker inside the frame.
- The frame's classes, or a `chart-*` token, outside an article.
