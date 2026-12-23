import type { Pool } from 'pg';
import type { ModerationRemovalAction } from '../actions/index.ts';
import type { Place, Ratio, RedditBlock, VerdictRule } from '../places/index.ts';
import type { PublicationLog } from '../tasks/index.ts';

export type { ModerationRemovalAction, Ratio, RedditBlock };

export interface Pause {
  until: string;
  reason: string;
  removedOn: string;
}

export interface ShadowbanCheck {
  checkedAt: string;
  visibleLoggedOut: boolean;
}

export interface RedditAccount {
  username: string;
  ageDays: number;
  karma: { posts: number; comments: number };
  shadowban: ShadowbanCheck | null;
  updatedAt: string;
}

export type RedditAccountInput = Omit<RedditAccount, 'updatedAt' | 'shadowban'> & {
  shadowban?: ShadowbanCheck;
};

export interface Pauses {
  pausedPlaceIds(): Promise<number[]>;
  /** undefined when the place is not paused today. */
  of(placeId: number): Promise<Pause | undefined>;
  /** Throws RemovalRejected; returns the pause in force after it, or the removal's own dates when its resume day is today and nothing is paused. */
  report(place: Place, removal: ModerationRemovalAction): Promise<Pause>;
}

export interface RedditAccounts {
  read(): Promise<RedditAccount | null>;
  write(input: RedditAccountInput): Promise<RedditAccount>;
}

export interface Reddit {
  verdictRule: VerdictRule;
  pauses: Pauses;
  accounts: RedditAccounts;
}

export interface RedditDeps {
  pool: Pool;
  publications: PublicationLog;
  today: () => string;
}

/** A refusal of a moderation removal; `code` is the code of the HTTP answer. */
export class RemovalRejected extends Error {
  code: 'not-a-subreddit' | 'resume-date-in-past' | 'removal-date-in-future';

  constructor(code: RemovalRejected['code']) {
    super(code);
    this.code = code;
  }
}
