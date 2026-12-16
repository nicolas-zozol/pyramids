import type { CSSProperties } from 'react';
import { renderRuns, type TextRun } from './text-runs.tsx';

/** One command of the band's console: the agent, the rest of the command when there is one, and its note. */
export interface PmfLine {
  agent: string;
  command?: string;
  note: TextRun[];
}

/** One step of the lane: run on a paper sheet, or skipped and struck through. */
export interface PmfStep {
  n: number;
  name: string;
  /** What a step that runs does, on the right of its sheet. */
  who?: string;
  kept: boolean;
}

/** The lane: the steps in their order, and its edge the way back to the next round. */
export interface PmfLane {
  /** Its name, on a tab across the top edge. */
  tab: string;
  /** The accessible name of its list of steps. */
  label: string;
  steps: PmfStep[];
  /** What a reader who cannot see the pen line is told before a skipped step. */
  skipped: string;
  /** The way back, on a gold sticker on the bottom edge. */
  again: string;
}

export interface PmfBandProps {
  /** The section's id, `pmf` when absent. */
  id?: string;
  /** The small lead-in above the title. */
  pre?: string;
  title?: string;
  /** The answer under the title, on a gold sticker. */
  go?: string;
  eyebrow?: string;
  lede?: TextRun[];
  mascotSrc?: string;
  mascotAlt?: string;
  lines?: PmfLine[];
  /** The guard rails, one line each. */
  facts?: string[];
  lane?: PmfLane;
  /** The last line: `lead`, then `label` linking to `href` in a new tab. */
  credit?: { lead: string; label: string; href: string };
  className?: string;
  style?: CSSProperties;
}

const STEP_TONES = ['primary', 'secondary', 'accent'] as const;

/**
 * The one band that leaves the paper on purpose: a dirty red between two
 * strips of hazard tape. The pitch and its mascot, then the commands, the
 * guard rails and the lane of the steps that run. Paper text only on the red.
 * One column below `lg`, the mascot first.
 */
export function PmfBand({
  id = 'pmf',
  pre,
  title,
  go,
  eyebrow,
  lede = [],
  mascotSrc,
  mascotAlt = '',
  lines = [],
  facts = [],
  lane,
  credit,
  className,
  style,
}: PmfBandProps) {
  const merged = ['sk-pmf-band', className].filter(Boolean).join(' ');
  let kept = 0;

  return (
    <section id={id} className={merged} style={style}>
      <span className="sk-pmf-band__tape" aria-hidden="true" />
      <div className="sk-pmf-band__grid">
        <div className="sk-pmf-band__say">
          {pre || title || go ? (
            <h2 className="sk-pmf-band__title">
              {pre ? <span className="sk-pmf-band__pre">{pre}</span> : null}
              {title}
              {go ? (
                <span className="sk-sticker sk-sticker--secondary sk-pmf-band__go">
                  {go}
                </span>
              ) : null}
            </h2>
          ) : null}
          {eyebrow ? <p className="sk-pmf-band__eyebrow">{eyebrow}</p> : null}
          {lede.length > 0 ? (
            <p className="sk-pmf-band__lede">{renderRuns(lede)}</p>
          ) : null}
        </div>
        {mascotSrc ? (
          <img
            className="sk-pmf-band__mascot"
            src={mascotSrc}
            alt={mascotAlt}
          />
        ) : null}
        <div className="sk-pmf-band__how">
          {lines.length > 0 ? (
            <ol className="sk-console sk-console--ink">
              {lines.map((line, i) => (
                <li key={i} className="sk-console-line">
                  <code className="sk-console-cmd">
                    <strong className="sk-console-agent">{line.agent}</strong>
                    {line.command ? ` ${line.command}` : null}
                  </code>
                  <span className="sk-console-note">
                    {renderRuns(line.note)}
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
          {facts.length > 0 ? (
            <ul className="sk-pmf-band__facts">
              {facts.map((fact, i) => (
                <li key={i} className="sk-pmf-band__fact">
                  {fact}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {lane ? (
          <div className="sk-pmf-band__run">
            <div className="sk-pmf-band__lane">
              <span className="sk-pmf-band__back-up" aria-hidden="true" />
              <span className="sk-pmf-band__back-left" aria-hidden="true" />
              {lane.tab ? (
                <span className="sk-pmf-band__tab">{lane.tab}</span>
              ) : null}
              <ol
                className="sk-pmf-band__steps"
                aria-label={lane.label || undefined}
              >
                {lane.steps.map((step) => {
                  if (!step.kept)
                    return (
                      <li key={step.n} className="sk-pmf-band__cut">
                        <span className="sk-pmf-band__dot" aria-hidden="true">
                          {step.n}
                        </span>
                        <s className="sk-strike sk-strike--light">
                          {lane.skipped ? (
                            <span className="sk-sr">{lane.skipped}</span>
                          ) : null}
                          {step.name}
                        </s>
                      </li>
                    );
                  kept += 1;
                  return (
                    <li key={step.n} className="sk-box sk-pmf-band__kept">
                      <span
                        className={`sk-step sk-step--${STEP_TONES[(kept - 1) % STEP_TONES.length]} sk-pmf-band__disk`}
                        aria-hidden="true"
                      >
                        {step.n}
                      </span>
                      <strong className="sk-pmf-band__name">{step.name}</strong>
                      {step.who ? (
                        <span className="sk-pmf-band__who">{step.who}</span>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
              {lane.again ? (
                <p className="sk-sticker sk-sticker--secondary sk-pmf-band__again">
                  {lane.again}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
      {credit ? (
        <p className="sk-pmf-band__credit">
          {credit.lead}{' '}
          <a
            className="sk-pmf-band__link"
            href={credit.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {credit.label}
          </a>
        </p>
      ) : null}
      <span className="sk-pmf-band__tape" aria-hidden="true" />
    </section>
  );
}
