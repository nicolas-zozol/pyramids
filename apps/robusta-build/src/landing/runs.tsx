import type { TextRun } from '@robusta/pyramids-design-system';
import { Fragment, type ReactNode } from 'react';

/** The runs of one sentence as the canvas writes them: a bold run in `<b>`, code in `<code>`, a marked run highlighted. */
export function runs(sentence: TextRun[]): ReactNode {
  return sentence.map((run, i) => (
    <Fragment key={i}>
      {typeof run === 'string' ? (
        run
      ) : 'strong' in run ? (
        <b>{run.strong}</b>
      ) : 'code' in run ? (
        <code>{run.code}</code>
      ) : (
        <strong className="highlight-yellow">{run.mark}</strong>
      )}
    </Fragment>
  ));
}
