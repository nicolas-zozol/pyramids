import { Fragment } from 'react';
import { SiteLink } from '../components/SiteLink.tsx';
import {
  rooftopShotSrcs,
  stonksBillboardSrc,
  testimonialMascotSrc,
  workingHardMascotSrc,
} from '../design-system/assets.ts';
import type { MiniFlowCopy, MiniStepCopy } from '../seopyramids.config.ts';
import { getPageCopy } from '../seopyramids.config.ts';
import { runs } from './runs.tsx';

export interface HomeTopProps {
  locale: string;
  /** The id of the Rooftop door. */
  rooftopId: string;
  /** The Rooftop door on the landing of the Locale, where the roof leads. */
  rooftopHref: string;
  /** The page of RB Compound in the Locale. */
  rbCompoundHref: string;
  /** The fragment of the popup that joins the waiting list of Rooftop. */
  waitingListHref: string;
}

/** The canvas board HomeTop without its header: the hero, its building, then the two doors. */
export function HomeTop({
  locale,
  rooftopId,
  rooftopHref,
  rbCompoundHref,
  waitingListHref,
}: HomeTopProps) {
  const { hero, products } = getPageCopy(locale).landing;
  const { roof, floor, ground } = hero;
  const { rbCompound, rooftop } = products;

  return (
    <div className="rb-wrap">
      <div className="rb-hero">
        <div>
          <h1 className="rb-hero-title">{hero.title}</h1>
          <p className="rb-eyebrow">{hero.eyebrow}</p>
          <div className="rb-hero-body">
            {hero.body.map((paragraph, i) => (
              <p key={i}>{runs(paragraph)}</p>
            ))}
          </div>
          <figure className="sk-testimonial">
            <blockquote className="sk-testimonial-quote">
              <p>{hero.testimonial}</p>
            </blockquote>
            <img
              className="sk-testimonial-niktux"
              src={testimonialMascotSrc}
              alt=""
            />
          </figure>
        </div>

        <div className="rb-building">
          <div className="rb-roofline rb-roofline--board">
            <div className="rb-billboard">
              <img
                src={stonksBillboardSrc}
                width={1448}
                height={1086}
                alt={hero.billboardAlt}
              />
            </div>
          </div>
          <SiteLink
            className="sk-box sk-sticker sk-sticker--blue rb-floor rb-floor--roof"
            href={rooftopHref}
          >
            <span className="rb-floor-top">
              <span className="rb-floor-name">
                {roof.name} <span className="sk-tag rb-soon">{roof.tag}</span>
              </span>
              <span className="rb-floor-kind">{roof.kind}</span>
            </span>
            <span className="rb-floor-say">{runs(roof.say)}</span>
          </SiteLink>
          <SiteLink
            className="sk-box sk-sticker sk-sticker--green rb-floor"
            href={rbCompoundHref}
          >
            <span className="rb-floor-top">
              <span className="rb-floor-name">
                {floor.name} <span className="sk-tag rb-out">{floor.tag}</span>
              </span>
              <span className="rb-floor-kind">{floor.kind}</span>
            </span>
            <span className="rb-floor-say">{runs(floor.say)}</span>
            <span className="rb-go">{`robusta.build${rbCompoundHref} →`}</span>
          </SiteLink>
          <div className="sk-box rb-floor rb-floor--ground">
            <span className="rb-floor-top">
              <span className="rb-floor-name">{ground.name}</span>
              <span className="rb-floor-kind">{ground.kind}</span>
            </span>
            <span className="rb-floor-say">{runs(ground.say)}</span>
          </div>
          <span className="sk-divider" aria-hidden="true" />
        </div>
      </div>

      <div className="rb-under">
        <div className="rb-head">
          <div>
            <h2 className="rb-title">{products.title}</h2>
            <p className="rb-eyebrow">{products.eyebrow}</p>
          </div>
        </div>
        <div className="rb-doors">
          <div className="sk-box sk-sticker sk-sticker--green rb-door">
            <span className="rb-door-where">{rbCompound.where}</span>
            <span className="rb-door-name">
              {rbCompound.name}{' '}
              <span className="sk-tag rb-out">{rbCompound.tag}</span>
            </span>
            <span className="rb-door-say">{runs(rbCompound.say)}</span>
            <MiniFlow flow={rbCompound.flow} />
            <span className="rb-actions">
              <SiteLink
                className="sk-btn sk-btn--primary"
                href={rbCompoundHref}
              >
                {rbCompound.actionLabel}
              </SiteLink>
            </span>
          </div>

          <div
            id={rooftopId}
            className="sk-box sk-sticker sk-sticker--blue rb-door"
          >
            <span className="rb-door-where">{rooftop.where}</span>
            <span className="rb-door-name">
              {rooftop.name}{' '}
              <span className="sk-tag rb-soon">{rooftop.tag}</span>
            </span>
            <span className="rb-door-say">
              {rooftop.say.map((line, i) => (
                <Fragment key={i}>
                  {i > 0 && <br />}
                  {runs(line)}
                </Fragment>
              ))}
            </span>
            <span className="rb-shot rb-shot--img rb-shot--whole">
              <img
                src={rooftopShotSrcs[0]}
                width={964}
                height={272}
                loading="lazy"
                decoding="async"
                alt={rooftop.shotAlt}
              />
            </span>
            <span className="rb-door-note">
              <i>{rooftop.note}</i>
            </span>
            <span className="rb-actions">
              <a className="sk-btn sk-btn--primary" href={waitingListHref}>
                {rooftop.waitingListLabel}
              </a>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The flow of the RB Compound door, told small: epicman, storyman over bsman, Niktux for tddman, docman. */
function MiniFlow({ flow }: { flow: MiniFlowCopy }) {
  return (
    <div className="sk-flow rb-flow rb-flow--mini rb-flow--mascot rb-flow--forks">
      <div className="sk-flow-item">
        <span className="sk-step sk-step--primary">1</span>
        <StepText step={flow.epic} />
      </div>
      <span className="sk-flow-arrow" aria-hidden="true" />
      <div className="sk-flow-item rb-flow-forked">
        <span className="sk-step sk-step--secondary">2</span>
        <StepText step={flow.story} />
        <span className="rb-fork-link">
          <span className="rb-fork-pair" aria-hidden="true">
            <span className="sk-varrow" />
            <span className="sk-varrow sk-varrow--up" />
          </span>
          <span className="sk-callout sk-callout--yellow sk-callout--label">
            <span className="sk-file" aria-hidden="true" />
            <span className="rb-sr">{flow.exchangeLead}</span>
            {flow.exchange}
          </span>
        </span>
        <span className="rb-fork-step">
          <span className="sk-step sk-step--accent">3</span>
          <StepText step={flow.challenge} />
        </span>
      </div>
      <span className="sk-flow-arrow" aria-hidden="true" />
      <div className="sk-flow-item">
        <img
          className="rb-flow-mascot"
          src={workingHardMascotSrc}
          width={720}
          height={720}
          loading="lazy"
          decoding="async"
          alt={flow.mascotAlt}
        />
        <StepText step={flow.code} />
      </div>
      <span className="sk-flow-arrow" aria-hidden="true" />
      <div className="sk-flow-item">
        <span className="sk-step sk-step--secondary">5</span>
        <StepText step={flow.docs} />
      </div>
    </div>
  );
}

function StepText({ step }: { step: MiniStepCopy }) {
  return (
    <span className="rb-flow-text">
      <strong className="rb-agent">{step.agent}</strong>
      <span className="rb-note">{step.note}</span>
    </span>
  );
}
