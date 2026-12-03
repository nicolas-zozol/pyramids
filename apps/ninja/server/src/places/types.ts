import type { Queryable } from '../db/index.ts';

export type Platform = 'forum' | 'reddit';

export interface PlaceRules {
  linkAfterMessages?: number;
  dofollowCheckedOn?: string;
  charter?: string;
  selfPromotion?: SelfPromotion;
  minCommentKarma?: number;
}

export type SelfPromotion = 'allowed' | 'conditional' | 'forbidden';

export interface Place {
  id: number;
  key: string;
  platform: Platform;
  rules?: PlaceRules;
  rulesReadAt?: string;
}

export interface AccountCounters {
  messages: number;
  messagesWithLink: number;
  lastMessageAt?: string;
}

export interface Ratio {
  count: number;
  required: 15;
}

export type RedditBlock =
  | 'ratio-below-required'
  | 'rules-unread'
  | 'self-promotion-forbidden'
  | 'karma-below-minimum'
  | 'karma-unknown';

export type VerdictReason = 'unknown-rule' | 'threshold-not-reached' | RedditBlock;

export interface LinkVerdict {
  allowed: boolean;
  reason?: VerdictReason;
  ratio?: Ratio;
  blocks?: RedditBlock[];
}

export interface PlaceView {
  place: Place;
  counters: AccountCounters;
  verdict: LinkVerdict;
}

export interface PlaceBook {
  /** The place of a key already normalized by threadKey; created without rules, counters at 0, when unknown; a reddit place for reddit.com/r/<name>. */
  ensure(key: string): Promise<Place>;
  /** undefined when the place is unknown. */
  view(placeId: number): Promise<PlaceView | undefined>;
  /** The places of a platform, by key. */
  list(platform: Platform): Promise<Place[]>;
  /** Replaces the counters; invalid-counters or place-not-found. */
  setCounters(placeId: number, counters: AccountCounters): Promise<PlaceView>;
  /** Replaces the rules read from the charter and dates them; invalid-result without selfPromotion on a reddit place. */
  recordRules(placeId: number, rules: PlaceRules): Promise<void>;
}

export interface VerdictRule {
  /** Async: a rule may read the database at each verdict. */
  verdict(place: Place, counters: AccountCounters): Promise<LinkVerdict>;
}

export interface PlaceBookDeps {
  db: Queryable;
  /** One VerdictRule per platform other than forum, which keeps the threshold rule. */
  rules: Record<Exclude<Platform, 'forum'>, VerdictRule>;
}

/** A refusal of the place book; `code` is the code of the HTTP answer. */
export class PlaceError extends Error {
  code: 'invalid-counters' | 'place-not-found' | 'invalid-result';

  constructor(code: 'invalid-counters' | 'place-not-found' | 'invalid-result') {
    super(code);
    this.code = code;
  }
}
