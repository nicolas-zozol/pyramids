interface ArticleProseProps {
  html: string;
}

/**
 * The one boundary where a body reaches the DOM, and the site's only
 * `dangerouslySetInnerHTML` (R-ARTICLEPAGE-04), in a `.sk-article` column of
 * the design system.
 *
 * The string is safe by construction on three counts: it is produced at build
 * time from a corpus committed to this repository, remark-html 16 by default
 * both drops raw HTML and sanitizes what markdown produced (R-ARTICLEPAGE-27),
 * and nothing user-supplied reaches it.
 *
 * The body is a `.sk-article` of its own: the design system styles the bare
 * elements that are direct children of one, and the head of the article,
 * rendered by React, cannot share their parent.
 */
export function ArticleProse({ html }: ArticleProseProps) {
  return (
    <div
      className="sk-article"
      style={{ marginTop: 'var(--sp-6)' }}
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
