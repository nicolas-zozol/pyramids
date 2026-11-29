import type { NotePost } from '@robusta/pyramids-design-system';
import { useContactEmail } from '../components/use-contact-email.ts';
import { rbCompoundUrl } from '../rb-compound/index.ts';
import { urlScheme } from '../routing/scheme.ts';
import { buildUrl } from '../routing/url-scheme/index.ts';
import { getPageCopy } from '../seopyramids.config.ts';
import { HelloBand } from './HelloBand.tsx';
import { HomeTop } from './HomeTop.tsx';
import { MasalaSection } from './MasalaSection.tsx';
import { NotesSection } from './NotesSection.tsx';
import { WaitlistPopup, WAITLIST_ANCHOR } from './WaitlistPopup.tsx';
import { WorkshopSection } from './WorkshopSection.tsx';

export interface LandingPageProps {
  /** The page's Locale, whose page copy and blog home the page reads. */
  locale: string;
  /** The notes feed of that Locale, newest first; empty: no notes section. */
  posts: NotePost[];
}

/** The id of the Rooftop door, which every link to Rooftop leads to until it has a page of its own. */
export const ROOFTOP_ANCHOR = 'rooftop';

/** The id of Masala Parser's section. */
export const MASALA_ANCHOR = 'masala';

/** The landing page of a Locale, the canvas board Home: the hello band before the main content, then HomeTop, a rule, HomeWork and HomeEnd, every text from the page copy of its Locale. */
export function LandingPage({ locale, posts }: LandingPageProps) {
  getPageCopy(locale); // first: an unknown Locale throws before any hook
  const email = useContactEmail();
  const landing = buildUrl(urlScheme, { kind: 'landing', locale });

  return (
    <>
      <div className="rb-sec">
        <HelloBand locale={locale} />
      </div>
      <main>
        <div className="rb-sec">
          <HomeTop
            locale={locale}
            rooftopId={ROOFTOP_ANCHOR}
            rooftopHref={`${landing}#${ROOFTOP_ANCHOR}`}
            rbCompoundHref={rbCompoundUrl(locale)}
            waitingListHref={`#${WAITLIST_ANCHOR}`}
          />
        </div>
        <hr className="rb-rule" />
        <div className="rb-sec">
          <MasalaSection locale={locale} id={MASALA_ANCHOR} />
          <NotesSection locale={locale} posts={posts} />
        </div>
        <div className="rb-sec">
          <WorkshopSection locale={locale} email={email} />
        </div>
      </main>
      <WaitlistPopup
        locale={locale}
        rooftopId={ROOFTOP_ANCHOR}
        rbCompoundHref={rbCompoundUrl(locale)}
      />
    </>
  );
}
