import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { SkCallout } from '../primitives/SkCallout.tsx';
import { renderRuns, type TextRun } from './text-runs.tsx';

export interface FlowStep {
  /** Step number badge. */
  n: number;
  label: string;
  /** Caption beneath the label. */
  sub: string;
  /** Hangs under the step before it instead of following it in the row: the two pass a document back and forth. */
  side?: boolean;
  /** On a side step: the document the two pass back and forth, on a yellow callout between them. */
  exchange?: string;
  /** The document this step hands to the next one, named under the arrow between them. */
  handoff?: string;
  /** What the step leaves behind, on a yellow callout under it. */
  out?: string;
  /** A drawing in the place of the number disk: the one pattern interrupt of the row. */
  mascot?: { src: string; alt: string };
}

/** One command of an example run: the agent, what it is told, what it does. */
export interface FlowExampleLine {
  agent: string;
  /** The rest of the command, after the agent's name; a `strong` run is set in gold. Empty: the agent alone. */
  command: string | TextRun[];
  /** What the agent does with it. */
  note: string;
}

/** A link closing the caveat on its own line: `lead`, then `label` linking to `href` in a new tab. */
export interface FlowLink {
  lead: string;
  label: string;
  href: string;
}

/** A run of the steps on a real case, under them. */
export interface FlowExample {
  title?: ReactNode;
  lines: FlowExampleLine[];
}

export interface FlowDiagramProps {
  /** The section's id, `approach` when absent; two diagrams on one page need two. */
  id?: string;
  eyebrow?: string;
  /**
   * Section title. Pass a `ReactNode` to inline highlight spans (e.g.
   * `<span className="highlight-pink">five steps.</span>`).
   */
  title?: ReactNode;
  /** Paragraph between the title and the steps. */
  intro?: ReactNode;
  steps?: FlowStep[];
  /** The name of the agent running every step: a frame around the row, labelled with it. Absent, no frame. */
  conductor?: string;
  /** Optional run of the steps on a real case, a card of commands under them. */
  example?: FlowExample;
  /** Optional callout shown bottom-right with the thinking-tux mascot. */
  caveat?: ReactNode;
  /** Optional link on a line of its own under the caveat, opened in a new tab. */
  caveatLink?: FlowLink;
  /** A word about the whole row, on a tilted callout under it; a `mark` run takes the highlighter. */
  say?: TextRun[];
  /** Path/URL for the thinking-mascot SVG. Empty hides the mascot. */
  mascotSrc?: string;
  className?: string;
  style?: CSSProperties;
}

const STEP_TONES = ['primary', 'secondary', 'accent'] as const;

/**
 * "How an engagement runs" flow diagram on dotted-grid paper. Each step is a
 * numbered disk on the ink stamp, purple, gold and blue in turn, then its
 * label and sub; bold marker arrows join the steps. An optional example
 * runs them on a real case under the row, in a console: one command and its
 * note per line. A conductor frames the whole row under its name.
 *
 * The connecting arrows read left-to-right, which is only true once the steps
 * fit on one row: below `lg` they wrap and `sketch.css` hides the arrows, an
 * arrow at the end of a wrapped line pointing at nothing.
 */
