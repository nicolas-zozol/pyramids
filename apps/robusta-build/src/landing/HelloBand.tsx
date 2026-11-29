import { getPageCopy } from '../seopyramids.config.ts';
import { runs } from './runs.tsx';

export interface HelloBandProps {
  locale: string;
}

/** The canvas's hello band (`rb-hello`), right under the site header of the home: two lines that say what the house is. */
export function HelloBand({ locale }: HelloBandProps) {
  const { hello } = getPageCopy(locale).landing;

  return (
    <aside className="rb-band rb-hello" aria-label={hello.label}>
      <div className="rb-wrap">
        <p>
          <span className="sk-tag">{hello.tag}</span>
          {runs(hello.house)}
        </p>
        <p>{runs(hello.products)}</p>
      </div>
    </aside>
  );
}
