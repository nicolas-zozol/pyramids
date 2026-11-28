import { Fragment, type ReactNode } from 'react';

/** A run of a sentence: plain text, a word set in bold, a word of code, or a word under the yellow highlighter. */
export type TextRun =
  | string
  | { strong: string }
  | { code: string }
  | { mark: string };

/** The runs of one sentence, in order; `strongClassName` is given to each bold run. */
export function renderRuns(
  runs: TextRun[],
  strongClassName?: string,
): ReactNode {
  return runs.map((run, i) => (
    <Fragment key={i}>
      {typeof run === 'string' ? (
        run
      ) : 'strong' in run ? (
        <strong className={strongClassName}>{run.strong}</strong>
      ) : 'code' in run ? (
        <code>{run.code}</code>
      ) : (
        <strong className="highlight-yellow">{run.mark}</strong>
      )}
    </Fragment>
  ));
}
