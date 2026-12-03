import { SiteLink } from '../components/SiteLink.tsx';
import { useContactEmail } from '../components/use-contact-email.ts';
import { getPageCopy } from '../seopyramids.config.ts';
import { leaveUrl } from './privacy-urls.ts';

export interface PrivacyPageProps {
  locale: string;
}

/** The privacy page of a Locale: what the waiting list stores and for how long, why, how to leave, whom to write to. */
export function PrivacyPage({ locale }: PrivacyPageProps) {
  const copy = getPageCopy(locale).privacy;
  const email = useContactEmail();

  return (
    <main>
      <article className="sk-article" lang={locale}>
        <h1>{copy.title}</h1>
        <p className="sk-article-lede">{copy.lede}</p>
        <h2>{copy.storedTitle}</h2>
        <ul>
          {copy.stored.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>{copy.logs}</p>
        <p>{copy.cookies}</p>
        <h2>{copy.whyTitle}</h2>
        <p>{copy.why}</p>
        <h2>{copy.leaveTitle}</h2>
        <p>
          {copy.leave}{' '}
          <SiteLink href={leaveUrl(locale)}>{copy.leaveLink}</SiteLink>
        </p>
        <p>{copy.anyone}</p>
        <h2>{copy.contactTitle}</h2>
        <p>
          {copy.contact} <a href={`mailto:${email}`}>{email}</a>.
        </p>
      </article>
    </main>
  );
}
