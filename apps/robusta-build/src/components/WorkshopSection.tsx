import { presentationMascotSrc } from '../design-system/assets.ts';
import { getPageCopy, getSeoPyramidsConfig } from '../seopyramids.config.ts';

export interface WorkshopSectionProps {
  locale: string;
  /** The contact address the button shows and writes to. */
  email: string;
}

/** The canvas board HomeEnd without its footer: the workshop, on its board. */
export function WorkshopSection({ locale, email }: WorkshopSectionProps) {
  const { workshop } = getPageCopy(locale).landing;
  const { linkedIn } = getSeoPyramidsConfig().contact;
  const [price, where] = workshop.facts;

  return (
    <section className="rb-wrap">
      <div className="rb-board paper-grid">
        <div className="sk-box sk-sticker rb-workshop">
          <div className="rb-workshop-host">
            <img
              src={presentationMascotSrc}
              width={720}
              height={720}
              loading="lazy"
              decoding="async"
              alt={workshop.mascotAlt}
            />
          </div>

          <div>
            <h2 className="rb-title">{workshop.title}</h2>
            <p className="rb-eyebrow">{workshop.eyebrow}</p>
            <p className="rb-lede">{workshop.lede}</p>
            <ul className="rb-facts">
              <li className="sk-sticker sk-sticker--yellow rb-fact">
                <strong>{price.strong}</strong>
                <span>{price.say}</span>
              </li>
              <li className="sk-sticker sk-sticker--blue rb-fact">
                <strong>{where.strong}</strong>
                <span>{where.say}</span>
              </li>
            </ul>
            <div className="rb-actions">
              <a className="sk-btn sk-btn--primary" href={`mailto:${email}`}>
                {email}
              </a>
              <a className="sk-btn" href={linkedIn}>
                {workshop.linkedInLabel}
              </a>
            </div>
            <p className="rb-fine">{workshop.fine}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
