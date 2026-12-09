interface ArticleProseProps {
  html: string;
  /** The Locale of the article: the text is read in it. */
  locale: string;
}

/**
 * The one boundary where a body reaches the DOM, and the site's only
 * `dangerouslySetInnerHTML` (R-ARTICLEPAGE-04), in the `.sk-article` column of
 * the design system.
 *
 * The string is safe by construction on three counts: it is produced at build
 * time from a corpus committed to this repository, remark-html 16 by default
 * both drops raw HTML and sanitizes what markdown produced (R-ARTICLEPAGE-27),
 * and nothing user-supplied reaches it.
 *
 * The design system styles the bare elements that are direct children of a
 * `.sk-article`: the title, the summary and the date of the article are the
 * cover's, and the text starts at its first paragraph.
 */
export function ArticleProse({ html, locale }: ArticleProseProps) {
  return (
    <article
      className="sk-article"
      lang={locale}
      dangerouslySetInnerHTML={{ __html: asConsoles(html) }}
    />
  );
}

/**
 * Every fenced block becomes the design system's console. The sanitizer strips
 * any class from a `pre`, so it is set here; and every `<pre>` of a body comes
 * from a fenced block, raw HTML being dropped.
 */
function asConsoles(html: string): string {
  return html.replaceAll('<pre>', '<pre class="sk-console">');
}
