import type { CodeLine } from '@robusta/pyramids-design-system';
import { Fragment } from 'react';
import { getPageCopy } from '../seopyramids.config.ts';
import {
  MASALA_GITHUB,
  MASALA_PACKAGE,
  MASALA_RECIPES,
  MASALA_VIDEO,
  MASALA_WORDS,
} from './masala-recipes.ts';

export interface MasalaSectionProps {
  locale: string;
  /** The id of the section, which the header links to. */
  id: string;
}

const LINE_CLASS = ['rb-line', 'rb-line rb-line--in', 'rb-line rb-line--in2'];

/** The first part of the canvas board HomeWork: Masala Parser, its two recipes, its words and its install line. */
export function MasalaSection({ locale, id }: MasalaSectionProps) {
  const masala = getPageCopy(locale).landing.masala;

  return (
    <section className="rb-wrap" id={id}>
      <div className="rb-intro">
        <div>
          <h2 className="rb-title">{masala.title}</h2>
          <p className="rb-eyebrow">{masala.eyebrow}</p>
          <p className="rb-lede">{masala.lede}</p>
        </div>
        <ul className="rb-ticks">
          {masala.ticks.map((tick) => (
            <li key={tick}>
              <span className="sk-check" aria-hidden="true" />
              <span>{tick}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rb-recipes">
        {MASALA_RECIPES.map((recipe, i) => (
          <figure className="rb-recipe" key={i}>
            <figcaption className="rb-recipe-name">
              {masala.captions[i]}
            </figcaption>
            <pre className="sk-console">
              <code>
                {recipe.lines.map((line, j) => (
                  <span key={j} className={LINE_CLASS[line.indent ?? 0]}>
                    {codeRuns(line)}
                  </span>
                ))}
              </code>
            </pre>
            <p className="rb-recipe-out">
              <span
                className="sk-arrow-right"
                role="img"
                aria-label={masala.resultLabel}
              />
              <code className="sk-sticker sk-sticker--yellow rb-value">
                {recipe.result}
              </code>
            </p>
          </figure>
        ))}
      </div>

      <p className="rb-example-lead">{masala.wordsLead}</p>
      <ul className="rb-spices">
        {MASALA_WORDS.map(({ term, tone }) => (
          <li key={term}>
            <code className={`sk-sticker sk-sticker--${tone} sk-sticker--chip`}>
              {term}
            </code>
            <span>{masala.meanings[term]}</span>
          </li>
        ))}
      </ul>

      <div className="rb-install">
        <ol className="sk-console">
          <li className="sk-console-line">
            <code className="sk-console-cmd">
              <strong className="sk-console-agent">npm</strong>
              {` install ${MASALA_PACKAGE}`}
            </code>
            <span className="sk-console-note">{masala.installNote}</span>
          </li>
        </ol>
        <p className="rb-install-links">
          <a className="rb-go" href={MASALA_GITHUB}>
            {`${MASALA_GITHUB.replace('https://', '')} →`}
          </a>{' '}
          <a className="rb-go" href={MASALA_VIDEO}>
            {masala.videoLabel}
          </a>
        </p>
      </div>
    </section>
  );
}

/** A line of source, its keywords in gold; a blank line keeps its height. */
function codeRuns(line: CodeLine) {
  if (line.runs.length === 0) return ' ';
  return line.runs.map((run, i) => (
    <Fragment key={i}>
      {typeof run === 'string' ? (
        run
      ) : (
        <strong className="sk-console-agent">{run.key}</strong>
      )}
    </Fragment>
  ));
}
