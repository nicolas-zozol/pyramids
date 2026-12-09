import type { TextRun } from '@robusta/pyramids-design-system';
import type { PlansCopy, PriceCopy } from '../seopyramids.config.ts';
import { Runs } from './runs.tsx';

interface RbcEndProps {
  plans: PlansCopy;
  price: PriceCopy;
  /** The repository of RB Compound, the action of the first plan. */
  codeHref: string;
}

/**
 * The canvas board RbcEnd, its footer apart: the two ways to use RB Compound, then the price.
 * The tag carries no buy button and no VAT line until the Stripe payment link and the VAT decision exist.
 */
export function RbcEnd({ plans, price, codeHref }: RbcEndProps) {
  const { byAgent, withBoss } = plans;

  return (
    <div className="rb-sec rb-sec--ruled">
      <section className="rb-wrap">
        <p className="rb-eyebrow">{plans.eyebrow}</p>
        <h2 className="rb-title">{plans.title}</h2>

        <div className="rb-plans">
          <article className="sk-box sk-sticker rb-plan">
            <h3 className="rb-plan-name">{byAgent.name}</h3>
            <p className="rb-plan-price">{byAgent.price}</p>
            <Ticks ticks={byAgent.ticks.map((tick) => [tick])} />
            <p className="rb-plan-note">{byAgent.note}</p>
            <a className="sk-btn" href={codeHref}>
              {byAgent.codeLabel}
            </a>
          </article>

          <article className="sk-box sk-sticker sk-sticker--yellow rb-plan">
            <h3 className="rb-plan-name">{withBoss.name}</h3>
            <p className="rb-plan-price">{withBoss.price}</p>
            <Ticks ticks={withBoss.ticks.map((tick) => [tick])} />
          </article>
        </div>
      </section>

      <hr className="rb-rule" />

      <section className="rb-wrap">
        <p className="rb-eyebrow">{price.eyebrow}</p>
        <h2 className="rb-title">{price.title}</h2>

        <div className="rb-price">
          <div className="rb-price-try">
            <Ticks ticks={price.ticks} />
          </div>

          <div className="rb-price-buy">
            <div className="sk-box sk-sticker rb-price-tag">
              <p className="rb-price-name">{price.tag.name}</p>
              <p className="rb-price-amount">
                {price.tag.amount}
                <span className="sk-sticker sk-sticker--secondary sk-sticker--chip">
                  {price.tag.chip}
                </span>
              </p>
              <p className="rb-price-note">{price.tag.note}</p>
              <p className="rb-price-fine">{price.tag.fine}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/** A list of ticked lines, each one a sentence of runs. */
function Ticks({ ticks }: { ticks: TextRun[][] }) {
  return (
    <ul className="rb-ticks">
      {ticks.map((runs, i) => (
        <li key={i}>
          <span className="sk-check" aria-hidden="true" />
          <span>
            <Runs runs={runs} />
          </span>
        </li>
      ))}
    </ul>
  );
}
