/**
 * Package hello-visits — the rule that serves the home with or without its hello band by two cookies, the pair of addresses of the two versions, and the edge handler that applies them.
 *
 * Design: features/micro-intro-visits/micro-intro-visits.design.md
 * Requirements: R-HELLOVISITS-01, R-HELLOVISITS-02, R-HELLOVISITS-03, R-HELLOVISITS-04, R-HELLOVISITS-05, R-HELLOVISITS-21, R-HELLOVISITS-22, R-HELLOVISITS-23, R-HELLOVISITS-24, R-HELLOVISITS-25, R-HELLOVISITS-26, R-HELLOVISITS-42
 */
export { decide, type HelloDecision, type HelloVersion } from './rule.ts';
export {
  internalAddressOf,
  rewriteIn,
  rewriteOut,
  versionOfSearch,
} from './internal-addresses.ts';
export { serveLanding, type PassThrough } from './serve-landing.ts';
