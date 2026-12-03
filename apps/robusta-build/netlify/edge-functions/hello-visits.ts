/**
 * Edge function hello-visits — wires `serveLanding` on Netlify's `context.next`: the home of each Locale is served with or without its hello band, by the two cookies.
 *
 * Design: features/micro-intro-visits/micro-intro-visits.design.md
 * Requirements: R-HELLOVISITS-27
 */
import { serveLanding } from '../../src/hello-visits/index.ts';

interface NetlifyContext {
  next(
    request: Request,
    options: { sendConditionalRequest: boolean },
  ): Promise<Response>;
}

/** The edge function of the home: the request goes to `serveLanding`, whose chain is Netlify's. */
export default (request: Request, context: NetlifyContext) =>
  serveLanding(request, (forwarded, options) =>
    context.next(forwarded, options),
  );
