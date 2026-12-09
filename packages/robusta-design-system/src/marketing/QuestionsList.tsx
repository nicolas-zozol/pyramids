import type { CSSProperties, ReactNode } from 'react';
import { renderRuns, type TextRun } from './text-runs.tsx';

/** One open question as an agent writes it: its key, the question, the one answer it proposes, why, and the answer it got. */
export interface QuestionEntry {
  /** `OQ-<infix>-<n>`, the entry's key in its document. */
  key: string;
  question: string;
  proposition: string;
  rationale: string;
  /** `lgtm`, or the reader's own answer. */
  resolution: string;
}

/** The questions that hold the pipeline: their sign on a gold chip, their name, and what they do. */
export interface QuestionsStop {
  sign: string;
  name: string;
  say: TextRun[];
}

/** The field names of an entry, as the format writes them. */
export interface QuestionLabels {
  proposition: string;
  rationale: string;
  resolution: string;
}

export interface QuestionsListProps {
  /** The section's id, `open-questions` when absent. */
  id?: string;
  eyebrow?: string;
  title?: ReactNode;
  /** Paragraph between the title and the entries. */
  intro?: ReactNode;
  /** The line that leads into the entries. */
  between?: string;
  labels: QuestionLabels;
  entries?: QuestionEntry[];
  /** Line under the entries, what an answer may be. */
  legend?: ReactNode;
  /** Under the legend, behind a dashed rule: the questions that hold the pipeline. */
  stop?: QuestionsStop;
  className?: string;
  style?: CSSProperties;
}

/**
 * Open questions as an agent writes them at the end of a document: each entry
 * a card, its field names in mono as in the file, the resolution washed in gold.
 * One column below `lg`, two above.
 */
export function QuestionsList({
  id = 'open-questions',
  eyebrow,
  title,
  intro,
  between,
  labels,
  entries = [],
  legend,
  stop,
  className,
  style,
}: QuestionsListProps) {
  const merged = ['sk-questions-list', className].filter(Boolean).join(' ');

  return (
    <section id={id} className={merged} style={style}>
      <div className="sk-questions-list__head">
        {eyebrow ? (
          <div className="sk-questions-list__eyebrow">{eyebrow}</div>
        ) : null}
        {title ? <h2 className="sk-questions-list__title">{title}</h2> : null}
        {intro ? <p className="sk-questions-list__intro">{intro}</p> : null}
      </div>
      {between ? <p className="sk-questions-list__between">{between}</p> : null}
      <div className="sk-questions-list__entries">
        {entries.map((entry) => (
          <article
            key={entry.key}
            className="sk-box sk-sticker sk-questions-list__entry"
          >
            <p className="sk-questions-list__question">
              <span className="sk-questions-list__key">{entry.key}</span>{' '}
              {entry.question}
            </p>
            <dl className="sk-questions-list__fields">
              <dt className="sk-questions-list__label">{labels.proposition}</dt>
              <dd className="sk-questions-list__value">{entry.proposition}</dd>
              <dt className="sk-questions-list__label">{labels.rationale}</dt>
              <dd className="sk-questions-list__value">{entry.rationale}</dd>
              <dt className="sk-questions-list__label">{labels.resolution}</dt>
              <dd className="sk-questions-list__value sk-questions-list__value--resolution">
                <span className="highlight-yellow">{entry.resolution}</span>
              </dd>
            </dl>
          </article>
        ))}
      </div>
      {legend ? <p className="sk-questions-list__legend">{legend}</p> : null}
      {stop ? (
        <p className="sk-questions-list__stop">
          <span className="sk-mark sk-mark--you" aria-hidden="true" />
          {stop.sign ? (
            <span className="sk-sticker sk-sticker--secondary sk-sticker--chip sk-questions-list__sign">
              {stop.sign}
            </span>
          ) : null}
          <span className="sk-questions-list__stop-say">
            {stop.name ? (
              <strong className="sk-questions-list__stop-name">
                {stop.name}
              </strong>
            ) : null}{' '}
            {renderRuns(stop.say, 'sk-questions-list__stop-name')}
          </span>
        </p>
      ) : null}
    </section>
  );
}
