import { pmfMascotSrc, pmfMascotSrcSet } from '../design-system/assets.ts';
import type { PmfCopy } from '../seopyramids.config.ts';
import { ConsoleLines, Runs, stepTone } from './runs.tsx';

interface RbcPmfProps {
  pmf: PmfCopy;
}

/** The canvas board RbcPmf: boss at full speed, on the red band. */
export function RbcPmf({ pmf }: RbcPmfProps) {
  return (
    <section className="rb-sec rb-pmf" id="pmf" aria-labelledby="pmf-title">
      <div className="rb-wrap">
        <div className="rb-pmf-grid">
          <div className="rb-pmf-say">
            <h2 className="rb-pmf-title" id="pmf-title">
              <span className="rb-pmf-pre">{pmf.pre}</span> {pmf.title}{' '}
              <span className="sk-sticker sk-sticker--secondary rb-pmf-go">
                {pmf.go}
              </span>
            </h2>
            <p className="rb-pmf-eyebrow">{pmf.eyebrow}</p>
            <p className="rb-pmf-lede">
              <Runs runs={pmf.lede} />
            </p>
          </div>

          <img
            className="rb-pmf-tux"
            src={pmfMascotSrc}
            srcSet={pmfMascotSrcSet}
            sizes="(min-width: 1024px) 24rem, 17rem"
            width="720"
            height="720"
            loading="lazy"
            decoding="async"
            alt={pmf.mascotAlt}
          />

          <div className="rb-pmf-how">
            <ConsoleLines lines={pmf.lines} />
            <ul className="rb-pmf-facts">
              {pmf.facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </div>

          <div className="rb-pmf-run">
            <div className="rb-pmf-lane">
              <span className="sk-frame-tab">{pmf.lane.tab}</span>
              <ol className="rb-pmf-steps" aria-label={pmf.lane.label}>
                {pmf.lane.steps.map((step) =>
                  step.kept ? (
                    <li
                      key={step.n}
                      className="sk-box sk-edge-md rb-sheet rb-pmf-kept"
                    >
                      <span className={`sk-step sk-step--${stepTone(step.n)}`}>
                        {step.n}
                      </span>
                      <strong className="rb-sheet-name">{step.name}</strong>
                      <span className="rb-sheet-who">{step.who}</span>
                    </li>
                  ) : (
                    <li key={step.n} className="rb-pmf-cut">
                      <span className="rb-pmf-dot">
                        <span className="rb-run-dot" aria-hidden="true">
                          {step.n}
                        </span>
                      </span>
                      <s className="sk-strike">
                        <span className="rb-sr">{pmf.lane.skipped}</span>
                        {step.name}
                      </s>
                    </li>
                  ),
                )}
              </ol>
              <p className="sk-sticker sk-sticker--secondary rb-pmf-again">
                {pmf.lane.again}
              </p>
            </div>
          </div>
        </div>

        <p className="rb-pmf-credit">
          {pmf.credit.lead}{' '}
          <a className="rb-go" href={pmf.credit.href} rel="noopener">
            {pmf.credit.label}
          </a>
        </p>
      </div>
    </section>
  );
}
