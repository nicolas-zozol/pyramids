# ArticleFailureFlow

The steps of a pipeline in a row, the typical failure under each, and one failure in the accent: where a chain breaks, and which break the article is about.

**Articles only.** It is drawn inside the `ArticleFigure` frame and follows the section “Articles — blog articles: the text and the figures” (`README.md`). The reference drawing is the ArticleFailureFlow card of the Claude Design design system: D3 computes the positions, Rough.js draws the boxes, and the script takes every color from the `chart-*` tokens. The system does not ship those two libraries; the preview loads them for itself.

## Data

`{ steps: [{ name, note, failure }], highlight }`: three or four steps, each with its name, an optional note under it and its typical failure. `highlight` is the rank of the one failure the title talks about.

## Drawing

- **A step** is a box, every box the same width: the longest name or note, plus 14px on each side. It is 60px high. Its outline is `chart-axis`, drawn with Rough.js as the section says; its fill is `paper`. The name is 14px in 600, the note 14px in `chart-text-mute`.
- **An arrow** joins two boxes: the system's marker arrow, in `chart-axis`, 6px clear of each box.
- **A failure** hangs under its box: a straight leader of 21px, 5px clear of the box, then the label, 14px, centred. A quiet failure is in `chart-text-mute`, its leader dashed `5 5`.
- **The highlighted failure**, exactly one: its box is filled with `chart-accent` and its name and note turn `paper`; its leader is solid, in `chart-accent`; its label is in `chart-accent` and in 600.
- **A row** spans the width of the figure. The gap between two boxes is 40px at least; spare width widens the gaps up to 96px, then the boxes. A failure wider than its box, at either end of the row, pushes the row in by half the difference. A note too long for its box takes two lines, and every box then grows to 79px.
- **A stack** replaces the row when the names do not fit, when a gap would fall under 40px, or when two failure labels would come within 16px of each other: the boxes stand one under the other, 40px apart, joined by arrows pointing down, each failure beside its box after a 21px leader, on two lines if it must.
- The frame's `aria-label` reads the steps in order, each with its failure, then names the highlighted one.

## How much text fits

In a 720px column the figure is 672px wide inside its frame. A row then gives each line of a box this much room: 168px for three steps, 109px for four (about 14 characters), 74px for five (about 9). A name must fit on one line; a note may take two. So four steps is the most a column takes in a row; a fifth stacks the figure. On a phone it always stacks.

## When to use it

- To show where a chain of three or four stages breaks, one failure per stage, when the article then follows one of them.

## When not to use it

- For a process without failures: that is the Flow of the marketing pages, outside articles.
- For a call graph, with branches, returns or loops: this is one line, read once from left to right.
- For numbers to read: that is a chart.

## Mistakes to avoid

- Two failures highlighted, or none: the figure no longer says which one the title is about.
- A failure written as a sentence: it is two or three words.
- A fifth step, or names too long for a row: shorten them before accepting a stack in a column.
- Arrows or leaders drawn with Rough.js, or boxes with Rough's default double stroke.
- The alert color for the highlighted failure: here the accent says what the article is about; `chart-alert` is for a state in a legend.
