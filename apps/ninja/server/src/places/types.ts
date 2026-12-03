import type { Queryable } from '../db/index.ts';

export type Platform = 'forum';

export interface PlaceRules {
  linkAfterMessages?: number;
  dofollowCheckedOn?: string;
  charter?: string;
}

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

export type VerdictReason = 'unknown-rule' | 'threshold-not-reached';

export interface LinkVerdict {
  allowed: boolean;
  reason?: VerdictReason;
}

export interface PlaceView {
  place: Place;
  counters: AccountCounters;
  verdict: LinkVerdict;
}

export interface PlaceBook {
  /** The place of a key already normalized by threadKey; created without rules, counters at 0, when unknown. */
  ensure(key: string): Promise<Place>;
  /** undefined when the place is unknown. */
  view(placeId: number): Promise<PlaceView | undefined>;
  /** The places of a platform, by key. */
  list(platform: Platform): Promise<Place[]>;
  /** Replaces the counters; invalid-counters or place-not-found. */
  setCounters(placeId: number, counters: AccountCounters): Promise<PlaceView>;
  /** Replaces the rules read from the charter and dates them. */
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
  code: 'invalid-counters' | 'place-not-found';

  constructor(code: 'invalid-counters' | 'place-not-found') {
    super(code);
    this.code = code;
  }
}
