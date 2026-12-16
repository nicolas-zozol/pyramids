import type {
  FlowExampleLine,
  PmfLine,
  TextRun,
} from '@robusta/pyramids-design-system';
import { Fragment } from 'react';
import type { HeroRun } from '../seopyramids.config.ts';

const TONES = ['primary', 'secondary', 'accent'] as const;

/** The tone of the disk of step `n`: purple, gold, blue, then again. */
export function stepTone(n: number): (typeof TONES)[number] {
  return TONES[(n - 1) % TONES.length];
}

/** The drawing of each side of the `i`-th box of a row whose boxes stand alone in their own parents, where the turn of `sketch.css` gives them all the same outline. */
export function edgesOfRank(i: number): string {
  const drawing = (i % 4) + 1;
  return ['t', 'r', 'b', 'l']
    .map((side) => `sk-edge-${side}-${drawing}`)
    .join(' ');
}

/** The runs of one sentence: plain text, `<strong>`, `<code>`, or a word under the yellow highlighter. */
export function Runs({ runs }: { runs: TextRun[] }) {
  return runs.map((run, i) => (
    <Fragment key={i}>
      {typeof run === 'string' ? (
        run
      ) : 'strong' in run ? (
        <strong>{run.strong}</strong>
      ) : 'code' in run ? (
        <code>{run.code}</code>
      ) : (
        <strong className="highlight-yellow">{run.mark}</strong>
      )}
    </Fragment>
  ));
}

/** The runs of a paragraph of the hero: plain text, or words in `<b>`. */
export function HeroRuns({ runs }: { runs: HeroRun[] }) {
  return runs.map((run, i) => (
    <Fragment key={i}>
      {typeof run === 'string' ? run : <b>{run.b}</b>}
    </Fragment>
  ));
}

/** A numbered disk in the tone of its step. */
export function StepDisk({ n }: { n: number }) {
  return <span className={`sk-step sk-step--${stepTone(n)}`}>{n}</span>;
}

/** The name of an agent over what it does, in a row of steps. */
export function FlowText({ label, sub }: { label: string; sub: string }) {
  return (
    <span className="rb-flow-text">
      <strong className="rb-agent">{label}</strong>
      <span className="rb-note">{sub}</span>
    </span>
  );
}

/** A console: one line per command, the agent in gold, then the rest of the command and its note. */
export function ConsoleLines({
  lines,
}: {
  lines: (FlowExampleLine | PmfLine)[];
}) {
  return (
    <ol className="sk-console">
      {lines.map((line, i) => (
        <li key={i} className="sk-console-line">
          <code className="sk-console-cmd">
            <strong className="sk-console-agent">{line.agent}</strong>
            {line.command !== undefined && line.command.length > 0 && (
              <>
                {' '}
                {typeof line.command === 'string' ? (
                  line.command
                ) : (
                  <Runs runs={line.command} />
                )}
              </>
            )}
          </code>
          <span className="sk-console-note">
            {typeof line.note === 'string' ? (
              line.note
            ) : (
              <Runs runs={line.note} />
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}