export function FlowDiagram({
  id = 'approach',
  eyebrow,
  title,
  intro,
  steps = [],
  conductor,
  example,
  caveat,
  caveatLink,
  say,
  mascotSrc = '',
  className,
  style,
}: FlowDiagramProps) {
  const merged = ['sk-flow-diagram', className].filter(Boolean).join(' ');
  const tone = (step: FlowStep) =>
    `sk-step sk-step--${STEP_TONES[steps.indexOf(step) % STEP_TONES.length]}`;
  // a side step leaves the row: it hangs under the step before it
  const row = steps.filter((step, i) => !(step.side && i > 0));
  const sideOf = (step: FlowStep) => {
    const next = steps[steps.indexOf(step) + 1];
    return next?.side ? next : undefined;
  };
  const rowClass = [
    'sk-flow',
    'sk-flow-diagram__steps',
    steps.some((step) => step.mascot) ? 'sk-flow-diagram__steps--mascot' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const stepsRow = (
    <div className={rowClass}>
      {row.map((s, i) => {
        const side = sideOf(s);
        return (
          <Fragment key={s.n}>
            <div className="sk-flow-item sk-flow-diagram__step">
              {s.mascot ? (
                <img
                  className="sk-flow-diagram__step-mascot"
                  src={s.mascot.src}
                  alt={s.mascot.alt}
                />
              ) : (
                <span className={tone(s)}>{s.n}</span>
              )}
              <div className="sk-flow-diagram__label">{s.label}</div>
              <div className="sk-flow-diagram__sub">{s.sub}</div>
              {side ? (
                <>
                  <span className="sk-flow-diagram__fork">
                    <span className="sk-flow-diagram__pair" aria-hidden="true">
                      <span className="sk-varrow" />
                      <span className="sk-varrow sk-varrow--up" />
                    </span>
                    {side.exchange ? (
                      <span className="sk-callout sk-callout--yellow sk-callout--label sk-flow-diagram__exchange">
                        <span className="sk-file" aria-hidden="true" />
                        {side.exchange}
                      </span>
                    ) : null}
                  </span>
                  <span className={tone(side)}>{side.n}</span>
                  <div className="sk-flow-diagram__label">{side.label}</div>
                  <div className="sk-flow-diagram__sub">{side.sub}</div>
                </>
              ) : null}
              {s.out ? (
                <p className="sk-callout sk-callout--yellow sk-callout--label sk-flow-diagram__out">
                  <span className="sk-file" aria-hidden="true" />
                  {s.out}
                </p>
              ) : null}
            </div>
            {i < row.length - 1 && !(side ?? s).handoff ? (
              <span className="sk-flow-arrow sk-flow-diagram__arrow" />
            ) : null}
            {i < row.length - 1 && (side ?? s).handoff ? (
              <span className="sk-flow-diagram__passage">
                <span className="sk-flow-arrow sk-flow-diagram__arrow" />
                <span className="sk-flow-diagram__handoff">
                  <span className="sk-file" aria-hidden="true" />
                  {(side ?? s).handoff}
                </span>
              </span>
            ) : null}
          </Fragment>
        );
      })}
    </div>
  );

  return (
    <section id={id} className={merged} style={style}>
      <div className="sk-flow-diagram__head">
        {eyebrow ? (
          <div className="sk-flow-diagram__eyebrow">{eyebrow}</div>
        ) : null}
        {title ? <h2 className="sk-flow-diagram__title">{title}</h2> : null}
        {intro ? <p className="sk-flow-diagram__intro">{intro}</p> : null}
      </div>
      {conductor ? (
        <div className="sk-flow-diagram__conductor">
          <span className="sk-flow-diagram__conductor-label">{conductor}</span>
          {stepsRow}
        </div>
      ) : (
        stepsRow
      )}
      {say && say.length > 0 ? (
        <p className="sk-callout sk-flow-diagram__say">{renderRuns(say)}</p>
      ) : null}
      {example ? (
        <figure className="sk-flow-diagram__example">
          {example.title ? (
            <figcaption className="sk-flow-diagram__example-title">
              {example.title}
            </figcaption>
          ) : null}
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
      {caveat ? (
        <div className="sk-flow-diagram__caveat">
          {mascotSrc ? (
            <img className="sk-flow-diagram__mascot" src={mascotSrc} alt="" />
          ) : null}
          <SkCallout className="sk-flow-diagram__bubble">
            <div className="sk-flow-diagram__caveat-text">
              {caveat}
              {caveatLink ? (
                <>
                  <br />
                  {caveatLink.lead}{' '}
                  <a
                    className="sk-flow-diagram__caveat-link"
                    href={caveatLink.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {caveatLink.label}
                  </a>
                </>
              ) : null}
            </div>
          </SkCallout>
        </div>
      ) : null}
    </section>
  );
}
