import { getPageCopy } from '../seopyramids.config.ts';
import { RbcBoss } from './RbcBoss.tsx';
import { RbcEnd } from './RbcEnd.tsx';
import { RbcPmf } from './RbcPmf.tsx';
import { RbcTop } from './RbcTop.tsx';

export interface RbCompoundPageProps {
  /** The page's Locale, whose page copy the page reads. */
  locale: string;
}

/** The page of RB Compound in a Locale, the canvas boards in the canvas's order: RbcTop, BossD, RbcPmf, RbcEnd, every text from its page copy. */
export function RbCompoundPage({ locale }: RbCompoundPageProps) {
  const copy = getPageCopy(locale).rbCompound;

  return (
    <main>
      <RbcTop copy={copy} />
      <hr className="rb-rule" />
      <RbcBoss boss={copy.boss} codeHref={copy.code.href} />
      <RbcPmf pmf={copy.pmf} />
      <RbcEnd plans={copy.plans} price={copy.price} codeHref={copy.code.href} />
    </main>
  );
}
