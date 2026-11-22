import {
  CTA,
  FlowDiagram,
  PmfBand,
  PrinciplesList,
  ProductHero,
  QuestionsList,
  RunChart,
} from '@robusta/pyramids-design-system';
import { SiteLink } from '../components/SiteLink.tsx';
import { useContactEmail } from '../components/use-contact-email.ts';
import {
  ctaMascotSrc,
  pmfMascotSrc,
  workingHardMascotSrc,
} from '../design-system/assets.ts';
import { getPageCopy } from '../seopyramids.config.ts';
import { rbCompoundUrl } from './rb-compound-head.ts';

export interface RbCompoundPageProps {
  /** The page's Locale, whose page copy the page reads. */
  locale: string;
}

/** The page of RB Compound in a Locale: ProductHero, the agents, their open questions, boss, pmf, PrinciplesList and CTA, every text from its page copy. */
export function RbCompoundPage({ locale }: RbCompoundPageProps) {
  const email = useContactEmail();
  const { hero, agents, openQuestions, boss, pmf, principles, cta } =
    getPageCopy(locale).rbCompound;
  const mailto = `mailto:${email}`;
  const [epic, stories, questions, design, docs] = hero.documents;
  const [epicman, storyman, bsman, designman, tddman, docman] =
    agents.steps.map((step) => step.label);
  const codeHref = agents.caveatLink?.href ?? '';
  const { mascotAlt, ...flow } = agents;
  // tddman gives its disk to Niktux at his laptop: the pattern interrupt of the row
  const steps = flow.steps.map((step) =>
    step.label === tddman && mascotAlt
      ? { ...step, mascot: { src: workingHardMascotSrc, alt: mascotAlt } }
      : step,
  );

  return (
    <main>
      <ProductHero
        kicker={hero.kicker}
        title={hero.title}
        lede={hero.lede}
        primaryCta={{ label: hero.codeLabel, href: codeHref, icon: 'github' }}
        secondaryCta={{
          label: hero.agentsLabel,
          href: `${rbCompoundUrl(locale)}#agents`,
        }}
        note={hero.license}
        cascadeLabel={hero.cascadeLabel}
        cascade={[
          { kind: 'sheet', name: epic, who: epicman },
          { kind: 'sheet', name: stories, who: storyman },
          { kind: 'sheet', name: questions, who: bsman },
          { kind: 'sheet', name: design, who: designman },
          { kind: 'gate', ...hero.gate },
          { kind: 'command', agent: tddman, command: hero.codeCommand },
          { kind: 'sheet', name: docs, who: docman },
        ]}
        linkComponent={SiteLink}
      />
      <FlowDiagram id="agents" {...flow} steps={steps} />
      <QuestionsList id="open-questions" {...openQuestions} />
      <RunChart
        id="boss"
        eyebrow={boss.eyebrow}
        title={boss.title}
        intro={boss.intro}
        conductor={boss.conductor}
        say={boss.say}
        steps={boss.steps}
        runs={boss.runs}
        example={boss.example}
        caveat={boss.caveat}
        action={{ label: boss.actionLabel, href: codeHref, icon: 'github' }}
        linkComponent={SiteLink}
      />
      <PmfBand {...pmf} mascotSrc={pmfMascotSrc} />
      <PrinciplesList
        eyebrow={principles.eyebrow}
        title={principles.title}
        principles={principles.principles}
      />
      <CTA
        title={cta.title}
        subtitle={cta.subtitle}
        footnote={cta.footnote}
        emailPlaceholder=""
        ctaLabel={email}
        ctaHref={mailto}
        mascotSrc={ctaMascotSrc}
        linkComponent={SiteLink}
      />
    </main>
  );
}
