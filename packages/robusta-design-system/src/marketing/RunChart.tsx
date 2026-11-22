import { Fragment, type CSSProperties } from 'react';
import { SkButton } from '../primitives/SkButton.tsx';
import { PlainLink, type SkLinkComponent } from '../primitives/SkLink.tsx';
import type { FlowExampleLine, FlowStep } from './FlowDiagram.tsx';
import type { ActionLink } from './HomeHero.tsx';
import { renderRuns, type TextRun } from './text-runs.tsx';

/** One way to run the steps: how far it goes, and the sign it stops on. */
export interface ChartRun {
  /** The name of the run, in bold before what it does. */
  name: string;
  say: TextRun[];
  /** How many steps run, from the first. */
  reach: number;
  /** `done`: a check, the whole row ran; `flag`: the stop the reader planted; `question`: a question that holds the run. */
  stop: 'done' | 'flag' | 'question';
  /** The name of the stop, on a gold chip above its sign. */
  sign?: string;
  /** What the run line says to a reader who cannot see it. */
  label: string;
}

/** The commands of the example, led by a sentence whose middle is struck through. */
export interface ChartExample {
  lead: string;
  /** What the example no longer needs, struck through. */
  struck?: string;
  rest?: string;
  lines: FlowExampleLine[];
}

export interface RunChartProps {
  /** The section's id, `runs` when absent. */
  id?: string;
  eyebrow?: string;
  title?: string;
  intro?: string;
  /** The one who runs the steps, on a purple chip. */
  conductor?: string;
  /** A word beside the conductor about the runs. */
  say?: string;
  steps?: FlowStep[];
  runs?: ChartRun[];
  example?: ChartExample;
  caveat?: string;
  action?: ActionLink;
  /** Renders the section's anchors, a router link for instance; a plain `<a>` when absent. */
  linkComponent?: SkLinkComponent;
  className?: string;
  style?: CSSProperties;
}

const STEP_TONES = ['primary', 'secondary', 'accent'] as const;

const STOPS: Record<ChartRun['stop'], string> = {
  done: 'sk-mark sk-mark--ok sk-run-chart__mark',
  flag: 'sk-flag sk-run-chart__flag',
  question: 'sk-mark sk-mark--you sk-run-chart__mark',
};

/**
 * One pipeline and the ways to run it: the steps in a row on a card, and
 * under them one line per run, its dots under the steps it reaches and its
 * stop at the end of the line. Each run is named on the left from `lg`, above
 * its line below. An example and an offer close the section.
 */
export function RunChart({
  id = 'runs',
  eyebrow,
  title,
  intro,
  conductor,
  say,
  steps = [],
  runs = [],
  example,
  caveat,
  action,
  linkComponent: Link = PlainLink,
  className,
  style,
}: RunChartProps) {
  const merged = ['sk-run-chart', className].filter(Boolean).join(' ');
  const columns = {
    '--sk-run-steps': Math.max(steps.length, 1),
  } as CSSProperties;

  return (
    <section id={id} className={merged} style={style}>
      <div className="sk-run-chart__head">
        {eyebrow ? <p className="sk-run-chart__eyebrow">{eyebrow}</p> : null}
        {title ? <h2 className="sk-run-chart__title">{title}</h2> : null}
        {intro ? <p className="sk-run-chart__intro">{intro}</p> : null}
      </div>
      <div className="sk-run-chart__board">
        <div className="sk-box sk-run-chart__card" style={columns}>
          <div className="sk-run-chart__lead">
            {conductor ? (
              <span className="sk-sticker sk-sticker--primary sk-sticker--chip">
                {conductor}
              </span>
            ) : null}
            {say ? <p className="sk-run-chart__say">{say}</p> : null}
          </div>
          <div className="sk-run-chart__steps">
            {steps.map((step, i) => (
              <Fragment key={step.n}>
                <div className="sk-run-chart__step">
                  <span
                    className={`sk-step sk-step--${STEP_TONES[i % STEP_TONES.length]} sk-run-chart__disk`}
                    aria-hidden="true"
                  >
                    {step.n}
                  </span>
                  <span className="sk-run-chart__agent">{step.label}</span>
                  <span className="sk-run-chart__sub">{step.sub}</span>
                </div>
                {i < steps.length - 1 ? (
                  <span
                    className="sk-flow-arrow sk-run-chart__arrow"
                    aria-hidden="true"
                  />
                ) : null}
              </Fragment>
            ))}
          </div>
          {runs.map((run, r) => (
            <Fragment key={r}>
              <p className="sk-run-chart__label">
                {run.name ? (
                  <strong className="sk-run-chart__name">{run.name}</strong>
                ) : null}{' '}
                {renderRuns(run.say)}
              </p>
              <div
                className="sk-run-chart__run"
                role="img"
                aria-label={run.label || undefined}
              >
                <span
                  className="sk-run-chart__line"
                  style={{ gridColumnEnd: 2 * run.reach + 1 }}
                >
                  <span className={STOPS[run.stop]} />
                  {run.sign ? (
                    <span className="sk-sticker sk-sticker--secondary sk-sticker--chip sk-run-chart__sign">
                      {run.sign}
                    </span>
                  ) : null}
                </span>
                {steps.map((step, i) => (
                  <span
                    key={step.n}
                    className={
                      i < run.reach
                        ? 'sk-run-chart__dot sk-run-chart__dot--run'
                        : 'sk-run-chart__dot'
                    }
                    style={{ gridColumnStart: 2 * i + 1 }}
                    aria-hidden="true"
                  >
                    {step.n}
                  </span>
                ))}
              </div>
            </Fragment>
          ))}
        </div>
      </div>
      {example ? (
        <figure className="sk-run-chart__example">
          <figcaption className="sk-run-chart__example-title">
            {example.lead}
            {example.struck ? (
              <>
                {' '}
                <s className="sk-strike">{example.struck}</s>
              </>
            ) : null}
            {example.rest ? ` ${example.rest}` : null}
          </figcaption>
          <ol className="sk-console">
            {example.lines.map((line, i) => (
              <li key={i} className="sk-console-line">
                <code className="sk-console-cmd">
                  <strong className="sk-console-agent">{line.agent}</strong>
                  {line.command.length > 0 ? ' ' : null}
                  {typeof line.command === 'string'
                    ? line.command
                    : renderRuns(line.command)}
                </code>
                <span className="sk-console-note">{line.note}</span>
              </li>
            ))}
          </ol>
        </figure>
      ) : null}
      {caveat || action ? (
        <div className="sk-run-chart__offer">
          {caveat ? (
            <p className="sk-callout sk-run-chart__caveat">{caveat}</p>
          ) : null}
          {action ? (
            <SkButton
              icon={action.icon}
              href={action.href}
              linkComponent={Link}
            >
              {action.label}
            </SkButton>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
