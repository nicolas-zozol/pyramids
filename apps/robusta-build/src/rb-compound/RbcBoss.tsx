import type { ChartRun } from '@robusta/pyramids-design-system';
import type { BossCopy } from '../seopyramids.config.ts';
import { ConsoleLines, FlowText, Runs, StepDisk } from './runs.tsx';

interface RbcBossProps {
  boss: BossCopy;
  /** The repository of RB Compound, the action of the offer. */
  codeHref: string;
}

/** The canvas board BossD: boss runs the six agents, its three ways to run them on a chart, the example epic in two commands, and the offer. */
export function RbcBoss({ boss, codeHref }: RbcBossProps) {
  return (
    <section className="rb-sec">
      <div className="rb-wrap">
        <p className="rb-eyebrow">{boss.eyebrow}</p>
        <h2 className="rb-title">{boss.title}</h2>
        <p className="rb-lede">{boss.intro}</p>

        <div className="rb-board paper-grid">
          <div className="sk-box rb-chart">
            <div className="rb-chart-head">
              <span className="sk-sticker sk-sticker--primary sk-sticker--chip">
                {boss.conductor}
              </span>
              <p className="rb-chart-say">{boss.say}</p>
            </div>
            <div className="sk-flow rb-flow rb-chart-steps">
              {boss.steps.map((step, i) => (
                <FlowStepItem key={step.n} first={i === 0} {...step} />
              ))}
            </div>

            {boss.runs.map((run) => (
              <Run key={run.reach} run={run} steps={boss.steps.length} />
            ))}
          </div>
        </div>

        <div className="rb-solo">
          <p className="rb-versus-lead">
            {boss.example.lead}{' '}
            {boss.example.struck !== undefined && (
              <s className="sk-strike">{boss.example.struck}</s>
            )}{' '}
            {boss.example.rest}
          </p>
          <ConsoleLines lines={boss.example.lines} />
        </div>

        <div className="rb-offer">
          <p className="sk-callout">{boss.caveat}</p>
          <a className="sk-btn" href={codeHref}>
            {boss.actionLabel}
          </a>
        </div>
      </div>
    </section>
  );
}

/** One step of the chart's row, after the arrow that leads to it. */
function FlowStepItem({
  first,
  n,
  label,
  sub,
}: {
  first: boolean;
  n: number;
  label: string;
  sub: string;
}) {
  return (
    <>
      {!first && <span className="sk-flow-arrow" aria-hidden="true" />}
      <div className="sk-flow-item">
        <StepDisk n={n} />
        <FlowText label={label} sub={sub} />
      </div>
    </>
  );
}

/** One way to run boss: its name and what it does, then the steps it runs and the sign it stops on. */
function Run({ run, steps }: { run: ChartRun; steps: number }) {
  return (
    <>
      <p className="rb-run-label">
        <strong>{run.name}</strong> <Runs runs={run.say} />
      </p>
      <div
        className={`rb-run rb-run--${run.reach}`}
        role="img"
        aria-label={run.label}
      >
        <span className="rb-run-line">
          {run.stop === 'done' && <span className="sk-mark sk-mark--ok" />}
          {run.stop === 'flag' && <span className="sk-flag" />}
          {run.stop === 'question' && (
            <>
              <span className="sk-mark sk-mark--you" />
              {run.sign !== undefined && (
                <span className="sk-sticker sk-sticker--secondary sk-sticker--chip rb-run-sign">
                  {run.sign}
                </span>
              )}
            </>
          )}
        </span>
        {Array.from({ length: steps }, (_, i) => (
          <span
            key={i}
            className={i < run.reach ? 'rb-run-dot is-run' : 'rb-run-dot'}
          >
            {i + 1}
          </span>
        ))}
      </div>
    </>
  );
}
