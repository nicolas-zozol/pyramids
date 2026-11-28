# Article

The column and the text of a blog article: a title, a standfirst and a meta line, then running text at 18px on a 640px measure, with figures and code breaking out to 720px.

**Articles only.** It is the wrapper of an article written in Markdown: inside `.sk-article` the bare elements are styled, so the HTML a Markdown renderer writes needs no class. The reasons behind the sizes are in the section “Articles — blog articles: the text and the figures” (`README.md`).

- `.sk-article`, on the `article` element, is the column: 720px wide at most (`article-wide`), centred, with the text on a 640px measure inside it (`article-measure`). Under 720px it takes the room there is; the page keeps a gutter of 16px or more on each side. Give it its `lang`.
- The head: an `h1` is the title; `.sk-article-lede`, on a `p`, the standfirst; `.sk-article-meta`, on a `p`, the line that says who, how long and when, closed by a hand-drawn rule. The standfirst and the meta line are optional.
- The text: `h2` and `h3` for the two levels of heading; `p`, `ul`, `ol`, `blockquote`, `table`, `hr`, `img`, and a `figure` with its `figcaption`; inside them `a`, `strong`, `em`, `mark` and `code`. None takes a class.
- Code blocks are the console, `<pre class="sk-console"><code>…</code></pre>`, here at 14px so that 80 columns fit the column. Have the Markdown renderer add the class; a `pre` that misses it is set on `night` all the same, never on paper.
- Figures (`.sk-figure`), consoles and testimonials take the wide column by themselves. `.sk-article-wide` gives it to anything else: a wide picture, a table that needs the room.

## Sizes and space

- Title 40px (32px under `sm`, `article-title-phone-size`), standfirst 22px, `h2` 28px, `h3` 22px, text 18px at a line height of 1.6: the `article-*-size` tokens and `article-body-leading`. Meta lines and captions are 14px, tables 16px, inline code 16px.
- Headings are `fg-1`, text `fg-2`, meta lines and captions `fg-3`. A link is `brand-accent` and underlined, never colored alone.
- 24px between two blocks. 64px above an `h2` and 16px under it; 48px above an `h3` and 12px under it: a heading holds on to what it introduces. 32px around a figure, a console or a testimonial; leave 4px free on their right for the stamp.
- A list item starts with a dash, as in handwritten notes; a numbered item with its number in 600. A quotation has the pen line down its left side. An `hr` is a short hand-drawn rule.

## Writing in it

- One `h1`, then `h2`, then `h3`: no level skipped, none chosen for its size. A heading is a phrase with one capital, not Title Case.
- A paragraph says one thing. Three to six lines read well on this measure; past eight, cut it.
- `strong` marks the word to keep, `em` a term or a title, `mark` the one idea of the article, once or twice. Not all three in one sentence.
- A link says where it goes: `the Kafka documentation on retries`, never `here`.
- A quotation is someone else's words, with who said them in a `footer` or a `cite` inside the `blockquote`. When Niktux speaks, it is a testimonial.
- Code lines stay under 80 columns. In a console, `.sk-console-key` goes on the two or three words to spot, not on every keyword.
- In French, set `lang="fr"` and let the renderer put the narrow no-break spaces: before `;`, `:`, `!`, `?` and inside `«` `»`.

## When to use it

- For the page of a blog article, and for any long text meant to be read from top to bottom: a guide, a page of documentation.

## When not to use it

- For a marketing page: its sections use the page text styles (`h1` to `h4`, `p`), sized to be scanned.
- Inside a card, a callout or a console: their text is theirs.

## Mistakes to avoid

- Text at the full 720px: at 16px that is 97 characters a line, and even at 18px it is 87. The measure is 640px.
- Text under 18px on a phone to "fit more": the column narrows, the type does not.
- A code block left as a bare `pre`, or a console at the width of the text: code takes the wide column.
- A class invented for one article. If an element is missing here, it is added to the system.
- Two `h1`, or headings picked for their size.
