import { useRouterState } from '@tanstack/react-router';
import { versionOfSearch, type HelloVersion } from '../hello-visits/index.ts';

const MARK = 'data-hello';
const MARK_OFF = 'off';

let held: HelloVersion | undefined;

/** The version of the landing page: on the server the router search says it, in the browser the mark of <html> does, read once and held for the life of the document. */
export function useLandingVersion(): HelloVersion {
  const search = useRouterState({ select: (state) => state.location.search });
  if (typeof document === 'undefined') {
    return versionOfSearch(search);
  }
  held ??=
    document.documentElement.getAttribute(MARK) === MARK_OFF
      ? 'without-band'
      : 'with-band';
  return held;
}

/** The <html> attributes of a version: the mark for without-band, none for with-band. */
export function landingVersionMarker(
  version: HelloVersion,
): Record<string, string> {
  return version === 'without-band' ? { [MARK]: MARK_OFF } : {};
}
