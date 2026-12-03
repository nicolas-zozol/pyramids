import { SkTag } from '@robusta/pyramids-design-system';
import { placeLabel, type TaskView } from '../forums/index.ts';
import { blockLabel, linkTag, ratioText, segmentsOf } from './logic.ts';
import type { Ratio } from './types.ts';

/** The gauge of the ratio: `required` segments, `count` filled, then its sentence. */
export function RatioGauge({ ratio }: { ratio: Ratio }) {
  return (
    <div className="rd-ratio">
      <div className="rd-gauge" aria-hidden="true">
        {segmentsOf(ratio).map((on, index) => (
          <span key={index} className={on ? 'rd-seg rd-seg--on' : 'rd-seg'} />
        ))}
      </div>
      <p>{ratioText(ratio)}</p>
    </div>
  );
}

const PROMOTION = {
  allowed: 'Autopromotion : autorisée',
  conditional: 'Autopromotion : sous conditions',
  forbidden: 'Autopromotion : interdite par les règles du sub',
};

/** The rules block of a subreddit task: the tag, the gauge, one line per blocking rule, then the rules read. Text only. */
export function RedditRules({ view }: { view: TaskView }) {
  const { place } = view.place;
  const { verdict } = view.place;
  const rules = place.rules;
  const tag = linkTag(verdict);
  return (
    <div className="fr-block">
      <div className="fr-line">
        <h4 className="fr-subtitle">Lien dans {placeLabel(place.key)}</h4>
        <SkTag tone={tag.tone}>{tag.text}</SkTag>
      </div>
      {verdict.ratio === undefined ? null : <RatioGauge ratio={verdict.ratio} />}
      <ul className="fr-rules">
        {(verdict.blocks ?? []).map((block) => (
          <li key={block} className="rd-block">
            ✗ {blockLabel(block)}
          </li>
        ))}
        {rules?.selfPromotion === undefined ? null : <li>{PROMOTION[rules.selfPromotion]}</li>}
        {rules?.minCommentKarma === undefined || rules.minCommentKarma === 0 ? null : (
          <li>Karma minimum : {rules.minCommentKarma} en commentaires</li>
        )}
        {rules?.charter === undefined ? null : <li>{rules.charter}</li>}
      </ul>
    </div>
  );
}
