import { workingHardMascotSrc } from '../design-system/assets.ts';
import type { RbCompoundCopy } from '../seopyramids.config.ts';
import { InstallConsole } from './InstallConsole.tsx';
import { ConsoleLines, FlowText, HeroRuns, Runs, StepDisk } from './runs.tsx';

interface RbcTopProps {
  copy: RbCompoundCopy;
}

/** The canvas board RbcTop: the hero and its cascade of documents, the six agents, then their open questions. */
export function RbcTop({ copy }: RbcTopProps) {
  const { code, hero, agents, openQuestions } = copy;
  const [epicman, storyman, bsman, designman, tddman, docman] = agents.steps;
  const [epic, stories, brainstorm, design, docs] = hero.documents;

  return (
    <div className="rb-sec">
      <div className="rb-wrap">
        <div className="rb-hero">
          <div>
            <p className="rb-kicker">
              <span className="sk-arrow-right" aria-hidden="true" />
              {hero.kicker}
            </p>
            <h1 className="rb-hero-title">{hero.title}</h1>
            <div className="rb-hero-body">
              {hero.body.map((runs, i) => (
                <p key={i}>
                  <HeroRuns runs={runs} />
                </p>
              ))}
            </div>
            <InstallConsole install={hero.install} />
            <div className="rb-actions">
              <a className="sk-btn" href={code.href}>
                {hero.codeLabel}
              </a>
            </div>
            <p className="rb-hero-note">{hero.license}</p>
          </div>

          <ol className="rb-cascade" aria-label={hero.cascadeLabel}>
            <Sheet n={1} name={epic} who={epicman.label} />
            <Sheet n={2} name={stories} who={storyman.label} />
            <Sheet n={3} name={brainstorm} who={bsman.label} />
            <Sheet n={4} name={design} who={designman.label} />
            <li className="rb-cascade-gate">
              <span className="sk-sticker sk-sticker--secondary sk-sticker--chip">
                {hero.gate.label}
              </span>
              <span>{hero.gate.say}</span>
            </li>
            <li className="rb-cascade-code">
              <ol className="sk-console sk-console--compact">
                <li className="sk-console-line">
                  <code className="sk-console-cmd">{hero.codeCommand}</code>
                  <strong className="sk-console-agent">{tddman.label}</strong>
                </li>
              </ol>
            </li>
            <Sheet n={6} name={docs} who={docman.label} />
          </ol>
        </div>
      </div>

      <hr className="rb-rule" />

      <section className="rb-wrap">
        <p className="rb-eyebrow">{agents.eyebrow}</p>
        <h2 className="rb-title">{agents.title}</h2>
        <p className="rb-lede">{agents.intro}</p>

        <div className="sk-flow rb-flow rb-flow--mascot rb-flow--forks">
          <div className="sk-flow-item">
            <StepDisk n={epicman.n} />
            <FlowText {...epicman} />
          </div>
          <span className="sk-flow-arrow" aria-hidden="true" />
          <div className="sk-flow-item rb-flow-forked">
            <StepDisk n={storyman.n} />
            <FlowText {...storyman} />
            <span className="rb-fork-link">
              <span className="rb-fork-pair" aria-hidden="true">
                <span className="sk-varrow" />
                <span className="sk-varrow sk-varrow--up" />
              </span>
              <span className="sk-callout sk-callout--yellow sk-callout--label">
                <span className="sk-file" aria-hidden="true" />
                <span className="rb-sr">{agents.exchange.lead}</span>
                {agents.exchange.label}
              </span>
            </span>
            <span className="rb-fork-step">
              <StepDisk n={bsman.n} />
              <FlowText {...bsman} />
            </span>
          </div>
          <span className="sk-flow-arrow" aria-hidden="true" />
          <div className="sk-flow-item">
            <StepDisk n={designman.n} />
            <FlowText {...designman} />
          </div>
          <span className="sk-flow-arrow rb-gate">
            <span className="sk-file" aria-hidden="true" />
            <span className="rb-gate-label">
              {agents.handoff.label}
              <span className="rb-sr">{agents.handoff.rest}</span>
            </span>
          </span>
          <div className="sk-flow-item">
            <img
              className="rb-flow-mascot"
              src={workingHardMascotSrc}
              width="720"
              height="720"
              loading="lazy"
              decoding="async"
              alt={agents.mascotAlt}
            />
            <FlowText {...tddman} />
          </div>
          <span className="sk-flow-arrow" aria-hidden="true" />
          <div className="sk-flow-item rb-flow-outs">
            <StepDisk n={docman.n} />
            <FlowText {...docman} />
            <span className="sk-callout sk-callout--yellow sk-callout--label rb-flow-out">
              <span className="sk-file" aria-hidden="true" />
              {agents.out[0]}
              <br />
              {agents.out[1]}
            </span>
          </div>
          <p className="sk-callout rb-flow-say">
            <Runs runs={agents.say} />
          </p>
        </div>

        <div className="rb-narrow">
          <p className="rb-example-lead">{agents.example.title}</p>
          <ConsoleLines lines={agents.example.lines} />
        </div>

        <div className="rb-offer">
          <p className="sk-callout">
            {agents.caveat} {agents.codeLead}{' '}
            <a href={code.href}>{code.label}</a>
          </p>
        </div>
      </section>

      <hr className="rb-rule" />

      <section className="rb-wrap">
        <p className="rb-eyebrow">{openQuestions.eyebrow}</p>
        <h2 className="rb-title">{openQuestions.title}</h2>
        <p className="rb-lede">{openQuestions.intro}</p>

        <p className="rb-between">{openQuestions.between}</p>

        <div className="rb-pair">
          {openQuestions.entries.map((entry, i) => (
            <div key={entry.key} className="rb-pair-item">
              <p className="rb-pair-tag">
                <span
                  className={`sk-sticker sk-sticker--${i === 0 ? 'primary' : 'secondary'} sk-sticker--chip`}
                >
                  {entry.tag}
                </span>
                <span>
                  <strong>{entry.name}</strong> {entry.say}
                </span>
              </p>
              <article className="sk-box sk-sticker rb-oq">
                <h3 className="rb-oq-q">
                  <code className="rb-oq-key">{entry.key}</code>{' '}
                  {entry.question}
                </h3>
                <dl className="rb-oq-fields">
                  <dt>{openQuestions.labels.proposition}</dt>
                  <dd>{entry.proposition}</dd>
                  <dt>{openQuestions.labels.rationale}</dt>
                  <dd>{entry.rationale}</dd>
                  <dt>{openQuestions.labels.rloq}</dt>
                  <dd>{String(entry.rloq)}</dd>
                  <dt>{openQuestions.labels.resolution}</dt>
                  <dd>
                    <span className="highlight-yellow">
                      <strong>{entry.resolution}</strong>
                    </span>
                  </dd>
                </dl>
              </article>
            </div>
          ))}
        </div>

        <p className="rb-aside">{openQuestions.legend}</p>

        <div className="rb-stop">
          <p className="rb-pair-tag">
            <span className="sk-mark sk-mark--you" aria-hidden="true" />
            <span className="sk-sticker sk-sticker--secondary sk-sticker--chip">
              {openQuestions.stop.sign}
            </span>
            <span>
              <strong>{openQuestions.stop.name}</strong>{' '}
              <Runs runs={openQuestions.stop.say} />
            </span>
          </p>
        </div>
      </section>
    </div>
  );
}

/** One document of the cascade: its step's disk, its name, the agent that writes it. */
function Sheet({ n, name, who }: { n: number; name: string; who: string }) {
  return (
    <li className="sk-box rb-sheet">
      <StepDisk n={n} />
      <span className="rb-sheet-name">{name}</span>
      <span className="rb-sheet-who">{who}</span>
    </li>
  );
}
