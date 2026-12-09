import { getPageCopy } from '../seopyramids.config.ts';
import { useLandingVersion } from './landing-version.ts';
import { runs } from './runs.tsx';

export interface HelloBandProps {
  locale: string;
}

/** The canvas's hello band (`rb-hello`) in its section block, right under the site header of the home: two lines that say what the house is; nothing on the version without band. */
export function HelloBand({ locale }: HelloBandProps) {
  const { hello } = getPageCopy(locale).landing;
  const version = useLandingVersion();

  if (version === 'without-band') {
    return null;
  }
  return (
    <div className="rb-sec">
      <aside className="rb-band rb-hello" aria-label={hello.label}>
        <div className="rb-wrap">
          <p>
            <span className="sk-tag">{hello.tag}</span>
            {runs(hello.house)}
          </p>
          <p>{runs(hello.products)}</p>
        </div>
      </aside>
    </div>
  );
}
